import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CHARACTER_FACE_BASE_TEXTURE_ID,
  CHARACTER_FACE_MAPPING_FORMULA,
  CHARACTER_FACE_MATERIAL_SHAPE_NAME,
  CHARACTER_FACE_MODEL_DEFINITIONS,
  CHARACTER_FACE_RUNTIME_SOURCE,
  CHARACTER_FACE_TEXTURE_BASE_PATH,
  CHARACTER_FACE_TEXTURE_STRIDE,
  characterFaceTextureFileName,
  characterFaceTextureId,
  characterFaceTextureUrl,
  isCharacterFacePrimitive,
  resolveCharacterFaceSelection,
} from '../public/character-face-format.js';

const EXPECTED_MODEL_FACES = Object.freeze({
  1: [[0, 256], [1, 257], [2, 258]],
  2: [[0, 272], [1, 273], [2, 274]],
  4: [[0, 304], [1, 305], [2, 306], [13, 317], [14, 318], [15, 319]],
  5: [[0, 320], [1, 321], [2, 322], [13, 333], [14, 334], [15, 335]],
  7: [[0, 352], [1, 353], [2, 354]],
  8: [[0, 368], [1, 369], [2, 370]],
  10: [[0, 400], [1, 401], [2, 402]],
  14: [[0, 464], [1, 465], [2, 466]],
  16: [[0, 496], [1, 497], [2, 498]],
  19: [[0, 544], [1, 545], [2, 546]],
  23: [[0, 608], [1, 609], [2, 610]],
});

test('脸部贴图公式、模型基址与 39 张脸部页和原客户端证据一致', () => {
  assert.equal(CHARACTER_FACE_RUNTIME_SOURCE, 'client-runtime-face-material-replacement');
  assert.equal(CHARACTER_FACE_MATERIAL_SHAPE_NAME, 'Head');
  assert.equal(CHARACTER_FACE_BASE_TEXTURE_ID, 256);
  assert.equal(CHARACTER_FACE_TEXTURE_STRIDE, 16);
  assert.equal(
    CHARACTER_FACE_MAPPING_FORMULA,
    'faceTextureId = 256 + (model - 1) * 16 + face',
  );
  assert.equal(CHARACTER_FACE_TEXTURE_BASE_PATH, '/api/character-assets/faces');
  assert.deepEqual(
    Object.keys(CHARACTER_FACE_MODEL_DEFINITIONS).map(Number),
    Object.keys(EXPECTED_MODEL_FACES).map(Number),
  );

  let textureCount = 0;
  for (const [modelKey, expectedFaces] of Object.entries(EXPECTED_MODEL_FACES)) {
    const model = Number(modelKey);
    const definition = CHARACTER_FACE_MODEL_DEFINITIONS[model];
    assert.equal(definition.characterId, `p${String(model).padStart(4, '0')}`);
    assert.equal(definition.faceBase, 256 + (model - 1) * 16);
    for (const [faceIndex, textureId] of expectedFaces) {
      textureCount += 1;
      assert.equal(characterFaceTextureId(model, faceIndex), textureId);
      const selection = resolveCharacterFaceSelection({
        modelId: `${definition.characterId}-hq`,
        face: faceIndex,
      });
      assert.equal(selection.model, model);
      assert.equal(selection.face, faceIndex);
      assert.equal(selection.textureId, textureId);
      assert.equal(selection.id, String(textureId).padStart(4, '0'));
      assert.equal(selection.fileName, `${String(textureId).padStart(4, '0')}.png`);
      assert.equal(
        characterFaceTextureUrl(textureId),
        `/api/character-assets/faces/${String(textureId).padStart(4, '0')}.png`,
      );
    }
  }
  assert.equal(textureCount, 39);
  assert.equal(
    characterFaceTextureFileName(546),
    '0546.png',
  );
  assert.equal(
    characterFaceTextureUrl(546, '/custom/faces/'),
    '/custom/faces/0546.png',
  );
});

test('脸部选择拒绝越界、非数字与未知模型编号', () => {
  for (const invalidFace of [-1, 3, 4, 12, 13, 15, 16, 1.5, NaN, true, {}, ' ', []]) {
    assert.equal(
      characterFaceTextureId(1, invalidFace),
      null,
      `model 1 face ${String(invalidFace)}`,
    );
    assert.equal(
      resolveCharacterFaceSelection({ modelId: 'p0001', face: invalidFace }),
      null,
    );
  }
  assert.equal(characterFaceTextureId(4, 12), null);
  assert.equal(characterFaceTextureId(4, 16), null);
  assert.equal(characterFaceTextureId(3, 0), null);
  assert.equal(characterFaceTextureId(1060, 0), null);
  assert.equal(resolveCharacterFaceSelection({ modelId: 'm1060', face: 0 }), null);
  assert.throws(() => characterFaceTextureFileName(0), /无效的脸部贴图编号/);
  assert.throws(() => characterFaceTextureFileName(10000), /无效的脸部贴图编号/);
});

test('Head 材质替换仅按槽位节点判定，不误换同名的 Ears 材质', () => {
  assert.equal(isCharacterFacePrimitive({ shapeName: 'Head' }), true);
  assert.equal(isCharacterFacePrimitive({ name: ' head ' }), true);
  assert.equal(isCharacterFacePrimitive({ group: 'HEAD' }), true);
  assert.equal(
    isCharacterFacePrimitive({
      shapeName: 'Head',
      sourceMaterialName: 'framingoo #8',
    }),
    true,
  );
  assert.equal(
    isCharacterFacePrimitive({
      shapeName: 'Ears',
      name: 'Ears',
      group: 'Ears',
      sourceMaterialName: 'face',
      material: { name: 'face' },
    }),
    false,
  );
  assert.equal(
    isCharacterFacePrimitive({ sourceMaterialName: 'face' }),
    false,
  );
  assert.equal(isCharacterFacePrimitive(null), false);
});
