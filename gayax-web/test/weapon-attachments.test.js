import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildActorModelMatrix,
  buildCharacterModelRenderData,
  buildWeaponAttachmentMatrix,
  appearanceMeshUrl,
  resolveActorEquipmentAttachments,
  resolveActorWeaponAttachments,
} from '../public/world-renderer.js';
import {
  createNifRuntimeAnimationIndex,
} from '../public/nif-controller-runtime.js';
import {
  decodeCharacterModelPackage,
} from '../public/character-mesh-format.js';
import {
  buildSkeletalPose,
  convertNifRowMatrixToWebglMatrix,
  prepareSkeletalAnimation,
} from '../public/skeletal-animation.js';
import {
  getAppearanceAssetMeshPackage,
} from '../src/appearance-assets.js';
import {
  deriveCharacterAppearance,
} from '../src/character-appearance.js';
import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const STARTER_CHARACTER = Object.freeze({
  id: 7,
  raceId: 1,
  classId: 1,
  genderId: 1,
});

function equippedRow(itemId, equippedSlot) {
  return {
    item_key: String(itemId),
    equipped_slot: equippedSlot,
    quantity: 1,
  };
}

function near(actual, expected, epsilon = 1e-3) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

test('单手剑盾与双手剑按 activeWeapon 选择骨架挂点并屏蔽冲突组', () => {
  const oneHanded = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [
      equippedRow(1249, 'weapon_L'),
      equippedRow(1206, 'weapon_R'),
    ],
  });
  assert.ok(oneHanded);
  assert.equal(oneHanded.activeWeapon, 0);
  assert.equal(oneHanded.activeWeaponGroup.key, 'one-handed');
  assert.equal(oneHanded.attachments.length, 0);
  assert.deepEqual(
    oneHanded.weaponAttachments.map((entry) => [
      entry.slotIndex,
      entry.itemId,
      entry.weaponType,
      entry.selectorModel,
      entry.selectorTexture,
      entry.targetBoneName,
      entry.meshUrl,
      entry.visible,
      entry.webRenderReady,
      entry.notRenderedReason,
    ]),
    [
      [
        0,
        1249,
        'shield',
        249,
        36,
        'Dummy_shield',
        '/api/appearance-assets/meshes/0249.json?texture=0036',
        true,
        true,
        null,
      ],
      [
        1,
        1206,
        '1hblade',
        116,
        105,
        'Dummy_weapon_r',
        '/api/appearance-assets/meshes/0116.json?texture=0105',
        true,
        true,
        null,
      ],
    ],
  );

  const twoHanded = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [
      equippedRow(1249, 'weapon_L'),
      equippedRow(1206, 'weapon_R'),
      equippedRow(10813, 'weapon_2hand'),
    ],
  });
  assert.ok(twoHanded);
  assert.equal(twoHanded.activeWeapon, 1);
  assert.equal(twoHanded.activeWeaponGroup.key, 'two-handed');
  assert.ok(
    twoHanded.diagnostics.lookcodeWarningCodes.includes('ACTIVE_WEAPON_CONFLICT'),
  );
  assert.deepEqual(
    twoHanded.weaponAttachments.map((entry) => [
      entry.slotIndex,
      entry.selectorModel,
      entry.targetBoneName,
      entry.visible,
      entry.webRenderReady,
      entry.notRenderedReason,
    ]),
    [
      [0, 249, 'Dummy_shield', false, false, 'INACTIVE_WEAPON_GROUP'],
      [1, 116, 'Dummy_weapon_r', false, false, 'INACTIVE_WEAPON_GROUP'],
      [2, 243, 'Dummy_weapon_r', true, true, null],
    ],
  );
  assert.equal(twoHanded.diagnostics.visibleWeaponAttachmentCount, 1);

  const recovered = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [equippedRow(20753, 'weapon_2hand')],
  });
  assert.ok(recovered);
  assert.equal(recovered.weaponAttachments.length, 1);
  assert.equal(recovered.weaponAttachments[0].selectorModel, 135);
  assert.equal(recovered.weaponAttachments[0].targetBoneName, 'Dummy_weapon_r');
  assert.equal(recovered.weaponAttachments[0].webRenderReady, true);
  assert.equal(recovered.weaponAttachments[0].notRenderedReason, null);
  assert.equal(recovered.unresolved.some((entry) => (
    entry.code === 'UNSUPPORTED_EQUIPMENT_NIF'
  )), false);
});

test('真实饰品与护甲附件按 Dummy 挂点进入统一装备解析，武器契约保持不变', () => {
  const appearance = deriveCharacterAppearance({
    character: STARTER_CHARACTER,
    inventory: [
      equippedRow(1206, 'weapon_R'),
      equippedRow(10346, 'ear_L'),
      equippedRow(5020, 'ear_R'),
      equippedRow(10428, 'neck'),
      equippedRow(5021, 'wrist_L'),
      equippedRow(5015, 'wrist_R'),
      equippedRow(20747, 'armor_head'),
      equippedRow(20756, 'armor_shoulder'),
    ],
  });
  assert.ok(appearance);
  assert.equal(appearance.weaponAttachments.length, 1);
  assert.equal(appearance.attachments.length, 8);
  assert.ok(appearance.attachments.every((entry) => entry.webRenderReady));

  const actor = { appearance };
  const weapons = resolveActorWeaponAttachments(actor);
  assert.deepEqual(
    weapons.map((entry) => [entry.sourceSlotName, entry.boneName]),
    [['weapon_R', 'Dummy_weapon_r']],
  );

  const equipment = resolveActorEquipmentAttachments(actor);
  assert.equal(equipment.length, 9);
  const nonWeapon = equipment.filter(
    (entry) => entry.attachmentKind === 'nonWeapon',
  );
  assert.equal(nonWeapon.length, 8);
  assert.deepEqual(
    nonWeapon.map((entry) => entry.boneName).sort(),
    [
      'Dummy_ear_l',
      'Dummy_ear_r',
      'Dummy_helm',
      'Dummy_necklace',
      'Dummy_shoulder_l',
      'Dummy_shoulder_r',
      'Dummy_wrist_l',
      'Dummy_wrist_r',
    ],
  );
  assert.equal(
    new Set(equipment.map((entry) => (
      `${entry.attachmentKind}|${entry.boneName}`
    ))).size,
    9,
  );
  assert.ok(nonWeapon.every((entry) => (
    entry.meshUrl.startsWith('/api/appearance-assets/meshes/')
  )));
  assert.equal(
    equipment.some((entry) => (
      entry.attachmentKind === 'weapon' && entry.boneName === 'Dummy_weapon_r'
    )),
    true,
  );
});

test('真实装备 NIF 转换为可解码网格包并覆盖已恢复控制器模型', () => {
  const cases = [
    {
      modelId: 116,
      textureId: 105,
      id: 'e0116',
      primitives: 1,
      vertices: 40,
      triangles: 70,
      skippedBillboards: 0,
      runtimeBillboards: 0,
      runtimePathControllers: 0,
      runtimeUvControllers: 0,
      runtimeAlphaControllers: 0,
      textureFile: '0105.png',
      nativeTextures: [],
    },
    {
      modelId: 247,
      textureId: 105,
      id: 'e0247',
      primitives: 1,
      vertices: 42,
      triangles: 56,
      skippedBillboards: 0,
      runtimeBillboards: 0,
      runtimePathControllers: 0,
      runtimeUvControllers: 0,
      runtimeAlphaControllers: 0,
      textureFile: '0105.png',
      nativeTextures: [],
    },
    {
      modelId: 249,
      textureId: 36,
      id: 'e0249',
      primitives: 1,
      vertices: 122,
      triangles: 72,
      skippedBillboards: 0,
      runtimeBillboards: 0,
      runtimePathControllers: 0,
      runtimeUvControllers: 0,
      runtimeAlphaControllers: 0,
      textureFile: '0036.png',
      nativeTextures: [],
    },
    {
      modelId: 135,
      textureId: 49,
      id: 'e0135',
      primitives: 15,
      vertices: 168,
      triangles: 188,
      skippedBillboards: 0,
      runtimeBillboards: 14,
      runtimePathControllers: 5,
      runtimeUvControllers: 0,
      runtimeAlphaControllers: 0,
      textureFile: '0049.png',
      nativeTextures: [
        ['0135_00', 64, 128],
        ['0135_01', 32, 32],
      ],
    },
    {
      modelId: 189,
      textureId: 55,
      id: 'e0189',
      primitives: 4,
      vertices: 238,
      triangles: 360,
      skippedBillboards: 0,
      runtimeBillboards: 0,
      runtimePathControllers: 0,
      runtimeUvControllers: 0,
      runtimeAlphaControllers: 2,
      textureFile: '0055.png',
      nativeTextures: [
        ['0189_00', 128, 128],
      ],
    },
    {
      modelId: 294,
      textureId: 107,
      id: 'e0294',
      primitives: 13,
      vertices: 203,
      triangles: 206,
      skippedBillboards: 0,
      runtimeBillboards: 12,
      runtimePathControllers: 6,
      runtimeUvControllers: 0,
      runtimeAlphaControllers: 0,
      textureFile: '0107.png',
      nativeTextures: [
        ['0294_00', 64, 128],
      ],
    },
    {
      modelId: 305,
      textureId: 106,
      id: 'e0305',
      primitives: 9,
      vertices: 392,
      triangles: 620,
      skippedBillboards: 0,
      runtimeBillboards: 4,
      runtimePathControllers: 0,
      runtimeUvControllers: 4,
      runtimeAlphaControllers: 1,
      textureFile: '0106.png',
      nativeTextures: [
        ['0305_00', 64, 64],
        ['0305_01', 64, 64],
      ],
    },
    {
      modelId: 307,
      textureId: 106,
      id: 'e0307',
      primitives: 13,
      vertices: 360,
      triangles: 592,
      skippedBillboards: 0,
      runtimeBillboards: 4,
      runtimePathControllers: 0,
      runtimeUvControllers: 8,
      runtimeAlphaControllers: 1,
      textureFile: '0106.png',
      nativeTextures: [
        ['0307_00', 64, 64],
        ['0307_01', 64, 64],
      ],
    },
  ];

  for (const expected of cases) {
    const mesh = getAppearanceAssetMeshPackage(expected.modelId, {
      textureId: expected.textureId,
    });
    assert.ok(mesh, `model ${expected.modelId}`);
    assert.equal(mesh.schema, 1);
    assert.equal(mesh.format, 'gayax-static-mesh-v1');
    assert.equal(mesh.packageFormat, 'gayax-equipment-mesh-package-v1');
    assert.equal(mesh.id, expected.id);
    assert.equal(mesh.assetId, expected.id);
    assert.equal(mesh.category, 'equipment');
    assert.equal(mesh.variant, 'attachment');
    assert.equal(mesh.source.modelId, expected.modelId);
    assert.equal(mesh.source.textureId, expected.textureId);
    assert.equal(mesh.source.rulesSource, 'web-replica-temporary');
    assert.equal(
      mesh.coordinateSystem.transform,
      '(x, y, z) -> (x, z, -y)',
    );
    assert.equal(mesh.coordinateSystem.determinant, 1);
    assert.equal(mesh.summary.vertexCount, expected.vertices);
    assert.equal(mesh.summary.triangleCount, expected.triangles);
    assert.equal(mesh.lods.length, 1);
    assert.equal(mesh.lods[0].primitives.length, expected.primitives);
    assert.equal(
      mesh.lods[0].skippedBillboardShapeCount,
      expected.skippedBillboards,
    );
    assert.equal(
      mesh.summary.skippedBillboardShapes,
      expected.skippedBillboards,
    );
    assert.equal(
      mesh.lods[0].sourceShapeCount,
      expected.primitives,
    );
    assert.equal(mesh.summary.outputShapes, expected.primitives);
    assert.equal(mesh.summary.runtimeBillboardShapes, expected.runtimeBillboards);
    assert.equal(
      mesh.summary.runtimePathControllers,
      expected.runtimePathControllers,
    );
    assert.equal(
      mesh.summary.runtimeUvControllers,
      expected.runtimeUvControllers,
    );
    assert.equal(
      mesh.summary.runtimeAlphaControllers,
      expected.runtimeAlphaControllers,
    );
    for (const primitive of mesh.lods[0].primitives) {
      assert.equal(primitive.group, 'equipment');
      assert.ok(primitive.runtime);
      if (primitive.runtime.billboardId !== null) {
        assert.ok(
          mesh.runtimeAnimation.billboards.some(
            (entry) => entry.id === primitive.runtime.billboardId,
          ),
        );
      }
      if (primitive.runtime.uvId !== null) {
        assert.ok(
          mesh.runtimeAnimation.uvControllers.some(
            (entry) => entry.id === primitive.runtime.uvId,
          ),
        );
      }
      if (primitive.runtime.alphaId !== null) {
        assert.ok(
          mesh.runtimeAnimation.alphaControllers.some(
            (entry) => entry.id === primitive.runtime.alphaId,
          ),
        );
      }
    }
    assert.deepEqual(mesh.textures, [
      {
        kind: 'appearance',
        id: expected.textureId,
        fileName: expected.textureFile,
        url: `/api/appearance-assets/textures/${expected.textureFile}`,
        width: null,
        height: null,
      },
      ...expected.nativeTextures.map(([id, width, height]) => ({
        kind: 'appearance-nif-texture',
        id,
        fileName: `${id}.png`,
        url: `/api/appearance-assets/nif-textures/${id}.png`,
        width,
        height,
      })),
    ]);
    for (const value of mesh.bounds.min) assert.ok(Number.isFinite(value));
    for (const value of mesh.bounds.max) assert.ok(Number.isFinite(value));
    assert.ok(mesh.bounds.size.some((value) => value > 0));

    const decoded = decodeCharacterModelPackage(mesh);
    assert.equal(decoded.lods.length, 1);
    assert.equal(decoded.lods[0].primitives.length, expected.primitives);
    let decodedVertices = 0;
    let decodedTriangles = 0;
    for (const primitive of decoded.lods[0].primitives) {
      const geometry = primitive.geometry;
      assert.equal(geometry.positions.length % 3, 0);
      const vertexCount = geometry.positions.length / 3;
      assert.equal(geometry.normals.length, vertexCount * 3);
      assert.equal(geometry.uvs.length, vertexCount * 2);
      assert.equal(geometry.indices.length % 3, 0);
      assert.deepEqual(
        primitive.runtime,
        mesh.lods[0].primitives.find(
          (candidate) => candidate.id === primitive.id,
        ).runtime,
      );
      decodedVertices += vertexCount;
      decodedTriangles += geometry.indices.length / 3;
    }
    assert.equal(decodedVertices, expected.vertices);
    assert.equal(decodedTriangles, expected.triangles);
    assert.equal(
      getAppearanceAssetMeshPackage(expected.modelId, {
        textureId: expected.textureId,
      }),
      mesh,
    );
  }

  assert.equal(getAppearanceAssetMeshPackage(999, { textureId: 105 }), null);
  assert.throws(
    () => getAppearanceAssetMeshPackage(116, { textureId: 0 }),
    /1\.\.255/,
  );
});

test('装备网格 URL 与运行时挂点解析过滤无效项且不拼接 PNG 后缀', () => {
  assert.equal(
    appearanceMeshUrl(116, 105),
    '/api/appearance-assets/meshes/0116.json?texture=0105',
  );
  assert.equal(
    appearanceMeshUrl(249, 36, '/custom/meshes/'),
    '/custom/meshes/0249.json?texture=0036',
  );
  assert.throws(() => appearanceMeshUrl(99, 1), /装备模型编号/);
  assert.throws(() => appearanceMeshUrl(116, 0), /装备纹理编号/);

  const actor = {
    id: 'weapon-actor',
    appearance: {
      weaponAttachments: [
        {
          slotIndex: 1,
          sourceSlotName: 'weapon_R',
          itemId: 1206,
          itemName: '旅行者短剑',
          targetBoneName: 'Dummy_weapon_r',
          selectorModel: 116,
          selectorTexture: 105,
          visible: true,
          webRenderReady: true,
          meshUrl: '/api/appearance-assets/meshes/0116.json?texture=0105',
        },
        {
          slotIndex: 0,
          targetBoneName: 'Dummy_shield',
          selectorModel: 249,
          selectorTexture: 36,
          visible: false,
          webRenderReady: true,
        },
        {
          slotIndex: 2,
          targetBoneName: 'Dummy_weapon_r',
          selectorModel: 243,
          selectorTexture: 37,
          visible: true,
          webRenderReady: false,
        },
        {
          slotIndex: 3,
          targetBoneName: null,
          selectorModel: 116,
          selectorTexture: 105,
          visible: true,
          webRenderReady: true,
        },
        {
          slotIndex: 4,
          targetBoneName: 'Dummy_weapon_l',
          selectorModel: 99,
          selectorTexture: 105,
          visible: true,
          webRenderReady: true,
        },
      ],
    },
  };
  assert.deepEqual(
    resolveActorWeaponAttachments(actor, '/custom/meshes'),
    [{
      slotIndex: 1,
      sourceSlotName: 'weapon_R',
      itemId: 1206,
      itemName: '旅行者短剑',
      modelId: 116,
      textureId: 105,
      boneName: 'Dummy_weapon_r',
      meshUrl: '/custom/meshes/0116.json?texture=0105',
      rulesSource: 'web-replica-temporary',
      bindingCertainty: 'B-inferred',
    }],
  );
  assert.deepEqual(resolveActorWeaponAttachments(null), []);
  assert.deepEqual(
    resolveActorWeaponAttachments({ appearance: { weaponAttachments: [] } }),
    [],
  );
});

test('骨架挂点矩阵随 p0001 idle/attack 姿态中的武器与盾牌骨变化', () => {
  const modelRaw = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'models',
      'p0001-hq.json',
    ),
    'utf8',
  ));
  const animationRaw = JSON.parse(fs.readFileSync(
    path.join(
      projectRoot,
      'imports',
      'gayax-character-assets',
      'animations',
      'p0001.json',
    ),
    'utf8',
  ));
  const renderData = buildCharacterModelRenderData(
    decodeCharacterModelPackage(modelRaw),
  );
  const prepared = prepareSkeletalAnimation(
    animationRaw,
    renderData.assetId,
    { lodIndex: renderData.lodIndex },
  );
  const idle = buildSkeletalPose(prepared, 'idle', 0.5, {
    fallbackAction: null,
  });
  const attack = buildSkeletalPose(prepared, 'attack', 0.5, {
    fallbackAction: null,
  });
  const actorMatrix = buildActorModelMatrix({ x: 1000, y: 2000, z: 3000 });
  const attachmentMatrices = {};

  for (const boneName of ['Dummy_weapon_r', 'Dummy_shield']) {
    const nodeIndex = prepared.nodeNameToIndex.get(boneName);
    assert.ok(Number.isInteger(nodeIndex), `${boneName} 节点不存在`);
    const boneSlice = idle.worldMatrices.subarray(
      nodeIndex * 16,
      nodeIndex * 16 + 16,
    );
    const idleBone = convertNifRowMatrixToWebglMatrix(boneSlice, {
      columnMajor: true,
    });
    const idleMatrix = buildWeaponAttachmentMatrix(
      actorMatrix,
      prepared,
      idle.worldMatrices,
      boneName,
    );
    const attackMatrix = buildWeaponAttachmentMatrix(
      actorMatrix,
      prepared,
      attack.worldMatrices,
      boneName,
    );
    assert.ok(idleMatrix);
    assert.ok(attackMatrix);
    near(idleMatrix[12], 1000 + idleBone[12]);
    near(idleMatrix[13], 2000 + idleBone[13]);
    near(idleMatrix[14], 3000 + idleBone[14]);
    assert.ok(
      Array.from(attackMatrix).some((value, index) => (
        Math.abs(value - idleMatrix[index]) > 0.05
      )),
      `${boneName} 挂点矩阵未随攻击动作变化`,
    );
    assert.ok(
      Math.hypot(
        attackMatrix[12] - idleMatrix[12],
        attackMatrix[13] - idleMatrix[13],
        attackMatrix[14] - idleMatrix[14],
      ) > 1,
      `${boneName} 攻击时挂点位置几乎未变化`,
    );
    attachmentMatrices[boneName] = idleMatrix;
  }
  assert.ok(
    Math.hypot(
      attachmentMatrices.Dummy_weapon_r[12]
        - attachmentMatrices.Dummy_shield[12],
      attachmentMatrices.Dummy_weapon_r[13]
        - attachmentMatrices.Dummy_shield[13],
      attachmentMatrices.Dummy_weapon_r[14]
        - attachmentMatrices.Dummy_shield[14],
    ) > 10,
  );
  assert.equal(
    buildWeaponAttachmentMatrix(
      actorMatrix,
      prepared,
      idle.worldMatrices,
      'Dummy_missing',
    ),
    null,
  );
  assert.equal(
    buildWeaponAttachmentMatrix(
      actorMatrix,
      prepared,
      new Float32Array(0),
      'Dummy_weapon_r',
    ),
    null,
  );
  assert.equal(
    buildWeaponAttachmentMatrix(actorMatrix, null, idle.worldMatrices, 'x'),
    null,
  );
});

test('装备网格 HTTP 路由支持 GET/HEAD 并区分非法、缺失与已恢复模型', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const response = await fetch(
      `${baseUrl}/api/appearance-assets/meshes/0116.json?texture=0105`,
    );
    assert.equal(response.status, 200);
    assert.match(
      response.headers.get('content-type'),
      /application\/json/,
    );
    const bodyBytes = Buffer.from(await response.arrayBuffer());
    const payload = JSON.parse(bodyBytes.toString('utf8'));
    assert.equal(payload.packageFormat, 'gayax-equipment-mesh-package-v1');
    assert.equal(payload.id, 'e0116');
    assert.equal(payload.summary.vertexCount, 40);
    assert.equal(payload.summary.triangleCount, 70);
    assert.equal(payload.textures[0].fileName, '0105.png');
    assert.equal(payload.source.modelId, 116);
    assert.equal(payload.source.textureId, 105);

    const head = await fetch(
      `${baseUrl}/api/appearance-assets/meshes/0116.json?texture=0105`,
      { method: 'HEAD' },
    );
    assert.equal(head.status, 200);
    assert.equal(
      Number(head.headers.get('content-length')),
      bodyBytes.length,
    );
    assert.equal((await head.arrayBuffer()).byteLength, 0);

    for (const query of [
      '0105.png',
      '0',
      '999',
      '1.5',
      '12345',
      '',
    ]) {
      const invalid = await fetch(
        `${baseUrl}/api/appearance-assets/meshes/0116.json?texture=${query}`,
      );
      assert.equal(invalid.status, 400, `texture=${query}`);
      assert.equal(
        (await invalid.json()).error.code,
        'APPEARANCE_MESH_TEXTURE_INVALID',
      );
    }

    const missing = await fetch(
      `${baseUrl}/api/appearance-assets/meshes/0999.json?texture=0105`,
    );
    assert.equal(missing.status, 404);
    assert.equal(
      (await missing.json()).error.code,
      'APPEARANCE_MESH_NOT_FOUND',
    );

    const recovered = await fetch(
      `${baseUrl}/api/appearance-assets/meshes/0135.json?texture=0105`,
    );
    assert.equal(recovered.status, 200);
    const recoveredMesh = await recovered.json();
    assert.equal(recoveredMesh.id, 'e0135');
    assert.equal(recoveredMesh.source.modelId, 135);
    assert.equal(recoveredMesh.source.textureId, 105);
    assert.equal(recoveredMesh.summary.vertexCount, 168);
    assert.equal(recoveredMesh.summary.triangleCount, 188);
    assert.equal(recoveredMesh.lods[0].primitives.length, 15);
    assert.equal(recoveredMesh.summary.skippedBillboardShapes, 0);
    assert.equal(recoveredMesh.summary.runtimeBillboardShapes, 14);
    assert.equal(recoveredMesh.summary.runtimePathControllers, 5);
    assert.equal(recoveredMesh.lods[0].sourceShapeCount, 15);
    assert.deepEqual(
      recoveredMesh.textures.map((entry) => entry.fileName),
      ['0105.png', '0135_00.png', '0135_01.png'],
    );
  } finally {
    await app.close();
  }
});

test('扩展恢复装备的运行时索引计数与客户端诊断契约一致', () => {
  const cases = [
    {
      modelId: 294,
      textureId: 107,
      billboards: 12,
      pathControllers: 6,
      uvControllers: 0,
      alphaControllers: 0,
    },
    {
      modelId: 305,
      textureId: 106,
      billboards: 4,
      pathControllers: 0,
      uvControllers: 4,
      alphaControllers: 1,
    },
    {
      modelId: 307,
      textureId: 106,
      billboards: 4,
      pathControllers: 0,
      uvControllers: 8,
      alphaControllers: 1,
    },
  ];
  for (const expected of cases) {
    const mesh = getAppearanceAssetMeshPackage(
      expected.modelId,
      { textureId: expected.textureId },
    );
    const index = createNifRuntimeAnimationIndex(mesh.runtimeAnimation);
    assert.ok(index, `模型 ${expected.modelId} 缺少运行时索引`);
    assert.equal(index.billboards.size, expected.billboards);
    assert.equal(index.pathControllers.size, expected.pathControllers);
    assert.equal(index.uvControllers.size, expected.uvControllers);
    assert.equal(index.alphaControllers.size, expected.alphaControllers);
  }

  const gameScript = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  assert.match(
    gameScript,
    /runtimeAnimationReady: entry\.runtimeAnimationReady,\s*runtimeBillboardNodes: entry\.runtimeBillboardNodes,\s*runtimePathControllers: entry\.runtimePathControllers,\s*runtimeUvControllers: entry\.runtimeUvControllers,\s*runtimeAlphaControllers: entry\.runtimeAlphaControllers,/,
  );
});
