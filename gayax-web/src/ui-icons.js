import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  UI_ICON_ATLAS_SIZE,
  UI_ICON_CELL_PIXELS,
  UI_ICON_COLUMNS,
  UI_ICON_GROUPS,
  UI_ICON_NO_ICON_CODES,
  UI_ICON_ROWS,
  UI_ICON_SCHEMA,
  UI_ICON_SHEET_SPECS,
} from '../public/ui-icons.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const metadataPath = path.join(projectRoot, 'imports', 'gayax-ui-icons.json');
const atlasRoot = path.join(projectRoot, 'imports', 'gayax-ui-icons', 'atlases');
const validAtlasName = /^[A-Za-z0-9_.-]+$/;
const atlasSpecByName = new Map(
  UI_ICON_SHEET_SPECS.map((spec) => [spec.fileName.toLowerCase(), spec]),
);

function unavailableManifest(status) {
  return {
    schema: UI_ICON_SCHEMA,
    status,
    source: 'client-grs-ui-icon-atlases',
    encoding: {
      format: '0x00GGSSRC',
      noIconCodes: UI_ICON_NO_ICON_CODES.map(
        (code) => `0x${code.toString(16)}`,
      ),
      atlasSize: UI_ICON_ATLAS_SIZE,
      cellPixels: UI_ICON_CELL_PIXELS,
      columns: UI_ICON_COLUMNS,
      rows: UI_ICON_ROWS,
    },
    summary: {
      groups: UI_ICON_GROUPS.length,
      atlases: 0,
      cells: 0,
      bytes: 0,
    },
    groups: [],
    atlases: [],
  };
}

export function getUiIconManifest() {
  if (!fs.existsSync(metadataPath)) {
    return unavailableManifest('unavailable');
  }
  try {
    const manifest = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    if (
      manifest?.schema !== UI_ICON_SCHEMA
      || manifest?.source !== 'client-grs-ui-icon-atlases'
      || !Array.isArray(manifest?.atlases)
    ) {
      return unavailableManifest('invalid-manifest');
    }
    return manifest;
  } catch {
    return unavailableManifest('invalid-manifest');
  }
}

export function getUiIconAtlas(fileName) {
  const requested = typeof fileName === 'string' ? fileName.trim() : '';
  if (
    !requested
    || !validAtlasName.test(requested)
    || requested.includes('..')
  ) {
    return null;
  }
  const spec = atlasSpecByName.get(requested.toLowerCase());
  if (!spec) return null;

  const root = path.resolve(atlasRoot);
  const filePath = path.resolve(root, spec.fileName);
  if (!filePath.startsWith(`${root}${path.sep}`)) return null;
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  return {
    filePath,
    bytes: stat.size,
    fileName: spec.fileName,
    group: spec.group,
    groupKey: spec.groupKey,
    sheet: spec.sheet,
    contentType: 'image/png',
  };
}

export function uiIconManifestSummary() {
  const manifest = getUiIconManifest();
  return {
    schema: manifest.schema,
    status: manifest.status,
    source: manifest.source,
    summary: manifest.summary,
  };
}
