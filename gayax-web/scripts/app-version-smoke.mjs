import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { getReleaseInfo } from '../src/release-info.js';
import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outputDir = path.join(projectRoot, 'output', 'playwright');
const reportPath = path.join(outputDir, 'app-version-report.json');
const screenshots = {
  desktop: path.join(outputDir, 'app-version-desktop.png'),
  mobile: path.join(outputDir, 'app-version-mobile.png'),
  mobileBottom: path.join(outputDir, 'app-version-mobile-bottom.png'),
  apiFailure: path.join(outputDir, 'app-version-api-failure.png'),
};
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

fs.mkdirSync(outputDir, { recursive: true });
const app = createApplication({
  dbPath: ':memory:',
  logger: { error() {} },
});
const address = await app.listen(0, '127.0.0.1');
const baseUrl = `http://127.0.0.1:${address.port}`;
let browser;

async function postJson(pathname, body, token = null) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  assert.equal(response.ok, true, `${pathname}: ${JSON.stringify(data)}`);
  return data;
}

function rectsOverlap(left, right) {
  return (
    left.left < right.right
    && left.right > right.left
    && left.top < right.bottom
    && left.bottom > right.top
  );
}

async function inspectVersion(page, { scrollToVersion = false } = {}) {
  if (scrollToVersion) {
    await page.locator('#appVersion').scrollIntoViewIfNeeded();
    await page.waitForTimeout(120);
  }
  const result = await page.evaluate(() => {
    const element = document.querySelector('#appVersion');
    const shell = document.querySelector('#lobbyView .lobby-shell');
    const rect = element.getBoundingClientRect();
    const shellRect = shell.getBoundingClientRect();
    const style = getComputedStyle(element);
    const interactiveRects = Array.from(
      document.querySelectorAll(
        '#lobbyView button, #lobbyView a, #lobbyView .character-card, #lobbyView .lobby-account',
      ),
      (entry) => {
        const entryRect = entry.getBoundingClientRect();
        return {
          selector: [
            entry.tagName.toLowerCase(),
            entry.id ? `#${entry.id}` : '',
            ...Array.from(entry.classList, (name) => `.${name}`),
          ].join(''),
          text: entry.textContent?.replace(/\s+/g, ' ').trim().slice(0, 80) ?? '',
          rect: {
            left: entryRect.left,
            right: entryRect.right,
            top: entryRect.top,
            bottom: entryRect.bottom,
          },
        };
      },
    ).filter((entry) => entry.rect.right > entry.rect.left && entry.rect.bottom > entry.rect.top);
    return {
      hidden: element.hidden,
      text: element.textContent?.trim() ?? '',
      datasetVersion: element.dataset.version ?? '',
      rect: {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
      shellRect: {
        left: shellRect.left,
        right: shellRect.right,
        top: shellRect.top,
        bottom: shellRect.bottom,
      },
      siblingPosition: {
        previousTag: element.previousElementSibling?.tagName.toLowerCase() ?? '',
        previousClass: element.previousElementSibling?.className ?? '',
      },
      style: {
        display: style.display,
        visibility: style.visibility,
        opacity: Number.parseFloat(style.opacity || '1'),
        position: style.position,
        pointerEvents: style.pointerEvents,
      },
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
        scrollX: window.scrollX,
        scrollY: window.scrollY,
      },
      document: {
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
      },
      interactive: interactiveRects,
    };
  });
  result.shellOverlap = rectsOverlap(result.rect, result.shellRect);
  result.interactiveOverlaps = result.interactive
    .filter((entry) => rectsOverlap(result.rect, entry.rect))
    .map(({ selector, text }) => ({ selector, text }));
  return result;
}

async function openLobbyContext({
  token,
  viewport,
  versionStatus = 200,
  screenshotPath,
}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  }, token);
  const page = await context.newPage();
  const errors = [];
  const failedRequests = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => {
    errors.push(`pageerror: ${error.message}`);
  });
  page.on('requestfailed', (request) => {
    failedRequests.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  let versionResponseSeen = false;
  if (versionStatus !== 200) {
    await page.route('**/api/version', async (route) => {
      versionResponseSeen = true;
      await route.fulfill({
        status: versionStatus,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'version_unavailable' }),
      });
    });
  } else {
    page.on('response', (response) => {
      if (new URL(response.url()).pathname === '/api/version') {
        versionResponseSeen = response.status() === 200;
      }
    });
  }
  const versionResponsePromise = page.waitForResponse((response) => (
    new URL(response.url()).pathname === '/api/version'
    && response.status() === versionStatus
  ), { timeout: 60_000 });
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await versionResponsePromise;
  await page.locator('#lobbyView').waitFor({
    state: 'visible',
    timeout: 30_000,
  });
  await page.waitForFunction(
    ({ expectedStatus }) => (
      expectedStatus === 200
        ? document.querySelector('#appVersion')?.hidden === false
        : document.querySelector('#appVersion')?.hidden === true
    ),
    { expectedStatus: versionStatus },
    { timeout: 60_000 },
  );
  if (screenshotPath) {
    await page.screenshot({ path: screenshotPath, fullPage: true });
  }
  return {
    context,
    page,
    errors,
    failedRequests,
    versionResponseSeen,
  };
}

try {
  const versionPayloadResponse = await fetch(`${baseUrl}/api/version`);
  assert.equal(versionPayloadResponse.status, 200);
  const versionPayload = await versionPayloadResponse.json();
  const expectedVersion = getReleaseInfo().version;
  assert.equal(versionPayload.version, expectedVersion);
  assert.match(expectedVersion, /^\d+\.\d+\.\d+$/);

  const username = `version${Date.now().toString().slice(-9)}`;
  const auth = await postJson('/api/register', {
    username,
    displayName: '版本验收',
    password: 'Version-2026!',
  });
  const created = await postJson('/api/characters', {
    name: '版本角色',
    color: '#65d6c4',
    raceId: 1,
    classId: 1,
    genderId: 1,
  }, auth.token);
  assert.ok(created.character?.id);

  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });

  const desktopSession = await openLobbyContext({
    token: auth.token,
    viewport: { width: 1440, height: 900 },
    screenshotPath: screenshots.desktop,
  });
  const desktop = await inspectVersion(desktopSession.page);
  assert.equal(desktop.hidden, false);
  assert.equal(desktop.text, `v${expectedVersion}`);
  assert.equal(desktop.datasetVersion, expectedVersion);
  assert.equal(desktop.style.display, 'block');
  assert.equal(desktop.style.visibility, 'visible');
  assert.ok(desktop.style.opacity >= 0.99);
  assert.equal(desktop.style.pointerEvents, 'none');
  assert.ok(desktop.rect.width > 0 && desktop.rect.height > 0);
  assert.ok(desktop.rect.left >= -1);
  assert.ok(desktop.rect.right <= desktop.viewport.width + 1);
  assert.ok(desktop.rect.top >= -1);
  assert.ok(desktop.rect.bottom <= desktop.viewport.height + 1);
  assert.ok(desktop.rect.right >= desktop.viewport.width - 24);
  assert.ok(desktop.rect.bottom >= desktop.viewport.height - 24);
  assert.equal(desktop.shellOverlap, false);
  assert.deepEqual(desktop.interactiveOverlaps, []);
  assert.equal(desktopSession.versionResponseSeen, true);
  assert.deepEqual(desktopSession.errors, []);
  assert.deepEqual(desktopSession.failedRequests, []);
  await desktopSession.context.close();

  const mobileSession = await openLobbyContext({
    token: auth.token,
    viewport: { width: 390, height: 844 },
    screenshotPath: screenshots.mobile,
  });
  const mobileBottom = await inspectVersion(mobileSession.page, {
    scrollToVersion: true,
  });
  await mobileSession.page.screenshot({
    path: screenshots.mobileBottom,
    fullPage: false,
  });
  assert.equal(mobileBottom.hidden, false);
  assert.equal(mobileBottom.text, `v${expectedVersion}`);
  assert.equal(mobileBottom.datasetVersion, expectedVersion);
  assert.equal(mobileBottom.style.display, 'block');
  assert.equal(mobileBottom.style.visibility, 'visible');
  assert.ok(mobileBottom.style.opacity >= 0.99);
  assert.equal(mobileBottom.style.pointerEvents, 'none');
  assert.ok(mobileBottom.rect.width > 0 && mobileBottom.rect.height > 0);
  assert.ok(mobileBottom.rect.left >= -1);
  assert.ok(mobileBottom.rect.right <= mobileBottom.viewport.width + 1);
  assert.ok(mobileBottom.rect.right <= mobileBottom.document.clientWidth + 1);
  assert.ok(mobileBottom.document.scrollWidth <= mobileBottom.document.clientWidth + 1);
  assert.ok(mobileBottom.rect.top >= -1);
  assert.ok(mobileBottom.rect.bottom <= mobileBottom.viewport.height + 1);
  assert.ok(mobileBottom.rect.right >= mobileBottom.viewport.width - 20);
  assert.ok(mobileBottom.rect.bottom >= mobileBottom.viewport.height - 20);
  assert.equal(mobileBottom.shellOverlap, false);
  assert.deepEqual(mobileBottom.interactiveOverlaps, []);
  assert.equal(mobileSession.versionResponseSeen, true);
  assert.deepEqual(mobileSession.errors, []);
  assert.deepEqual(mobileSession.failedRequests, []);
  await mobileSession.context.close();

  const failureSession = await openLobbyContext({
    token: auth.token,
    viewport: { width: 1440, height: 900 },
    versionStatus: 500,
    screenshotPath: screenshots.apiFailure,
  });
  const fallback = await inspectVersion(failureSession.page);
  assert.equal(fallback.hidden, true);
  assert.equal(fallback.text, '');
  assert.equal(fallback.datasetVersion, '');
  assert.equal(failureSession.versionResponseSeen, true);
  await failureSession.context.close();

  const report = {
    ok: true,
    expectedVersion,
    versionPayload,
    desktop,
    mobileBottom,
    fallback: {
      hidden: fallback.hidden,
      text: fallback.text,
      datasetVersion: fallback.datasetVersion,
    },
    screenshots,
  };
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({
    ok: report.ok,
    report: reportPath,
    expectedVersion,
    desktopRect: desktop.rect,
    mobileRect: mobileBottom.rect,
    fallbackHidden: fallback.hidden,
  }, null, 2));
} finally {
  await browser?.close();
  await app.close();
}
