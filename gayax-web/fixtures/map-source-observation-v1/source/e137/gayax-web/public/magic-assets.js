const VALID_STYLES = new Set(['slash', 'projectile', 'burst', 'heal-aura']);
const VALID_TEXTURE_FILE = /^[a-z0-9]+_\d{2}\.png$/;

function normalizeToken(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const token = value.trim().toLowerCase();
  return /^[a-z0-9_-]+$/.test(token) ? token : fallback;
}

function normalizeBaseUrl(value) {
  const fallback = '/api/magic-assets/textures';
  if (typeof value !== 'string' || value.trim() === '') return fallback;
  return value.trim().replace(/\/+$/, '');
}

export function magicTextureUrl(fileName, baseUrl = '/api/magic-assets/textures') {
  const safeName = typeof fileName === 'string'
    ? fileName.trim().toLowerCase()
    : '';
  if (!VALID_TEXTURE_FILE.test(safeName)) return null;
  return `${normalizeBaseUrl(baseUrl)}/${safeName}`;
}

function finiteDimension(value) {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
}

function normalizeCrop(crop, width, height) {
  if (!crop || typeof crop !== 'object') return null;
  const x = Number(crop.x);
  const y = Number(crop.y);
  const cropWidth = finiteDimension(crop.width);
  const cropHeight = finiteDimension(crop.height);
  const column = Number(crop.column);
  const row = Number(crop.row);
  const columns = finiteDimension(crop.columns);
  const rows = finiteDimension(crop.rows);
  if (
    !Number.isInteger(x)
    || !Number.isInteger(y)
    || !cropWidth
    || !cropHeight
    || !Number.isInteger(column)
    || !Number.isInteger(row)
    || !columns
    || !rows
    || x < 0
    || y < 0
    || column < 0
    || row < 0
    || column >= columns
    || row >= rows
    || (width && x + cropWidth > width)
    || (height && y + cropHeight > height)
  ) {
    return null;
  }
  return {
    x,
    y,
    width: cropWidth,
    height: cropHeight,
    column,
    row,
    columns,
    rows,
  };
}

function magicFrameAnalysis(texture, manifest) {
  const analysis = manifest.frameAnalysis?.[texture.fileName]
    ?? texture.analysis
    ?? null;
  return analysis && typeof analysis === 'object' ? analysis : null;
}

function normalizeMagicFrame(texture, textureBaseUrl, manifest) {
  const width = finiteDimension(texture.width)
    ?? finiteDimension(magicFrameAnalysis(texture, manifest)?.width);
  const height = finiteDimension(texture.height)
    ?? finiteDimension(magicFrameAnalysis(texture, manifest)?.height);
  const analysis = magicFrameAnalysis(texture, manifest);
  if (analysis?.safe === false || analysis?.empty === true) return null;
  const url = magicTextureUrl(texture.fileName, textureBaseUrl);
  if (!url) return null;
  return {
    fileName: texture.fileName,
    frameIndex: texture.frameIndex,
    width,
    height,
    url,
    blendMode: analysis?.blendMode === 'screen' ? 'screen' : 'normal',
    crop: normalizeCrop(analysis?.crop, width, height),
    atlas: analysis?.atlas === true,
    safe: analysis?.safe !== false,
  };
}

function roundCssNumber(value) {
  return Number(value.toFixed(2));
}

export function magicFrameVisualStyle(frame) {
  const crop = normalizeCrop(
    frame?.crop,
    finiteDimension(frame?.width),
    finiteDimension(frame?.height),
  );
  const width = finiteDimension(frame?.width);
  const height = finiteDimension(frame?.height);
  if (!crop || !width || !height) {
    return {
      backgroundSize: 'contain',
      backgroundPosition: 'center',
      blendMode: frame?.blendMode === 'screen' ? 'screen' : 'normal',
    };
  }
  const sizeX = roundCssNumber((width / crop.width) * 100);
  const sizeY = roundCssNumber((height / crop.height) * 100);
  const positionX = roundCssNumber(
    crop.columns > 1 ? (crop.column / (crop.columns - 1)) * 100 : 0,
  );
  const positionY = roundCssNumber(
    crop.rows > 1 ? (crop.row / (crop.rows - 1)) * 100 : 0,
  );
  return {
    backgroundSize: `${sizeX}% ${sizeY}%`,
    backgroundPosition: `${positionX}% ${positionY}%`,
    blendMode: frame?.blendMode === 'screen' ? 'screen' : 'normal',
  };
}

function discardLeadingAtlasFrame(frames, manifest) {
  if (frames.length < 2 || frames[0].frameIndex !== 0) return frames;
  const [first, ...remaining] = frames;
  const firstAnalysis = manifest.frameAnalysis?.[first.fileName] ?? null;
  const remainingArea = Math.max(
    0,
    ...remaining.map((frame) => (
      frame.width && frame.height ? frame.width * frame.height : 0
    )),
  );
  const firstArea = first.width && first.height
    ? first.width * first.height
    : 0;
  const isAtlasFrame = Boolean(first.crop)
    || first.atlas === true
    || firstAnalysis?.atlas === true
    || (
      firstArea > 0
      && remainingArea > 0
      && firstArea >= remainingArea * 1.5
    );
  return isAtlasFrame ? remaining : frames;
}

export function resolveMagicAssetVisual(
  descriptor = {},
  manifest = null,
  options = {},
) {
  if (!manifest || typeof manifest !== 'object') return null;
  const textures = Array.isArray(manifest.textures) ? manifest.textures : [];
  const textureBaseUrl = normalizeBaseUrl(
    options.textureBaseUrl ?? descriptor.textureBaseUrl,
  );
  const numericVisualId = Number(descriptor.visualId);
  if (
    Number.isInteger(numericVisualId)
    && numericVisualId > 0
    && numericVisualId <= 9999
  ) {
    const visualId = numericVisualId;
    const stem = String(visualId).padStart(4, '0');
    const frames = textures
      .filter((texture) => (
        texture
        && texture.stem === stem
        && Number.isInteger(texture.frameIndex)
        && VALID_TEXTURE_FILE.test(texture.fileName)
      ))
      .sort((left, right) => left.frameIndex - right.frameIndex)
      .map((texture) => normalizeMagicFrame(texture, textureBaseUrl, manifest))
      .filter(Boolean);
    if (frames.length === 0) return null;
    const requestedFrameDuration = Number(descriptor.frameDurationMs);
    const frameDurationMs = Number.isFinite(requestedFrameDuration)
      ? Math.min(500, Math.max(60, Math.round(requestedFrameDuration)))
      : 120;
    return {
      mode: 'original-art-visual-id',
      visualId,
      stem,
      frameCount: frames.length,
      frameDurationMs,
      timingSource: descriptor.timingSource ?? 'web-replica-temporary',
      loop: false,
      url: frames[0].url,
      primaryFrameUrl: frames[0].url,
      frames,
      discardedLeadingFrame: null,
      provenance: {
        confidence: 'B-inferred',
        evidence: 'visual-id-to-four-digit-magic-resource-stem',
        source: 'client-grs-art-visual-png-resources',
        skillIdMapping: 'not-evidenced',
        timing: descriptor.timingSource ?? 'web-replica-temporary',
        note: 'Art visualID 按四位 stem 关联 magic.grs / magic_png.grs；PNG 帧播放为 Web 映射，NIF 网格与控制器尚未在浏览器重建。',
      },
      fallbackCss: true,
    };
  }
  const mappings = manifest.visualMappings;
  if (!mappings || typeof mappings !== 'object') return null;
  const presets = mappings.presets;
  if (!presets || typeof presets !== 'object') return null;

  const requestedTone = normalizeToken(
    descriptor.tone ?? descriptor.impactTone,
    'arcane',
  );
  const aliases = mappings.toneAliases ?? {};
  const aliasedTone = presets[requestedTone]
    ? requestedTone
    : normalizeToken(aliases[requestedTone], 'arcane');
  const preset = presets[aliasedTone] ?? presets.arcane;
  if (!preset?.candidates) return null;

  const requestedStyle = normalizeToken(
    descriptor.effectType ?? descriptor.style,
    'burst',
  );
  const style = VALID_STYLES.has(requestedStyle) ? requestedStyle : 'burst';
  const candidate = preset.candidates[style] ?? preset.candidates.burst;
  const stem = normalizeToken(candidate?.stem, '');
  if (!stem) return null;

  const normalizedFrames = textures
    .filter((texture) => (
      texture
      && texture.stem === stem
      && Number.isInteger(texture.frameIndex)
      && VALID_TEXTURE_FILE.test(texture.fileName)
    ))
    .sort((left, right) => left.frameIndex - right.frameIndex)
    .map((texture) => normalizeMagicFrame(texture, textureBaseUrl, manifest))
    .filter(Boolean);
  const discardedLeadingFrame = normalizedFrames.length > 1
    && discardLeadingAtlasFrame(normalizedFrames, manifest) !== normalizedFrames
    ? normalizedFrames[0].fileName
    : null;
  const frames = discardedLeadingFrame
    ? normalizedFrames.slice(1)
    : normalizedFrames;
  if (frames.length === 0) return null;

  const provenance = mappings.provenance ?? {};
  return {
    mode: 'original-png-candidate',
    tone: preset.id ?? aliasedTone,
    toneLabel: preset.label ?? aliasedTone,
    effectType: style,
    stem,
    candidateNote: candidate.note ?? '',
    frameCount: frames.length,
    frameDurationMs: 120,
    timingSource: 'web-replica-temporary',
    loop: false,
    url: frames[0].url,
    primaryFrameUrl: frames[0].url,
    frames,
    discardedLeadingFrame,
    provenance: {
      confidence: provenance.confidence ?? 'B-inferred',
      evidence: provenance.evidence ?? 'visual-similarity',
      source: provenance.source ?? 'client-grs-magic-png-resources',
      skillIdMapping: provenance.skillIdMapping ?? 'not-evidenced',
      timing: 'web-replica-temporary',
      note: provenance.note ?? '',
    },
    fallbackCss: true,
  };
}

export function resolveMagicVisualId(
  visualId,
  manifest,
  options = {},
) {
  return resolveMagicAssetVisual({ visualId }, manifest, options);
}

export function collectMagicFrameUrls(
  manifest,
  { textureBaseUrl = '/api/magic-assets/textures' } = {},
) {
  const presets = manifest?.visualMappings?.presets;
  if (!presets || typeof presets !== 'object') return [];
  const urls = new Set();
  for (const tone of Object.keys(presets)) {
    for (const effectType of VALID_STYLES) {
      const visual = resolveMagicAssetVisual(
        { tone, effectType },
        manifest,
        { textureBaseUrl },
      );
      for (const frame of visual?.frames ?? []) {
        if (frame?.url) urls.add(frame.url);
      }
    }
  }
  return Array.from(urls);
}

export function preloadMagicFrames(
  manifest,
  {
    textureBaseUrl = '/api/magic-assets/textures',
    ImageImpl = globalThis.Image,
    onProgress = null,
  } = {},
) {
  const urls = collectMagicFrameUrls(manifest, { textureBaseUrl });
  const state = {
    status: urls.length === 0 ? 'ready' : 'loading',
    total: urls.length,
    loaded: 0,
    failed: 0,
  };
  if (urls.length === 0) {
    return {
      state,
      urls,
      images: [],
      promise: Promise.resolve({ ...state }),
    };
  }
  if (typeof ImageImpl !== 'function') {
    state.status = 'unavailable';
    return {
      state,
      urls,
      images: [],
      promise: Promise.resolve({ ...state }),
    };
  }
  const images = [];
  const notify = () => {
    if (typeof onProgress === 'function') {
      onProgress({ ...state });
    }
  };
  notify();
  const jobs = urls.map((url) => new Promise((resolve) => {
    const image = new ImageImpl();
    images.push(image);
    let settled = false;
    const finish = (loaded) => {
      if (settled) return;
      settled = true;
      if (loaded) state.loaded += 1;
      else state.failed += 1;
      notify();
      resolve();
    };
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    try {
      image.decoding = 'async';
      image.src = url;
    } catch {
      finish(false);
    }
  }));
  const promise = Promise.all(jobs)
    .then(() => {
      state.status = state.failed === state.total ? 'error'
        : state.failed > 0 ? 'partial'
          : 'ready';
      notify();
      return { ...state };
    })
    .catch(() => {
      state.status = state.failed > 0 ? 'partial' : 'error';
      notify();
      return { ...state };
    });
  return { state, urls, images, promise };
}

export function createManifestVisualResolver(
  manifest,
  { textureBaseUrl = '/api/magic-assets/textures' } = {},
) {
  return (descriptor = {}) => resolveMagicAssetVisual(descriptor, manifest, {
    textureBaseUrl,
  });
}

export function createMagicAssetClient({
  baseUrl = '/api/magic-assets',
  textureBaseUrl = null,
  fetchImpl = globalThis.fetch,
} = {}) {
  const root = normalizeBaseUrl(baseUrl);
  const textures = textureBaseUrl ?? `${root}/textures`;
  let manifestPromise = null;

  async function loadManifest() {
    if (!manifestPromise) {
      manifestPromise = Promise.resolve()
        .then(() => {
          if (typeof fetchImpl !== 'function') {
            throw new Error('MagicAssetClient 需要 fetch 实现');
          }
          return fetchImpl(`${root}/manifest`);
        })
        .then((response) => {
          if (!response?.ok) {
            throw new Error(`魔法资源清单加载失败：${response?.status ?? 'unknown'}`);
          }
          return response.json();
        })
        .catch((error) => {
          manifestPromise = null;
          throw error;
        });
    }
    return manifestPromise;
  }

  return {
    loadManifest,
    async resolve(descriptor) {
      const manifest = await loadManifest();
      return resolveMagicAssetVisual(descriptor, manifest, {
        textureBaseUrl: textures,
      });
    },
    async createResolver() {
      const manifest = await loadManifest();
      return createManifestVisualResolver(manifest, {
        textureBaseUrl: textures,
      });
    },
    async preload(options = {}) {
      const manifest = await loadManifest();
      const preload = preloadMagicFrames(manifest, {
        textureBaseUrl: textures,
        ...options,
      });
      return preload.promise;
    },
    textureUrl(fileName) {
      return magicTextureUrl(fileName, textures);
    },
  };
}
