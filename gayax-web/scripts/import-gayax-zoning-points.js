#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_VMDK_DIR,
  extractVmdkFiles,
} from './import-gayax-patrol-nodes.js';
import { parseLegacyFrm, readLegacyTableBuffers } from './legacy-mysql.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_TABLE = '/lib/mysql/NewWorld/ZoningPoint';

export const ZONING_POINT_SOURCE_DIR = path.join(
  projectRoot,
  'imports',
  'gayax-server',
  'mysql',
  'NewWorld',
);
export const DEFAULT_OUTPUT_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-zoning-points.json',
);
export const DEFAULT_MANIFEST_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-zoning-points.manifest.json',
);
export const DEFAULT_PROVENANCE_PATH = path.join(
  ZONING_POINT_SOURCE_DIR,
  'ZoningPoint.provenance.json',
);
export const DEFAULT_CONTENT_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-content.json',
);
export const DEFAULT_ZONE_LIST_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-server',
  'zone_list',
  'test',
);

export const ZONING_POINT_SOURCE_FILES = Object.freeze({
  frm: Object.freeze({
    key: 'frm',
    path: `${SOURCE_TABLE}.frm`,
    archivePath: 'imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    bytes: 9112,
    sha256: '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
  }),
  myd: Object.freeze({
    key: 'myd',
    path: `${SOURCE_TABLE}.MYD`,
    archivePath: 'imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    bytes: 6930,
    sha256: 'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
  }),
  myi: Object.freeze({
    key: 'myi',
    path: `${SOURCE_TABLE}.MYI`,
    archivePath: 'imports/gayax-server/mysql/NewWorld/ZoningPoint.MYI',
    bytes: 7168,
    sha256: '43aa526e0a46aa31cd9dd1cef0fab135d74217312e120c7b80b184e269acbf0f',
  }),
});

const EXPECTED_COLUMNS = [
  ['ZoneID', 'int'],
  ['GameID', 'int'],
  ['ToZoneID', 'int'],
  ['x_min', 'float'],
  ['y_min', 'float'],
  ['z_min', 'float'],
  ['x_max', 'float'],
  ['y_max', 'float'],
  ['z_max', 'float'],
  ['dx', 'float'],
  ['dy', 'float'],
  ['dz', 'float'],
  ['dh', 'float'],
  ['ZPID', 'int'],
  ['need_itemid', 'int'],
  ['need_itemtype', 'enum'],
  ['Priority', 'tinyint'],
];

const RUNTIME_EVIDENCE = Object.freeze({
  sqlQuery: Object.freeze({
    virtualAddress: '0x081567e0',
    text:
      'SELECT ToZoneID, x_min, y_min, z_min, x_max, y_max, z_max, '
      + 'dx, dy, dz, dh, need_itemid, need_itemtype+0 '
      + 'FROM ZoningPoint WHERE ZoneID = %hu ORDER BY Priority LIMIT %d',
  }),
  functions: Object.freeze([
    Object.freeze({
      symbol: 'read_zoning_points',
      virtualAddress: '0x080e57a0',
      detail: '由 read_zone_data 调用，读取 ZoningPoint 到运行时缓冲。',
    }),
    Object.freeze({
      symbol: 'get_zoning_dest_zoneid',
      virtualAddress: '0x080e5b88',
      detail: '按玩家 x/y/z 命中 AABB，返回目标 ToZoneID、dx/dy/dz/dh 与票券条件。',
    }),
    Object.freeze({
      symbol: 'perform_localspawn',
      virtualAddress: '0x08092c04',
      detail: '传送判定调用方，随后进入 spawn_goto_zone。',
    }),
    Object.freeze({
      symbol: 'spawn_goto_zone',
      virtualAddress: '0x080e60c0',
      detail: '将 dx/dy/dz/dh 加到当前坐标并发送玩家到目标 Zone。',
    }),
    Object.freeze({
      symbol: 'do_spawn_enter_newzone',
      virtualAddress: '0x0809298c',
      detail: '进入新 Zone 时检查 need_itemid / need_itemtype 对应的物品条件。',
    }),
    Object.freeze({
      symbol: 'do_event_teleport',
      virtualAddress: '0x08114894',
      detail:
        '事件包传 portalId，经 find_portal 取出目的地落点；Portal.zoneID 是目的地 Zone，'
        + '不是来源 Zone。',
    }),
    Object.freeze({
      symbol: 'is_combined_zone',
      virtualAddress: '0x080e6d34',
      detail: '参数 % 100 > 0x59 时返回真；499 属于现代组合区。',
    }),
    Object.freeze({
      symbol: 'get_player_split_zoneid',
      virtualAddress: '0x080e6d84',
      detail:
        '在组合区同百位段中按玩家世界坐标匹配子区边界；499 内的玩家可被解析到自由城子区 410。',
    }),
    Object.freeze({
      symbol: 'adjust_current_zone_location',
      virtualAddress: '0x08072d34',
      detail:
        '当 find_location_position 无名称时，对组合区调用 get_player_split_zoneid 并写回位置名称记录。',
    }),
    Object.freeze({
      symbol: 'adjust_current_zone_location_97',
      virtualAddress: '0x08072e40',
      detail: 'Unicode 角色记录上的同构组合区位置修正路径。',
    }),
  ]),
  combinedZoneResolution: Object.freeze({
    combinedZoneRule: 'zoneId % 100 > 0x59',
    modernCombinedZoneId: 499,
    resolvedSubzoneId: 410,
    evidence:
      '499 % 100 = 99 > 89；get_player_split_zoneid 在同百位段中按坐标匹配子区，'
      + 'Zone 410 的 bounds (10000,25000)-(15000,30000) 完整位于 Zone 499 '
      + '(0,13000)-(25000,35000) 内。',
    legacySplitRowsTouching410: Object.freeze([61, 62, 81, 82, 85, 86]),
    interpretation:
      '410 是组合区 499 的自由城子区，不是直接通过 ZoningPoint 从 499 切换而来；'
      + '旧 400/403/407 已并入现代 499。Web 将两区拆为独立世界实例，显式门只实现'
      + '组合区成员边界，不能记作直接 ZoningPoint 行。',
  }),
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function relativeProjectPath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function fileInputRecord(filePath, buffer = fs.readFileSync(filePath)) {
  return {
    path: relativeProjectPath(filePath),
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
}

function readJsonFile(filePath) {
  const buffer = fs.readFileSync(filePath);
  return {
    buffer,
    input: fileInputRecord(filePath, buffer),
    value: JSON.parse(buffer.toString('utf8')),
  };
}

function enumLabel(column, value) {
  if (!Number.isInteger(value) || value < 1 || value > column.intervalLabels.length) {
    throw new Error(`ZoningPoint.${column.name} 枚举编号越界: ${value}`);
  }
  return column.intervalLabels[value - 1];
}

function normalizeVmdkSource(vmdkDir, source) {
  const sourceDirectory = relativeProjectPath(vmdkDir);
  const descriptorPath = path.join(vmdkDir, source.descriptor);
  return {
    sourceDirectory,
    descriptor: source.descriptor,
    descriptorFile: {
      path: relativeProjectPath(descriptorPath),
      name: source.descriptorFile.name,
      bytes: source.descriptorFile.bytes,
      sha256: source.descriptorFile.sha256,
    },
    partitions: source.partitions,
    partition: source.partition,
    filesystem: source.filesystem,
    extents: source.extents,
    extentCount: source.extents.length,
    logicalDiskBytes: source.extents.reduce(
      (total, extent) => total + extent.logicalBytes,
      0,
    ),
    physicalExtentBytes: source.extents.reduce(
      (total, extent) => total + extent.physicalBytes,
      0,
    ),
  };
}

function verifyExtractedFiles(extracted) {
  const files = {};
  for (const spec of Object.values(ZONING_POINT_SOURCE_FILES)) {
    const file = extracted.files[spec.key];
    const buffer = file?.buffer;
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`缺少 ZoningPoint.${spec.key} 源文件缓冲区`);
    }
    const actualBytes = buffer.length;
    const actualSha256 = sha256(buffer);
    if (actualBytes !== spec.bytes || actualSha256 !== spec.sha256) {
      throw new Error(
        `ZoningPoint ${spec.key} 校验失败: bytes=${actualBytes}/${spec.bytes}, `
        + `sha256=${actualSha256}/${spec.sha256}`,
      );
    }
    files[spec.key] = {
      name: path.posix.basename(spec.path),
      sourcePath: spec.path,
      archivePath: spec.archivePath,
      bytes: actualBytes,
      sha256: actualSha256,
      inode: file.inode,
      inodeSize: file.inodeSize,
      blockPointers: file.blockPointers,
    };
  }
  return files;
}

export function readZoningPointSourceFiles({
  vmdkDir = DEFAULT_VMDK_DIR,
} = {}) {
  const fileSpecs = Object.values(ZONING_POINT_SOURCE_FILES);
  const extracted = extractVmdkFiles(vmdkDir, fileSpecs);
  const files = verifyExtractedFiles(extracted);
  const provenance = {
    schema: 1,
    kind: 'gayax-zoning-point-source-provenance',
    database: 'Gayax辉煌服务端 MySQL 5.0.15 NewWorld MyISAM',
    table: 'ZoningPoint',
    transport: 'Red Hat Linux sparse VMDK ext3',
    extractionCommand: 'npm run extract:zoning-points',
    source: normalizeVmdkSource(vmdkDir, extracted.source),
    files,
    verification: {
      allFilesMatchExpectedHash: true,
      originalImageModified: false,
      archiveWritesLimitedToImports: true,
    },
  };
  return {
    extracted,
    provenance,
    files,
  };
}

export function extractZoningPointSourceFiles({
  vmdkDir = DEFAULT_VMDK_DIR,
  archiveDir = ZONING_POINT_SOURCE_DIR,
  provenancePath = DEFAULT_PROVENANCE_PATH,
} = {}) {
  const extracted = readZoningPointSourceFiles({ vmdkDir });
  fs.mkdirSync(archiveDir, { recursive: true });
  for (const spec of Object.values(ZONING_POINT_SOURCE_FILES)) {
    fs.writeFileSync(
      path.join(archiveDir, path.posix.basename(spec.path)),
      extracted.extracted.files[spec.key].buffer,
    );
  }
  fs.mkdirSync(path.dirname(provenancePath), { recursive: true });
  fs.writeFileSync(
    provenancePath,
    `${JSON.stringify(extracted.provenance, null, 2)}\n`,
  );
  return extracted;
}

function verifyArchivedSourceFiles({
  archiveDir = ZONING_POINT_SOURCE_DIR,
  provenancePath = DEFAULT_PROVENANCE_PATH,
} = {}) {
  const files = {};
  for (const spec of Object.values(ZONING_POINT_SOURCE_FILES)) {
    const filePath = path.join(archiveDir, path.posix.basename(spec.path));
    const buffer = fs.readFileSync(filePath);
    const actualSha256 = sha256(buffer);
    if (buffer.length !== spec.bytes || actualSha256 !== spec.sha256) {
      throw new Error(
        `归档 ZoningPoint.${spec.key} 校验失败: bytes=${buffer.length}/${spec.bytes}, `
        + `sha256=${actualSha256}/${spec.sha256}`,
      );
    }
    files[spec.key] = {
      buffer,
      input: fileInputRecord(filePath, buffer),
    };
  }

  let provenanceBuffer;
  let provenance;
  let provenanceInput = null;
  if (fs.existsSync(provenancePath)) {
    provenanceBuffer = fs.readFileSync(provenancePath);
    provenance = JSON.parse(provenanceBuffer.toString('utf8'));
    provenanceInput = fileInputRecord(provenancePath, provenanceBuffer);
    for (const spec of Object.values(ZONING_POINT_SOURCE_FILES)) {
      const described = provenance.files?.[spec.key];
      if (
        described?.sha256 !== spec.sha256
        || described?.bytes !== spec.bytes
        || described?.archivePath !== spec.archivePath
      ) {
        throw new Error(`来源元数据与归档 ZoningPoint.${spec.key} 不一致`);
      }
    }
  } else {
    throw new Error(`缺少 ZoningPoint 来源元数据: ${provenancePath}`);
  }

  return {
    files,
    provenance,
    provenanceInput,
  };
}

function parseActiveZoneScope(content, zoneList) {
  if (!Array.isArray(content.playableZoneIds)) {
    throw new Error('gayax-content.json 缺少 playableZoneIds');
  }
  const contentOrder = content.playableZoneIds.map(String);
  const activeZoneIds = [...contentOrder].sort(
    (left, right) => Number(left) - Number(right),
  );
  if (
    activeZoneIds.length !== 17
    || new Set(activeZoneIds).size !== activeZoneIds.length
    || activeZoneIds.some((zoneId) => !/^[1-9]\d*$/.test(zoneId))
  ) {
    throw new Error(`活跃 Zone 集合异常: ${activeZoneIds.join(', ')}`);
  }

  const match = /(?:^|\r?\n)ZONES="([^"]*)"/m.exec(zoneList.buffer.toString('utf8'));
  if (!match) {
    throw new Error('zone_list/test 缺少 ZONES 定义');
  }
  const zoneListIds = match[1].trim().split(/\s+/).filter(Boolean);
  const activeZoneSet = new Set(activeZoneIds);
  const enabledZones = zoneListIds.filter((zoneId) => zoneId !== '000');
  if (
    enabledZones.length !== activeZoneIds.length
    || enabledZones.some((zoneId) => !activeZoneSet.has(zoneId))
  ) {
    throw new Error(
      `zone_list/test 与 playableZoneIds 不一致: ${enabledZones.join(', ')}`,
    );
  }

  const zoneById = new Map(content.zones.map((zone) => [String(zone.id), zone]));
  const nodes = activeZoneIds.map((zoneId) => {
    const zone = zoneById.get(zoneId);
    if (!zone) {
      throw new Error(`gayax-content.json 缺少活跃 Zone ${zoneId}`);
    }
    return {
      zoneId: Number(zoneId),
      id: zoneId,
      name: zone.name,
    };
  });

  return {
    activeZoneIds,
    contentOrder,
    nodes,
    input: {
      content: content.input,
      zoneList: zoneList.input,
    },
  };
}

function compareZonePairs(left, right) {
  return (
    Number(left.fromZoneId) - Number(right.fromZoneId)
    || Number(left.toZoneId) - Number(right.toZoneId)
    || left.priority - right.priority
    || left.zpid - right.zpid
  );
}

function findTicketItem(content, itemId) {
  const item = content.itemDefinitions.find((entry) => entry.id === itemId);
  if (!item) {
    throw new Error(`gayax-content.json 缺少票券物品 ${itemId}`);
  }
  return {
    id: item.id,
    localizedName: item.localizedName,
    sourceName: item.sourceName,
    englishName: item.englishName,
    category: item.category,
    level: item.level,
  };
}

function buildDirectedEdges({
  records,
  sourceRecords,
  activeZoneIds,
  needItemTypeColumn,
  content,
  contentSha256,
}) {
  const activeSet = new Set(activeZoneIds);
  const rows = records
    .filter((row) => (
      activeSet.has(String(row.ZoneID)) && activeSet.has(String(row.ToZoneID))
    ))
    .map((row) => ({
      row,
      sourceRecord: sourceRecords[row.sourcePhysicalIndex],
    }));
  const ticketIds = new Set(
    rows
      .map(({ row }) => row.need_itemid)
      .filter((itemId) => itemId !== 0),
  );
  const ticketItems = new Map(
    [...ticketIds].map((itemId) => [itemId, findTicketItem(content, itemId)]),
  );

  return rows
    .map(({ row, sourceRecord }) => {
      const needItemTypeLabel = enumLabel(needItemTypeColumn, row.need_itemtype);
      const ticketRequired = row.need_itemid !== 0;
      const item = ticketRequired ? ticketItems.get(row.need_itemid) : null;
      return {
        id: `${row.ZoneID}->${row.ToZoneID}`,
        from: String(row.ZoneID),
        to: String(row.ToZoneID),
        fromZoneId: row.ZoneID,
        toZoneId: row.ToZoneID,
        zpid: row.ZPID,
        gameId: row.GameID,
        priority: row.Priority,
        triggerBox: {
          min: { x: row.x_min, y: row.y_min, z: row.z_min },
          max: { x: row.x_max, y: row.y_max, z: row.z_max },
        },
        delta: {
          dx: row.dx,
          dy: row.dy,
          dz: row.dz,
          dh: row.dh,
        },
        ticket: {
          required: ticketRequired,
          needItemId: row.need_itemid,
          needItemType: row.need_itemtype,
          needItemTypeLabel,
          ...(ticketRequired
            ? {
                item,
                itemEvidence: {
                  path: `itemDefinitions[id=${row.need_itemid}]`,
                  source: 'imports/gayax-content.json',
                  sha256: contentSha256,
                },
                consumptionStatus:
                  needItemTypeLabel === 'disappear'
                    ? 'enum-label-disappear-suggests-consumption; exact-runtime-branch-unresolved'
                    : 'required-item-type-requires-follow-up',
              }
            : {}),
        },
        evidence: {
          kind: 'direct-zoning-point-row',
          table: 'NewWorld.ZoningPoint',
          zpid: row.ZPID,
          sourcePhysicalIndex: row.sourcePhysicalIndex,
          sourceOffset: sourceRecord.offset,
          sourceRecordSha256: sourceRecord.sha256,
          sqlQueryAddress: RUNTIME_EVIDENCE.sqlQuery.virtualAddress,
          lookupFunction: 'get_zoning_dest_zoneid@0x080e5b88',
          applyFunction: 'spawn_goto_zone@0x080e60c0',
          matchRule: 'player x/y/z inside inclusive triggerBox AABB',
          destinationRule: 'target zone = ToZoneID; target position = source position + delta',
        },
      };
    })
    .sort(compareZonePairs);
}

function buildUndirectedEdges(directedEdges) {
  const grouped = new Map();
  for (const edge of directedEdges) {
    const firstZoneId = Math.min(edge.fromZoneId, edge.toZoneId);
    const secondZoneId = Math.max(edge.fromZoneId, edge.toZoneId);
    const pairKey = `${firstZoneId}-${secondZoneId}`;
    if (!grouped.has(pairKey)) {
      grouped.set(pairKey, {
        pairKey,
        zones: [firstZoneId, secondZoneId],
        edges: [],
      });
    }
    grouped.get(pairKey).edges.push(edge);
  }

  return [...grouped.values()]
    .sort((left, right) => (
      left.zones[0] - right.zones[0] || left.zones[1] - right.zones[1]
    ))
    .map((entry) => {
      const [firstZoneId, secondZoneId] = entry.zones;
      const directions = [...entry.edges].sort(
        (left, right) => left.fromZoneId - right.fromZoneId,
      );
      const expectedKeys = new Set([
        `${firstZoneId}->${secondZoneId}`,
        `${secondZoneId}->${firstZoneId}`,
      ]);
      const actualKeys = new Set(directions.map((edge) => edge.id));
      if (
        directions.length !== 2
        || actualKeys.size !== expectedKeys.size
        || [...expectedKeys].some((key) => !actualKeys.has(key))
      ) {
        throw new Error(`ZoningPoint 边 ${entry.pairKey} 不是成对双向记录`);
      }
      return {
        id: entry.pairKey,
        pairKey: entry.pairKey,
        from: String(firstZoneId),
        to: String(secondZoneId),
        zones: entry.zones,
        directedEdgeIds: directions.map((edge) => edge.id),
        reciprocal: true,
        ticketRequired: directions.some((edge) => edge.ticket.required),
        directions: directions.map((edge) => ({
          id: edge.id,
          zpid: edge.zpid,
          from: edge.from,
          to: edge.to,
          sourcePhysicalIndex: edge.evidence.sourcePhysicalIndex,
          sourceRecordSha256: edge.evidence.sourceRecordSha256,
          triggerBox: edge.triggerBox,
          delta: edge.delta,
          ticket: edge.ticket,
        })),
        evidence: {
          kind: 'reciprocal-zoning-point-rows',
          table: 'NewWorld.ZoningPoint',
          zpids: directions.map((edge) => edge.zpid),
          sourcePhysicalIndexes: directions.map(
            (edge) => edge.evidence.sourcePhysicalIndex,
          ),
          sourceRecordSha256s: directions.map(
            (edge) => edge.evidence.sourceRecordSha256,
          ),
          note: '每个方向均由原表中的独立 ZoningPoint 行直接给出。',
        },
      };
    });
}

function buildGraphCoverage({
  activeZoneIds,
  nodes,
  records,
  directedEdges,
  undirectedEdges,
}) {
  const activeSet = new Set(activeZoneIds);
  const neighbors = new Map(activeZoneIds.map((zoneId) => [zoneId, new Set()]));
  const incomingCounts = new Map(activeZoneIds.map((zoneId) => [zoneId, 0]));
  const outgoingCounts = new Map(activeZoneIds.map((zoneId) => [zoneId, 0]));
  for (const edge of directedEdges) {
    outgoingCounts.set(edge.from, outgoingCounts.get(edge.from) + 1);
    incomingCounts.set(edge.to, incomingCounts.get(edge.to) + 1);
  }
  for (const edge of undirectedEdges) {
    neighbors.get(edge.from).add(edge.to);
    neighbors.get(edge.to).add(edge.from);
  }

  const visited = new Set();
  const components = [];
  for (const start of activeZoneIds) {
    if (visited.has(start)) continue;
    const queue = [start];
    const component = [];
    visited.add(start);
    while (queue.length > 0) {
      const current = queue.shift();
      component.push(current);
      for (const neighbor of neighbors.get(current)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    component.sort((left, right) => Number(left) - Number(right));
    components.push(component);
  }

  const nodeSummaries = nodes.map((node) => ({
    ...node,
    directOutgoingCount: outgoingCounts.get(node.id),
    directIncomingCount: incomingCounts.get(node.id),
    undirectedDegree: neighbors.get(node.id).size,
    isolated: neighbors.get(node.id).size === 0,
  }));
  const isolatedZoneIds = nodeSummaries
    .filter((node) => node.isolated)
    .map((node) => node.id);
  const excludedRowsTouchingScope = records
    .filter((row) => (
      activeSet.has(String(row.ZoneID)) !== activeSet.has(String(row.ToZoneID))
    ))
    .map((row) => ({
      zpid: row.ZPID,
      from: String(row.ZoneID),
      to: String(row.ToZoneID),
      sourcePhysicalIndex: row.sourcePhysicalIndex,
      reason: 'one endpoint is outside current active-zone scope',
    }));

  return {
    activeZoneCount: activeZoneIds.length,
    connectedZoneCount: nodeSummaries.filter((node) => !node.isolated).length,
    isolatedZoneIds,
    connectedComponents: components,
    nodes: nodeSummaries,
    excludedRowsTouchingScope,
  };
}

function buildTicketConditions(directedEdges, needItemTypeColumn) {
  return {
    field: 'need_itemid',
    typeField: 'need_itemtype',
    enumLabels: Object.fromEntries(
      needItemTypeColumn.intervalLabels.map((label, index) => [index + 1, label]),
    ),
    rule: 'need_itemid != 0 时要求持有该票券；need_itemtype 的 enum 标签为 storage/disappear。',
    directions: directedEdges
      .filter((edge) => edge.ticket.required)
      .map((edge) => ({
        edgeId: edge.id,
        from: edge.from,
        to: edge.to,
        zpid: edge.zpid,
        needItemId: edge.ticket.needItemId,
        needItemType: edge.ticket.needItemType,
        needItemTypeLabel: edge.ticket.needItemTypeLabel,
        item: edge.ticket.item,
        consumptionStatus: edge.ticket.consumptionStatus,
        evidence: {
          sourcePhysicalIndex: edge.evidence.sourcePhysicalIndex,
          sourceRecordSha256: edge.evidence.sourceRecordSha256,
          itemEvidence: edge.ticket.itemEvidence,
        },
      })),
  };
}

export function buildZoningPointArchive({
  archiveDir = ZONING_POINT_SOURCE_DIR,
  provenancePath = DEFAULT_PROVENANCE_PATH,
  contentPath = DEFAULT_CONTENT_PATH,
  zoneListPath = DEFAULT_ZONE_LIST_PATH,
  outputPath = DEFAULT_OUTPUT_PATH,
  extractFromVmdk = false,
  vmdkDir = DEFAULT_VMDK_DIR,
} = {}) {
  if (extractFromVmdk) {
    extractZoningPointSourceFiles({
      vmdkDir,
      archiveDir,
      provenancePath,
    });
  }
  const archived = verifyArchivedSourceFiles({ archiveDir, provenancePath });
  const frmBuffer = archived.files.frm.buffer;
  const mydBuffer = archived.files.myd.buffer;
  const definition = parseLegacyFrm(frmBuffer);
  if (definition.recordLength !== 63) {
    throw new Error(`ZoningPoint 记录宽度应为 63，实际为 ${definition.recordLength}`);
  }
  const columns = definition.columns.map((column) => [column.name, column.type]);
  if (JSON.stringify(columns) !== JSON.stringify(EXPECTED_COLUMNS)) {
    throw new Error(`ZoningPoint 列结构不符: ${JSON.stringify(columns)}`);
  }
  const needItemTypeColumn = definition.columns.find(
    (column) => column.name === 'need_itemtype',
  );
  if (JSON.stringify(needItemTypeColumn.intervalLabels) !== JSON.stringify([
    'storage',
    'disappear',
  ])) {
    throw new Error(
      `ZoningPoint.need_itemtype 枚举标签异常: `
      + `${JSON.stringify(needItemTypeColumn.intervalLabels)}`,
    );
  }
  if (mydBuffer.length % definition.recordLength !== 0) {
    throw new Error(
      `ZoningPoint.MYD 长度 ${mydBuffer.length} 不是记录宽度 `
      + `${definition.recordLength} 的整数倍`,
    );
  }

  const physicalRows = mydBuffer.length / definition.recordLength;
  const sourceRecords = Array.from({ length: physicalRows }, (_, index) => {
    const offset = index * definition.recordLength;
    const raw = mydBuffer.subarray(offset, offset + definition.recordLength);
    return {
      physicalIndex: index,
      offset,
      statusByte: raw[0],
      active: raw[0] === 0xff,
      bytes: raw.length,
      sha256: sha256(raw),
      rawHex: raw.toString('hex'),
    };
  });
  const statusCounts = {};
  for (const record of sourceRecords) {
    const key = String(record.statusByte);
    statusCounts[key] = (statusCounts[key] ?? 0) + 1;
  }
  const deletedRows = sourceRecords.filter((record) => !record.active).length;
  if (physicalRows !== 110 || deletedRows !== 0 || statusCounts[255] !== 110) {
    throw new Error(
      `ZoningPoint 行状态异常: physical=${physicalRows}, deleted=${deletedRows}, `
      + `statusCounts=${JSON.stringify(statusCounts)}`,
    );
  }

  const legacyTable = readLegacyTableBuffers(frmBuffer, mydBuffer);
  if (legacyTable.rows.length !== 110) {
    throw new Error(`ZoningPoint 活跃行应为 110，实际为 ${legacyTable.rows.length}`);
  }
  const records = legacyTable.rows.map((row, index) => ({
    sourcePhysicalIndex: index,
    sourceOffset: index * definition.recordLength,
    sourceStatusByte: 255,
    sourceRecordSha256: sourceRecords[index].sha256,
    ...row,
    needItemTypeLabel: enumLabel(needItemTypeColumn, row.need_itemtype),
  }));

  const contentFile = readJsonFile(contentPath);
  const content = {
    ...contentFile.value,
    input: contentFile.input,
  };
  const zoneListBuffer = fs.readFileSync(zoneListPath);
  const zoneListFile = {
    buffer: zoneListBuffer,
    input: fileInputRecord(zoneListPath, zoneListBuffer),
  };
  const activeZoneScope = parseActiveZoneScope(content, zoneListFile);
  const directedEdges = buildDirectedEdges({
    records,
    sourceRecords,
    activeZoneIds: activeZoneScope.activeZoneIds,
    needItemTypeColumn,
    content,
    contentSha256: contentFile.input.sha256,
  });
  const undirectedEdges = buildUndirectedEdges(directedEdges);
  if (directedEdges.length !== 34 || undirectedEdges.length !== 17) {
    throw new Error(
      `活跃 Zone 边数异常: directed=${directedEdges.length}, `
      + `undirected=${undirectedEdges.length}`,
    );
  }
  const coverage = buildGraphCoverage({
    activeZoneIds: activeZoneScope.activeZoneIds,
    nodes: activeZoneScope.nodes,
    records,
    directedEdges,
    undirectedEdges,
  });
  if (
    coverage.connectedZoneCount !== 16
    || JSON.stringify(coverage.isolatedZoneIds) !== JSON.stringify(['410'])
    || coverage.excludedRowsTouchingScope.length !== 6
  ) {
    throw new Error(
      `活跃 Zone 覆盖异常: connected=${coverage.connectedZoneCount}, `
      + `isolated=${coverage.isolatedZoneIds.join(',')}, `
      + `excluded=${coverage.excludedRowsTouchingScope.length}`,
    );
  }
  const ticketConditions = buildTicketConditions(
    directedEdges,
    needItemTypeColumn,
  );
  if (ticketConditions.directions.length !== 2) {
    throw new Error(
      `票券方向数应为 2，实际为 ${ticketConditions.directions.length}`,
    );
  }

  const archive = {
    schema: 1,
    kind: 'gayax-zoning-points',
    source: {
      database: archived.provenance.database,
      table: 'ZoningPoint',
      transport: archived.provenance.transport,
      ...archived.provenance.source,
      files: archived.provenance.files,
      recordLayout: '<Biii10fiiBb>',
      recordLayoutDescription:
        'status u8 + ZoneID/GameID/ToZoneID i32 + 10 float32 + ZPID/need_itemid i32 '
        + '+ need_itemtype u8 + Priority i8',
      recordLength: definition.recordLength,
      physicalRows,
      activeRows: legacyTable.rows.length,
      deletedRows,
      statusCounts,
      records: sourceRecords,
    },
    fields: definition.columns.map((column) => ({
      name: column.name,
      type: column.type,
      typeCode: column.typeCode,
      recordPosition: column.recordPosition,
      dataOffset: column.dataOffset,
      recordWidth: column.recordWidth,
      declaredLength: column.declaredLength,
      storedLength: column.storedLength,
      intervalNumber: column.intervalNumber,
      intervalLabels: column.intervalLabels,
    })),
    records,
    activeZoneScope: {
      source: activeZoneScope.input,
      ids: activeZoneScope.activeZoneIds.map(Number),
      contentOrder: activeZoneScope.contentOrder.map(Number),
      nodes: activeZoneScope.nodes,
    },
    graph: {
      scope: 'rows where both ZoneID and ToZoneID are in the current 17 active zones',
      directedEdges,
      undirectedEdges,
      ticketConditions,
      coverage,
    },
    evidence: {
      status: 'recovered-from-original-vmdk-mysql-table',
      tablePath: SOURCE_TABLE,
      recordSemantics: {
        triggerBox:
          'x_min/y_min/z_min..x_max/y_max/z_max 是来源 Zone 的世界坐标 AABB 触发区。',
        delta:
          'dx/dy/dz/dh 在进入 ToZoneID 时加到当前坐标；dh 为朝向增量。',
        ticket:
          'need_itemid != 0 时要求票券；need_itemtype=2 的 FRM enum 标签为 '
          + 'disappear，精确扣除分支仍待单独确认。',
        portal:
          'Portal.zoneID 是目的地落点 Zone，不是来源 Zone；Portal 表不能独立恢复'
          + '源→目标边。',
      },
      ...RUNTIME_EVIDENCE,
      limitations: [
        '当前 17 个活跃 Zone 中，直接边覆盖 16 个节点；Zone 410 的 6 行仅连接非活跃旧区 '
          + '400/403/407，因此在活跃子图内是孤立节点。',
        'is_combined_zone(0x080e6d34) 与 get_player_split_zoneid(0x080e6d84) 已闭合 '
          + '499→410 的组合区子区映射；但它不是直接 ZoningPoint 行，且不存在 410↔599 证据。',
        'need_itemtype=2 的 enum 标签是 disappear，结合票券语义可判断需要并很可能消耗；'
          + 'do_spawn_enter_newzone 的 param_4==2 分支会清空对应物品槽，完整调用参数链仍待交叉确认。',
        'ZoningPoint 坐标为原服务端世界坐标；Web 本地地形坐标转换需由使用方保持现有投影约定。',
        '本归档只证明 ZoningPoint 表记录与已恢复控制流，不替代原版完整运行时传送事件链。',
      ],
    },
  };

  const outputText = `${JSON.stringify(archive, null, 2)}\n`;
  const outputBuffer = Buffer.from(outputText);
  const manifest = {
    output: relativeProjectPath(outputPath),
    outputBytes: outputBuffer.length,
    outputSha256: sha256(outputBuffer),
    schema: 1,
    kind: 'gayax-zoning-points',
    counts: {
      sourceRecords: physicalRows,
      parsedRows: records.length,
      fields: definition.columns.length,
      activeRows: legacyTable.rows.length,
      deletedRows,
      activeZones: activeZoneScope.activeZoneIds.length,
      connectedActiveZones: coverage.connectedZoneCount,
      isolatedActiveZones: coverage.isolatedZoneIds.length,
      directedEdges: directedEdges.length,
      undirectedEdges: undirectedEdges.length,
      ticketRequiredDirectedEdges: ticketConditions.directions.length,
      ticketRequiredUndirectedEdges: undirectedEdges.filter(
        (edge) => edge.ticketRequired,
      ).length,
      excludedRowsTouchingActiveScope:
        coverage.excludedRowsTouchingScope.length,
      vmdkExtents: archive.source.extentCount,
    },
    inputs: {
      frm: {
        ...archived.files.frm.input,
        sourcePath: ZONING_POINT_SOURCE_FILES.frm.path,
      },
      myd: {
        ...archived.files.myd.input,
        sourcePath: ZONING_POINT_SOURCE_FILES.myd.path,
      },
      myi: {
        ...archived.files.myi.input,
        sourcePath: ZONING_POINT_SOURCE_FILES.myi.path,
      },
      provenance: archived.provenanceInput,
      content: contentFile.input,
      zoneList: zoneListFile.input,
    },
    source: {
      descriptor: archive.source.descriptor,
      descriptorFile: archive.source.descriptorFile,
      partition: archive.source.partition,
      filesystem: archive.source.filesystem,
      extentCount: archive.source.extentCount,
      logicalDiskBytes: archive.source.logicalDiskBytes,
      physicalExtentBytes: archive.source.physicalExtentBytes,
      recordLength: archive.source.recordLength,
      recordLayout: archive.source.recordLayout,
      statusCounts: archive.source.statusCounts,
    },
    graph: {
      activeZoneIds: archive.activeZoneScope.ids,
      connectedZoneIds: coverage.nodes
        .filter((node) => !node.isolated)
        .map((node) => node.zoneId),
      isolatedZoneIds: coverage.isolatedZoneIds.map(Number),
      connectedComponents: coverage.connectedComponents.map((component) => (
        component.map(Number)
      )),
      undirectedEdges: undirectedEdges.map((edge) => ({
        id: edge.id,
        zones: edge.zones,
        directedEdgeIds: edge.directedEdgeIds,
        ticketRequired: edge.ticketRequired,
        zpids: edge.evidence.zpids,
      })),
    },
    ticketConditions,
    evidence: {
      status: archive.evidence.status,
      tablePath: archive.evidence.tablePath,
      sqlQuery: archive.evidence.sqlQuery,
      functions: archive.evidence.functions,
      combinedZoneResolution: archive.evidence.combinedZoneResolution,
      limitations: archive.evidence.limitations,
    },
  };
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;

  return {
    archive,
    manifest,
    outputText,
    manifestText,
    provenance: archived.provenance,
  };
}

export function writeZoningPointArchive(options = {}) {
  const outputPath = options.outputPath ?? DEFAULT_OUTPUT_PATH;
  const manifestPath = options.manifestPath ?? DEFAULT_MANIFEST_PATH;
  const built = buildZoningPointArchive({ ...options, outputPath });
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  const outputBuffer = Buffer.from(built.outputText);
  fs.writeFileSync(outputPath, outputBuffer);
  fs.writeFileSync(manifestPath, built.manifestText);
  return {
    ...built,
    outputPath,
    manifestPath,
  };
}

function parseArgs(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argv[index + 1];
    if (argument === '--extract') {
      options.extractFromVmdk = true;
    } else if (argument === '--vmdk-dir' && value) {
      options.vmdkDir = path.resolve(value);
      index += 1;
    } else if (argument === '--archive-dir' && value) {
      options.archiveDir = path.resolve(value);
      index += 1;
    } else if (argument === '--provenance' && value) {
      options.provenancePath = path.resolve(value);
      index += 1;
    } else if (argument === '--content' && value) {
      options.contentPath = path.resolve(value);
      index += 1;
    } else if (argument === '--zone-list' && value) {
      options.zoneListPath = path.resolve(value);
      index += 1;
    } else if (argument === '--output' && value) {
      options.outputPath = path.resolve(value);
      index += 1;
    } else if (argument === '--manifest' && value) {
      options.manifestPath = path.resolve(value);
      index += 1;
    }
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const built = writeZoningPointArchive(options);
  console.log(
    `已导入 ZoningPoint：${built.manifest.counts.parsedRows} 行解析结果，`
    + `${built.manifest.counts.directedEdges} 条有向边 / `
    + `${built.manifest.counts.undirectedEdges} 条无向边，`
    + `${built.manifest.counts.ticketRequiredDirectedEdges} 个票券方向`,
  );
  console.log(
    `清单已写入 ${built.manifest.output}（${built.manifest.outputBytes} 字节，`
    + `${built.manifest.outputSha256}）`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
