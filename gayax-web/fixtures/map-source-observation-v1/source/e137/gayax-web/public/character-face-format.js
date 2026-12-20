export const CHARACTER_FACE_RUNTIME_SOURCE =
  'client-runtime-face-material-replacement';
export const CHARACTER_FACE_MATERIAL_SHAPE_NAME = 'Head';
export const CHARACTER_FACE_BASE_TEXTURE_ID = 256;
export const CHARACTER_FACE_TEXTURE_STRIDE = 16;
export const CHARACTER_FACE_TEXTURE_BASE_PATH = '/api/character-assets/faces';
export const CHARACTER_FACE_MAPPING_FORMULA =
  'faceTextureId = 256 + (model - 1) * 16 + face';

const STANDARD_FACES = Object.freeze([0, 1, 2]);
const SPECIAL_FACES = Object.freeze([0, 1, 2, 13, 14, 15]);

export const CHARACTER_FACE_MODEL_DEFINITIONS = Object.freeze({
  1: Object.freeze({ characterId: 'p0001', faceBase: 256, faces: STANDARD_FACES }),
  2: Object.freeze({ characterId: 'p0002', faceBase: 272, faces: STANDARD_FACES }),
  4: Object.freeze({ characterId: 'p0004', faceBase: 304, faces: SPECIAL_FACES }),
  5: Object.freeze({ characterId: 'p0005', faceBase: 320, faces: SPECIAL_FACES }),
  7: Object.freeze({ characterId: 'p0007', faceBase: 352, faces: STANDARD_FACES }),
  8: Object.freeze({ characterId: 'p0008', faceBase: 368, faces: STANDARD_FACES }),
  10: Object.freeze({ characterId: 'p0010', faceBase: 400, faces: STANDARD_FACES }),
  14: Object.freeze({ characterId: 'p0014', faceBase: 464, faces: STANDARD_FACES }),
  16: Object.freeze({ characterId: 'p0016', faceBase: 496, faces: STANDARD_FACES }),
  19: Object.freeze({ characterId: 'p0019', faceBase: 544, faces: STANDARD_FACES }),
  23: Object.freeze({ characterId: 'p0023', faceBase: 608, faces: STANDARD_FACES }),
});

export function characterFaceTextureId(model, face = 0) {
  const modelNumber = normalizeFaceModelNumber(model);
  const definition = modelNumber === null
    ? null
    : CHARACTER_FACE_MODEL_DEFINITIONS[modelNumber] ?? null;
  if (!definition) return null;
  const faceIndex = normalizeFaceIndex(face);
  if (faceIndex === null || !definition.faces.includes(faceIndex)) return null;
  return definition.faceBase + faceIndex;
}

export function resolveCharacterFaceSelection({
  model = null,
  modelId = null,
  face = 0,
} = {}) {
  const modelNumber = normalizeFaceModelNumber(modelId)
    ?? normalizeFaceModelNumber(model);
  const definition = modelNumber === null
    ? null
    : CHARACTER_FACE_MODEL_DEFINITIONS[modelNumber] ?? null;
  if (!definition) return null;
  const faceIndex = normalizeFaceIndex(face);
  if (faceIndex === null || !definition.faces.includes(faceIndex)) return null;
  const textureId = characterFaceTextureId(modelNumber, faceIndex);
  if (!Number.isInteger(textureId)) return null;
  return {
    model: modelNumber,
    characterId: definition.characterId,
    face: faceIndex,
    faceBase: definition.faceBase,
    textureId,
    id: String(textureId).padStart(4, '0'),
    fileName: `${String(textureId).padStart(4, '0')}.png`,
    source: CHARACTER_FACE_RUNTIME_SOURCE,
    formula: CHARACTER_FACE_MAPPING_FORMULA,
  };
}

export function characterFaceTextureFileName(textureId) {
  const numericId = Number(textureId);
  if (!Number.isInteger(numericId) || numericId < 1 || numericId > 9999) {
    throw new TypeError(`无效的脸部贴图编号：${textureId}`);
  }
  return `${String(numericId).padStart(4, '0')}.png`;
}

export function characterFaceTextureUrl(
  textureId,
  basePath = CHARACTER_FACE_TEXTURE_BASE_PATH,
) {
  return `${String(basePath).replace(/\/+$/, '')}/${characterFaceTextureFileName(textureId)}`;
}

export function isCharacterFacePrimitive(primitive) {
  for (const value of [
    primitive?.shapeName,
    primitive?.name,
    primitive?.group,
  ]) {
    if (
      typeof value === 'string'
      && value.trim().toLowerCase() === CHARACTER_FACE_MATERIAL_SHAPE_NAME.toLowerCase()
    ) {
      return true;
    }
  }
  return false;
}

function normalizeFaceModelNumber(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  const match = /^p?0*(\d+)(?:-(?:hq|mq))?$/.exec(normalized);
  if (!match) return null;
  const model = Number(match[1]);
  return Number.isSafeInteger(model) && model > 0 ? model : null;
}

function normalizeFaceIndex(value) {
  if (value === null || value === undefined || value === '') return 0;
  if (
    typeof value === 'boolean'
    || typeof value === 'object'
    || typeof value === 'symbol'
    || typeof value === 'function'
  ) {
    return null;
  }
  const normalized = typeof value === 'string' ? value.trim() : value;
  if (normalized === '') return null;
  const numeric = Number(normalized);
  return Number.isSafeInteger(numeric) && numeric >= 0 ? numeric : null;
}
