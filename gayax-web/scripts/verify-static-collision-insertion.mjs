import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGrsFile, decodeGrsResource, createKeyStream } from './grs.js';
import { parseNif, collectSceneLods } from '../src/nif-format.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  NIF_AV_OBJECT_APP_CULLED_MASK,
  NIF_AV_OBJECT_PROPAGATE_MASK,
  NIF_PROPAGATE_NONE,
  NIF_PROPAGATE_USE_TRIANGLES,
  NIF_PROPAGATE_USE_OBBS,
  NIF_PROPAGATE_CONTINUE,
  NIF_PROPAGATE_SKIP_COLLISION,
  describeEnvironmentShapeCollision,
} from '../src/environment-mesh.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputRelativePath = 'gayax-web/output/reverse-e90-static-collision/evidence.json';
const outputPath = path.join(projectRoot, outputRelativePath);
const writeMode = process.argv.includes('--write');
const clientPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const buildingGrsPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'Resource',
  'TObjects',
  'building.grs',
);
const infoGrsPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'Resource',
  'Zone',
  'info.grs',
);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const checks = [];
const checkIds = new Set();
const check = (id, condition, detail = '') => {
  if (checkIds.has(id)) throw new Error(`duplicate check id: ${id}`);
  checkIds.add(id);
  checks.push({ id, passed: Boolean(condition), detail: String(detail) });
};
const sortObject = (value, comparator = (left, right) => left.localeCompare(right)) => (
  Object.fromEntries(Object.entries(value).sort(([left], [right]) => comparator(left, right)))
);
const sortNumericObject = (value) => (
  Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => Number(left) - Number(right)),
  )
);

const inputSpecs = {
  client: {
    filePath: clientPath,
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    byteLength: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  buildingGrs: {
    filePath: buildingGrsPath,
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    byteLength: 19_561_585,
    sha256: '494d53eca3485c1e606b3869585079f2178f187e7c9196ecfcd3326f71a51490',
  },
  infoGrs: {
    filePath: infoGrsPath,
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/info.grs',
    byteLength: 464_083,
    sha256: 'aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23',
  },
};

const inputBytes = {};
const inputArtifacts = {};
for (const [key, spec] of Object.entries(inputSpecs)) {
  if (!fs.existsSync(spec.filePath)) {
    process.stderr.write(`missing ${key}: ${spec.filePath}\n`);
    process.exit(2);
  }
  const bytes = fs.readFileSync(spec.filePath);
  const digest = sha256(bytes);
  inputBytes[key] = bytes;
  inputArtifacts[key] = {
    logicalPath: spec.logicalPath,
    byteLength: bytes.length,
    sha256: digest,
  };
  check(`input.${key}.length`, bytes.length === spec.byteLength, `${bytes.length} == ${spec.byteLength}`);
  check(`input.${key}.sha256`, digest === spec.sha256, digest);
}

function parsePe32(buffer) {
  check('pe.mz', buffer.subarray(0, 2).toString('hex') === '4d5a', buffer.subarray(0, 2).toString('hex'));
  const peOffset = buffer.readUInt32LE(0x3c);
  check('pe.signature', buffer.subarray(peOffset, peOffset + 4).toString('hex') === '50450000', hex(peOffset));
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeaderOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalHeaderOffset);
  const imageBase = buffer.readUInt32LE(optionalHeaderOffset + 28);
  const sizeOfImage = buffer.readUInt32LE(optionalHeaderOffset + 56);
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = optionalHeaderOffset + optionalHeaderSize + index * 40;
    const name = buffer.subarray(offset, offset + 8).toString('latin1').replace(/\0.*$/, '');
    sections.push({
      name,
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: imageBase + buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
      characteristics: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionAt = (address) => sections.find((section) => (
    address >= section.virtualAddress
    && address < section.virtualAddress + section.rawSize
  ));
  const bytesAt = (address, length) => {
    const section = sectionAt(address);
    if (!section) throw new Error(`unmapped virtual address ${hex(address)}`);
    const relative = address - section.virtualAddress;
    if (relative + length > section.virtualSize || relative + length > section.rawSize) {
      throw new Error(`virtual read out of range ${hex(address)}+${length}`);
    }
    return buffer.subarray(
      section.rawPointer + relative,
      section.rawPointer + relative + length,
    );
  };
  return {
    buffer,
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    optionalMagic,
    imageBase,
    sizeOfImage,
    sections,
    sectionAt,
    bytesAt,
    u32At: (address) => bytesAt(address, 4).readUInt32LE(0),
    floatAt: (address) => bytesAt(address, 4).readFloatLE(0),
    cstringAt: (address) => {
      const section = sectionAt(address);
      if (!section) throw new Error(`unmapped string address ${hex(address)}`);
      const relative = address - section.virtualAddress;
      const start = section.rawPointer + relative;
      const end = buffer.indexOf(0, start);
      if (end === -1 || end >= section.rawPointer + section.rawSize) {
        throw new Error(`unterminated string at ${hex(address)}`);
      }
      return buffer.subarray(start, end).toString('latin1');
    },
  };
}

const pe = parsePe32(inputBytes.client);
check('pe.machine.i386', pe.machine === 0x014c, hex(pe.machine, 4));
check('pe.optional.pe32', pe.optionalMagic === 0x010b, hex(pe.optionalMagic, 4));
check('pe.imageBase', pe.imageBase === 0x0040_0000, hex(pe.imageBase));
check('pe.sizeOfImage', pe.sizeOfImage === 0x004d_2000, hex(pe.sizeOfImage));
check('pe.sectionCount', pe.sectionCount === 5, String(pe.sectionCount));
const textSection = pe.sections.find((section) => section.name === '.text');
check('pe.text.present', Boolean(textSection), textSection?.name || 'missing');

const functionSpecs = [
  ['collision_entry_nearest', 'FUN_004a4140', 0x4a4140, 0x4a41ef, 'd645e75dc0e11c6b57c533bff811eeb997cd883678f8a93a92d53a73f8e96b62', '83ec0c8b442418535556578bf98b4c24', '±500 查询、候选遍历、最近命中选择，初始距离 10000'],
  ['collision_dispatch', 'FUN_004a4cd0', 0x4a4cd0, 0x4a4f88, '43cff2a0ae5fd0245a9f863fa914577ca79ae166e206ddd424f3a0c4539080b9', '83ec28538bd9833b00750933c05b83c4', '按 propagate 位过滤后按 RTTI 分派几何碰撞'],
  ['non_registration_mask', 'FUN_00568290', 0x568290, 0x568362, '4cda620351c532dfa5a0b9e2ccfb4fc58f1cd25ca9a6ec112f374ea918ba4900', '538b5c2408568bcbe8933f090085c074', '清位与附件/子节点遍历，不接触空间管理器'],
  ['spatial_recenter', 'FUN_0056eeb0', 0x56eeb0, 0x56f0e0, '76cb7f41ea0e7277b93c74f833c2248311ae5bdf93795f5f03ced097a9334d55', '83ec10535556578bf98b470833db3bc3', '2000 单位阈值重居中、±20000 查询、双缓冲引用计数更新'],
  ['record_expand_aabb', 'FUN_0056ee20', 0x56ee20, 0x56eea0, '303bbca91c2d92020114915c5e05bb5fd7c3e5728202d3275cb9666ae5327e54', '83ec108b442414d9401cd86030d94020', '以记录 +0x1c/+0x20 中心与 +0x30 半径扩管理器 AABB'],
  ['model_loader_budgeted', 'FUN_0056f0f0', 0x56f0f0, 0x56f45e, '442f3e8ec4257c69577a86c3d9db41c385d1c25db5016b5d90d769632f5691dc', '558bec83e4f881ec8000000053555657', '0.02 时间片加载 DAT_0086ddf8 列表并写对象 +0x10'],
  ['spatial_reset', 'FUN_0056f460', 0x56f460, 0x56f521, '9a0a9453af171181ecf0c44053abf2bf4b75f2d82c2190ad26f199e2d5f35541', '568bf1c705e0dd860000000000c705e4', '重置缓存、树根、AABB、池与查询向量'],
  ['model_loader_all', 'FUN_0056f530', 0x56f530, 0x56f7cf, '324654db72f2dca1eb968660f6c1b1344171b1c8f9c4efde44a095b6ad4cfe38', '558bec83e4f883ec788b0decdd860053', '全量加载 DAT_0086ddf8 列表并写对象 +0x10'],
  ['spatial_construct', 'FUN_0056f7d0', 0x56f7d0, 0x56f8b3, '4ea03d26c42ab0bff4dbb1a0f7be442c45b1afc74180d6f83e46ecfc63332bf7', '53568bf15733ff897e14897e18897e0c', '构造 world+0xffb4 并创建 de74/de78/de7c 三个 0x14 字节向量对象'],
  ['spatial_destruct', 'FUN_0056f8e0', 0x56f8e0, 0x56f970, '3b0774c97c48c0500dee6bbbb0b098703268ae8e4ea20b460ba980bf37ed31f8', '568bf18b4e085733ff3bcfc70628b267', '析构树根、三向量及记录/溢出池'],
  ['tob_row_parse', 'FUN_0056f980', 0x56f980, 0x570292, 'c118a664a5c55a6fa6d823253b765574ccfe8eeb77b1636f8e064fed9a3bce38', '81ece40200005355565733db5353894c', '读 z%03d.tob 的 0x20 字节行并复制为 0x38 字节记录'],
  ['zone_family_build', 'FUN_005702a0', 0x5702a0, 0x5705b6, '1b0bc1a23fe50117288ba068b471e56f1fb917fd30aac8f8582ba7f5d8da22a1', '81ec70020000538bd98b431c558bac24', '扫描 param*100..param*100+99、分配池、插入并构建四叉树'],
  ['tree_insert', 'FUN_00570710', 0x570710, 0x5707a8, 'e7b9c82d7bfab459271996bf03279154368e9815d78e1a5b7ecbead93c1c3ebc', '8b5424048b421483ec0883f80a7508d9', '半开 AABB 插入叶链或溢出链'],
  ['tree_split', 'FUN_005707b0', 0x5707b0, 0x571167, '40a39f286e8043d1fdea682045dfca49834b20fa8aa14eedd9b1155036ff4350', '81ecb000000053568bf1837e38080f86', 'count>=9 且 depth<=9 时四分并递归'],
  ['recenter_collect', 'FUN_00571190', 0x571190, 0x5711fe, 'e825d1d1730232e8b1f9e515a498623e02312872ad657e1ed39633b243d7f2fe', '558b6c2408578bf9d94714d85d00dfe0', '包含式 AABB 递归收集并追加活动集合'],
  ['query_clear_and_window', 'FUN_00571200', 0x571200, 0x57127f, '316e2a909e9fabd0bbe56da49b22ce925486206d2875615e02b9f077a124b64c', '83ec10568bf18b0d7cde860085c97407', '清空 de7c、构造 ±500 查询矩形并调用 5712e0'],
  ['query_index_rtti', 'FUN_00571280', 0x571280, 0x5712d5, '6dbddf2508f37995728a4faef38c1615e23f51c794076868801e52d31f164b81', '8b0d7cde86008b4424043b41047c0533', '按结果下标取对象并沿 RTTI 链匹配 NiNode(0x008c0458)'],
  ['query_traverse_append', 'FUN_005712e0', 0x5712e0, 0x5713c2, '7bf05fdd1243b3001af0ae5579f665b53a39346bac88737f15fc55a3e15ebafc', '53558b6c240c56578bf9d94714d85d00', '包含式 AABB 遍历、叶/溢出 +0x10 过滤与溢出去重追加'],
  ['result_clear', 'FUN_00592160', 0x592160, 0x5921fb, 'f50567b616773d80e957beb94fd744a2338d47ddf95b59f746b7751297b63e1c', '558bec83ec0c894df88b450825ff0000', '结果容器清空辅助；00571212 前以 push 0 调用并重置容器'],
  ['result_append', 'FUN_00592360', 0x592360, 0x59244f, '37aa2c31b4327e1e5910e7ee450e555b458a137b1ce47bc11503dc84ba1f2d15', '558bec83ec18894de8c745f400000000', '结果容器尾部追加/扩容辅助；叶与溢出链均经此追加根指针'],
  ['world_lifecycle_span', 'FUN_00579690', 0x579690, 0x579db1, '0a262f09b206ef39da13c3bdc0ce7bd9beb783350e4b71590c3dc6da4b1bb4de', '83ec1c535556578bf98db7a4ff0000bd', '含初始化与析构时的 world+0xffb4 接线'],
  ['world_rebuild_span', 'FUN_0057a0e0', 0x57a0e0, 0x57ac03, '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc', '81ec3c03000053558be98b8d9cff0000', '含 0x57a48f→5702a0 重建接线'],
  ['world_frame_span', 'FUN_0057d9e0', 0x57d9e0, 0x57dcc2, '56c4dd44172e8dea5975e350145aa4dda6aa834ddaa1cdcbe5d3af8c4085a934', '83ec0c568bf18b8e0cff000085c9577e', '含 0x57daec 帧更新与加载器调用'],
  ['world_reset_span', 'FUN_0057e210', 0x57e210, 0x57e5e2, '1d49b47113925d42e739d5dfc61ee16be681f0f7efac6545b89555a51d957b14', '515355568bf18b8e10ff000033db3bcb', '含 0x57e4bc→56f460 重置接线'],
  ['nocollision_prepass', 'FUN_00584880', 0x584880, 0x584946, 'e59a20459889ceccaccc491663076aee52798e991a5f484400498f07fbb8d715', '538b5c240855568be9578bcbe8af8300', '递归检查 NiStringExtraData nocollision 并写 propagate=4'],
  ['av_flags_serialize', 'FUN_005b9750', 0x5b9750, 0x5b9a79, '609f0be9b8d0a5c604e18b430ffac484a629d4e12352c4cb2829311c1e89c275', '53568b74240c57568bd9e851e4ffffa1', '仅序列化 m_bAppCulled 与 bits1..3 的 propagate 名称'],
  ['av_propagate_set', 'FUN_005b9a90', 0x5b9a90, 0x5b9aa8, '4f32963d8f0e766299a0c79fb91cf73acf8aa56250c16519ad1a1d1a81a28230', '8b4424048d1400668b411425f1ff0000', 'propagate 写值：value*2 | (oldFlags & 0xfff1)'],
];

const functionAnchors = [];
for (const [id, name, start, end, expectedSha, expectedFirst16, role] of functionSpecs) {
  const size = end - start + 1;
  const bytes = pe.bytesAt(start, size);
  const digest = sha256(bytes);
  const first16 = bytes.subarray(0, 16).toString('hex');
  check(`function.${id}.range`, start <= end && size > 0, `${hex(start)}..${hex(end)}`);
  check(`function.${id}.sha256`, digest === expectedSha, digest);
  check(`function.${id}.first16`, first16 === expectedFirst16, first16);
  functionAnchors.push({
    id,
    name,
    start: hex(start),
    end: hex(end),
    inclusiveSize: size,
    sha256: digest,
    entryFirst16Hex: first16,
    role,
  });
}
const sortedFunctions = [...functionAnchors].sort((left, right) => (
  Number.parseInt(left.start, 16) - Number.parseInt(right.start, 16)
));
check(
  'function.spans.nonOverlapping',
  sortedFunctions.every((entry, index) => (
    index === 0
    || Number.parseInt(entry.start, 16) > Number.parseInt(sortedFunctions[index - 1].end, 16)
  )),
  String(sortedFunctions.length),
);

const instructionSpecs = [
  ['world.init.lea', 0x57879e, '8d8eb4ff0000', 'LEA ECX,[ESI+world+0xffb4]'],
  ['world.init.call', 0x5787aa, 'e82170ffff', 'CALL FUN_0056f7d0', 0x56f7d0],
  ['world.destroy.lea', 0x579c71, '8d8fb4ff0000', 'LEA ECX,[EDI+world+0xffb4]'],
  ['world.destroy.call', 0x579c77, 'e8645cffff', 'CALL FUN_0056f8e0', 0x56f8e0],
  ['world.rebuild.lea', 0x57a489, '8d8db4ff0000', 'LEA ECX,[EBP+world+0xffb4]'],
  ['world.rebuild.call', 0x57a48f, 'e80c5effff', 'CALL FUN_005702a0', 0x5702a0],
  ['world.frame.lea', 0x57daec, '8daeb4ff0000', 'LEA EBP,[ESI+world+0xffb4]'],
  ['world.frame.mov1', 0x57daf7, '8bcd', 'MOV ECX,EBP'],
  ['world.frame.update_call', 0x57daf9, 'e8b213ffff', 'CALL FUN_0056eeb0', 0x56eeb0],
  ['world.frame.mov2', 0x57db06, '8bcd', 'MOV ECX,EBP'],
  ['world.frame.load_budgeted_call', 0x57db0a, 'e8e115ffff', 'CALL FUN_0056f0f0', 0x56f0f0],
  ['world.frame.load_all_call', 0x57db11, 'e81a1affff', 'CALL FUN_0056f530', 0x56f530],
  ['world.reset.lea', 0x57e4bc, '8d8eb4ff0000', 'LEA ECX,[ESI+world+0xffb4]'],
  ['world.reset.call', 0x57e4c2, 'e8990fffff', 'CALL FUN_0056f460', 0x56f460],
  ['tob.expand_path_call', 0x570112, 'e809edffff', 'CALL FUN_0056ee20', 0x56ee20],
  ['tob.expand_memory_call', 0x570289, 'e892ebffff', 'CALL FUN_0056ee20', 0x56ee20],
  ['zone.load_tob_call', 0x5704c2, 'e8b9f4ffff', 'CALL FUN_0056f980', 0x56f980],
  ['zone.insert_call', 0x570543, 'e8c8010000', 'CALL FUN_00570710', 0x570710],
  ['zone.split_root_call', 0x570552, 'e859020000', 'CALL FUN_005707b0', 0x5707b0],
  ['zone.range_math', 0x5702ed, '8d44ad00568d34808d44ad058d2c80c1e602', '计算 [param*100, param*100+100)'],
  ['split.count8', 0x5707ba, '837e38080f86', 'CMP [ESI+0x38],8 / JBE'],
  ['split.depth9', 0x5707c4, '83bc24bc0000000a0f8d', 'CMP [ESP+0xbc],10 / JGE return；depth<=9 才可真分裂'],
  ['query.clear_load', 0x571206, '8b0d7cde8600', 'MOV ECX,[0x0086de7c]'],
  ['query.clear_call', 0x571212, 'e8490f0200', 'CALL 0x00592160', 0x592160],
  ['query.root_load', 0x57121b, '8b8ebcff0000', 'MOV ECX,[ESI+world+0xffbc]'],
  ['query.traverse_call', 0x57125f, 'e87c000000', 'CALL FUN_005712e0', 0x5712e0],
  ['query.recurse_call', 0x57133d, 'e89effffff', 'CALL FUN_005712e0', 0x5712e0],
  ['query.append_leaf_call', 0x571368, 'e8f30f0200', 'CALL 0x00592360', 0x592360],
  ['query.append_overflow_call', 0x5713ab, 'e8b00f0200', 'CALL 0x00592360', 0x592360],
  ['query.index_load', 0x571280, '8b0d7cde86008b4424043b41047c05', '读取结果容器并做有符号 index<count 过滤；无显式下界检查'],
  ['entry.best_constant', 0x4a415d, 'c744242000401c46', 'bestDistance=10000.0f'],
  ['entry.query_call', 0x4a4165, 'e896d00c00', 'CALL FUN_00571200', 0x571200],
  ['entry.index0_call', 0x4a4175, 'e806d10c00', 'CALL FUN_00571280', 0x571280],
  ['entry.dispatch_call', 0x4a4192, 'e8390b0000', 'CALL FUN_004a4cd0', 0x4a4cd0],
  ['entry.next_call', 0x4a41c9, 'e8b2d00c00', 'CALL FUN_00571280', 0x571280],
  ['dispatch.propagate4_gate', 0x4a4dc2, '663d08000f84', 'CMP AX,8 / JE skip'],
  ['dispatch.mode1_gate', 0x4a4dcc, '837b3c01750a663d02000f84', 'CMP [EBX+0x3c],1 / CMP AX,2'],
  ['nocollision.rtti_cmp', 0x5848aa, '3dd4098c0074', 'CMP EAX,0x008c09d4'],
  ['nocollision.push_string', 0x5848cb, '68906a800050ffd7', 'PUSH 0x00806a90 / PUSH EAX / CALL EDI'],
  ['nocollision.set4_sequence', 0x5848da, '6a048bcbe8ad510300', 'PUSH 4 / MOV ECX,EBX / CALL FUN_005b9a90', 0x5b9a90, 4],
  ['nocollision.recurse_call', 0x584936, 'e845ffffff', 'CALL FUN_00584880', 0x584880],
  ['flags.serialize_bit0', 0x5b9781, '8a43142401506878aa8000', 'flags&1 → m_bAppCulled'],
  ['flags.serialize_propagate', 0x5b9942, '8a5314bfc8a98000d1ea83c9ff33c083e207', 'flags>>1 &7 与 m_ePropagate 字符串'],
  ['flags.propagate_setter', 0x5b9a90, '8b4424048d1400668b411425f1ff00000bd066895114c20400', 'value*2 | (old&0xfff1)'],
  ['nonreg.clear_mask', 0x5682a1, 'b9f9ff000066214808', 'MOV ECX,0xfff9 / AND [EAX+8],CX'],
];

const instructionAnchors = [];
for (const [id, address, expectedHex, description, callTarget, callOffset = 0] of instructionSpecs) {
  const bytes = pe.bytesAt(address, expectedHex.length / 2);
  const actualHex = bytes.toString('hex');
  check(`instruction.${id}.bytes`, actualHex === expectedHex, actualHex);
  let target = null;
  let callAddress = null;
  if (callTarget !== undefined) {
    callAddress = address + callOffset;
    target = callAddress + 5 + bytes.readInt32LE(callOffset + 1);
    check(`instruction.${id}.target`, target === callTarget, `${hex(target)} == ${hex(callTarget)}`);
  }
  instructionAnchors.push({
    id,
    address: hex(address),
    bytes: actualHex,
    description,
    ...(callTarget === undefined ? {} : {
      callInstructionAddress: hex(callAddress),
      callTarget: hex(target),
    }),
  });
}

const textBytes = pe.bytesAt(textSection.virtualAddress, textSection.virtualSize);
const findAllBytes = (haystack, needle) => {
  const positions = [];
  let cursor = 0;
  while (true) {
    const position = haystack.indexOf(needle, cursor);
    if (position === -1) break;
    positions.push(position);
    cursor = position + 1;
  }
  return positions;
};

const worldOffsetRoles = new Map([
  [0x57879e, { role: 'world_init', callTarget: '0x0056f7d0' }],
  [0x579c71, { role: 'world_destruct', callTarget: '0x0056f8e0' }],
  [0x57a489, { role: 'world_rebuild', callTarget: '0x005702a0' }],
  [0x57daec, { role: 'world_frame_update', callTarget: '0x0056eeb0' }],
  [0x57e4bc, { role: 'world_reset', callTarget: '0x0056f460' }],
]);
const worldOffsetScan = findAllBytes(textBytes, Buffer.from('b4ff0000', 'hex')).map((position) => {
  const displacementAddress = textSection.virtualAddress + position;
  const instructionAddress = displacementAddress - 2;
  const instructionBytes = pe.bytesAt(instructionAddress, 6);
  const meta = worldOffsetRoles.get(instructionAddress) || { role: 'unexpected', callTarget: null };
  return {
    instructionAddress: hex(instructionAddress),
    instructionBytes: instructionBytes.toString('hex'),
    role: meta.role,
    callTarget: meta.callTarget,
  };
});
check('scan.world_ffb4.count', worldOffsetScan.length === 5, String(worldOffsetScan.length));
check(
  'scan.world_ffb4.closed',
  sameJson(
    worldOffsetScan.map((entry) => entry.instructionAddress),
    [...worldOffsetRoles.keys()].map((address) => hex(address)),
  ),
  worldOffsetScan.map((entry) => entry.instructionAddress).join(','),
);
check(
  'scan.world_ffb4.encodings',
  worldOffsetScan.every((entry) => ['8d8eb4ff0000', '8d8fb4ff0000', '8d8db4ff0000', '8daeb4ff0000'].includes(entry.instructionBytes)),
  worldOffsetScan.map((entry) => entry.instructionBytes).join(','),
);

const resultGlobalRoles = new Map([
  [0x56f883, { opcode: 'write', role: 'constructor_assign_new_vector' }],
  [0x56f88b, { opcode: 'write', role: 'constructor_assign_alternate_new_vector' }],
  [0x56f928, { opcode: 'read', role: 'destructor_delete_check' }],
  [0x56f938, { opcode: 'write', role: 'destructor_null_after_delete' }],
  [0x571206, { opcode: 'read', role: 'query_clear_result_vector' }],
  [0x571280, { opcode: 'read', role: 'result_index_select' }],
  [0x57135d, { opcode: 'read', role: 'append_leaf_root' }],
  [0x57137a, { opcode: 'read', role: 'append_overflow_root' }],
  [0x5713b0, { opcode: 'read', role: 'append_dedup_refresh' }],
]);
const resultGlobalScan = findAllBytes(textBytes, Buffer.from('7cde8600', 'hex')).map((position) => {
  const displacementAddress = textSection.virtualAddress + position;
  const instructionAddress = displacementAddress - 2;
  const bytes = pe.bytesAt(instructionAddress, 6);
  const prefix = bytes.subarray(0, 2).toString('hex');
  const meta = resultGlobalRoles.get(instructionAddress) || { opcode: 'unexpected', role: 'unexpected' };
  return {
    instructionAddress: hex(instructionAddress),
    instructionBytes: bytes.toString('hex'),
    prefixHex: prefix,
    access: meta.opcode,
    role: meta.role,
  };
});
check('scan.result_de7c.count', resultGlobalScan.length === 9, String(resultGlobalScan.length));
check(
  'scan.result_de7c.closed',
  sameJson(
    resultGlobalScan.map((entry) => entry.instructionAddress),
    [...resultGlobalRoles.keys()].map((address) => hex(address)),
  ),
  resultGlobalScan.map((entry) => entry.instructionAddress).join(','),
);
check(
  'scan.result_de7c.prefixes',
  resultGlobalScan.every((entry) => (
    (entry.access === 'write' && entry.prefixHex.startsWith('89'))
    || (entry.access === 'read' && entry.prefixHex === '8b0d')
  )),
  resultGlobalScan.map((entry) => `${entry.instructionAddress}:${entry.prefixHex}`).join(','),
);

function findCmp85Imm16Or32(bytes, baseAddress) {
  const matches = [];
  for (let index = 0; index < bytes.length; index += 1) {
    for (const operandSize16 of [false, true]) {
      let pointer = index;
      if (operandSize16) {
        if (bytes[pointer] !== 0x66) continue;
        pointer += 1;
      }
      const opcode = bytes[pointer];
      if (opcode === 0x3d) {
        const width = operandSize16 ? 2 : 4;
        if (pointer + 1 + width > bytes.length) continue;
        const immediate = width === 2
          ? bytes.readUInt16LE(pointer + 1)
          : bytes.readUInt32LE(pointer + 1);
        if (immediate === 0x85) {
          matches.push({
            address: hex(baseAddress + index),
            encodingHex: bytes.subarray(index, pointer + 1 + width).toString('hex'),
          });
        }
      } else if (opcode === 0x81) {
        if (pointer + 1 >= bytes.length) continue;
        const modrm = bytes[pointer + 1];
        if (((modrm >> 3) & 7) !== 7) continue;
        let immediateOffset = pointer + 2;
        const mod = modrm >> 6;
        const rm = modrm & 7;
        let sibBaseIsFive = false;
        if (mod !== 3 && rm === 4) {
          if (pointer + 2 >= bytes.length) continue;
          sibBaseIsFive = (bytes[pointer + 2] & 7) === 5;
          immediateOffset += 1;
        }
        if (mod === 1) immediateOffset += 1;
        else if (mod === 2) immediateOffset += 4;
        else if (mod === 0 && (rm === 5 || sibBaseIsFive)) immediateOffset += 4;
        const width = operandSize16 ? 2 : 4;
        if (immediateOffset + width > bytes.length) continue;
        const immediate = width === 2
          ? bytes.readUInt16LE(immediateOffset)
          : bytes.readUInt32LE(immediateOffset);
        if (immediate === 0x85) {
          matches.push({
            address: hex(baseAddress + index),
            encodingHex: bytes.subarray(index, immediateOffset + width).toString('hex'),
          });
        }
      }
    }
  }
  return matches;
}

const cmp85ScanRange = { start: 0x56eeb0, end: 0x5713c2 };
const cmp85Matches = findCmp85Imm16Or32(
  pe.bytesAt(cmp85ScanRange.start, cmp85ScanRange.end - cmp85ScanRange.start + 1),
  cmp85ScanRange.start,
);
check('scan.cmp85.count', cmp85Matches.length === 0, JSON.stringify(cmp85Matches));

const memoryConstants = [];
const addU32MemoryAnchor = (id, address, expectedValue, role) => {
  const bytes = pe.bytesAt(address, 4);
  const value = bytes.readUInt32LE(0);
  check(`memory.${id}.value`, value === expectedValue, `${hex(value)} == ${hex(expectedValue)}`);
  memoryConstants.push({
    id,
    address: hex(address),
    width: 4,
    type: 'u32le',
    value,
    hex: bytes.toString('hex'),
    role,
  });
};
const addFloatMemoryAnchor = (id, address, expectedValue, role) => {
  const bytes = pe.bytesAt(address, 4);
  const value = bytes.readFloatLE(0);
  check(`memory.${id}.value`, Object.is(value, Math.fround(expectedValue)), String(value));
  memoryConstants.push({
    id,
    address: hex(address),
    width: 4,
    type: 'f32le',
    value,
    hex: bytes.toString('hex'),
    role,
  });
};
const addStringMemoryAnchor = (id, address, expectedValue, role) => {
  const value = pe.cstringAt(address);
  check(`memory.${id}.value`, value === expectedValue, JSON.stringify(value));
  memoryConstants.push({
    id,
    address: hex(address),
    type: 'cstring',
    value,
    role,
  });
};
addU32MemoryAnchor('recenter_cycle_seed', 0x00806ab4, 1, '重居中代次从 1 开始并做 1↔2 循环');
addFloatMemoryAnchor('recenter_half_window', 0x00806ab8, 20000, '重居中活动集合查询半窗 ±20000');
addFloatMemoryAnchor('recenter_distance_squared', 0x0067b224, 4_000_000, '平方距离重居中阈值 4e6');
addFloatMemoryAnchor('query_half_extent', 0x0066e8f0, 500, '碰撞候选查询半窗 ±500');
addStringMemoryAnchor('tob_path', 0x00806ae0, 'Data/zone/tob/z%03d.tob', 'TOB 文件路径格式串');
addStringMemoryAnchor('tob_resource_path', 0x00806af8, '/zone/info/z%03d.tob', 'TOB 资源路径格式串');
addStringMemoryAnchor('nocollision_string', 0x00806a90, 'nocollision', 'strstr 匹配的 nocollision 字串');
addStringMemoryAnchor('flag_app_culled_string', 0x0080aa78, 'm_bAppCulled', '序列化字段名 bit0');
addStringMemoryAnchor('flag_propagate_string', 0x0080a9c8, 'm_ePropagate', '序列化字段名 bits1..3');
addStringMemoryAnchor('propagate_none_string', 0x0080a9bc, '%s = NONE', 'propagate=0 序列化格式');
addStringMemoryAnchor('propagate_triangles_string', 0x0080a9a8, '%s = USE_TRIANGLES', 'propagate=1 序列化格式');
addStringMemoryAnchor('propagate_obbs_string', 0x0080a998, '%s = USE_OBBS', 'propagate=2 序列化格式');
addStringMemoryAnchor('propagate_continue_string', 0x0080a988, '%s = CONTINUE', 'propagate=3 序列化格式');

check('nif.constants.appCulledMask', NIF_AV_OBJECT_APP_CULLED_MASK === 0x0001);
check('nif.constants.propagateMask', NIF_AV_OBJECT_PROPAGATE_MASK === 0x000e);
check('nif.constants.propagateValues', [
  NIF_PROPAGATE_NONE,
  NIF_PROPAGATE_USE_TRIANGLES,
  NIF_PROPAGATE_USE_OBBS,
  NIF_PROPAGATE_CONTINUE,
  NIF_PROPAGATE_SKIP_COLLISION,
].join(',') === '0,1,2,3,4');

const expectedSelectedNifs = new Set([
  '/ge_bridge05.NIF',
  '/ge_tru_ston02.NIF',
  '/el_bridge05.NIF',
  '/es_imp.NIF',
  '/el_bridge01.NIF',
  '/el_1buil_l.NIF',
]);
const buildingGrs = readGrsFile(buildingGrsPath);
const keyStream = createKeyStream();
const nifEntries = buildingGrs.index.entries.filter((entry) => /\.nif$/i.test(entry.name));
const nonNifEntries = buildingGrs.index.entries
  .filter((entry) => !/\.nif$/i.test(entry.name))
  .map((entry) => entry.name)
  .sort();
check('building.entries.total', buildingGrs.index.entries.length === 126, String(buildingGrs.index.entries.length));
check('building.entries.nif', nifEntries.length === 125, String(nifEntries.length));
check('building.entries.nonNif', sameJson(nonNifEntries, ['/building.txt']), JSON.stringify(nonNifEntries));

const census = {
  parsedNifCount: 0,
  parseFailureCount: 0,
  parseFailures: [],
  sceneLodCount: 0,
  shapeCount: 0,
  shapeDataTypeCounts: {},
  flagCounts: {},
  shapePropagateCounts: {},
  immediateDummyParentShapeCount: 0,
  anyDummyAncestorShapeCount: 0,
  nifCountWithDummyFamily: 0,
  directShapeMarkerCount: 0,
  ancestorMarkerShapeCount: 0,
  bothMarkerCount: 0,
  unionMarkedShapeCount: 0,
  flaggedBlockCount: 0,
  rawPropagate4NodeCount: 0,
  markerEquivalenceMismatchCount: 0,
};
const crossTabMap = new Map();
const manifest = [];
const manifestByName = new Map();
const selectedStats = new Map();
const selectedEntries = new Map();

const increment = (record, key, amount = 1) => {
  record[key] = (record[key] ?? 0) + amount;
};
const nodePathText = (nodePath) => nodePath.join(' > ');

for (const entry of nifEntries) {
  let decoded;
  try {
    decoded = decodeGrsResource(buildingGrs.buffer, buildingGrs.index, entry, keyStream);
  } catch (error) {
    census.parseFailureCount += 1;
    census.parseFailures.push({ name: entry.name, stage: 'decode', message: String(error.message) });
    continue;
  }
  const manifestEntry = {
    name: entry.name,
    size: decoded.length,
    sha256: sha256(decoded),
  };
  manifest.push(manifestEntry);
  manifestByName.set(entry.name, manifestEntry);
  if (!expectedSelectedNifs.has(entry.name)) {
    continue;
  }
  selectedEntries.set(entry.name, manifestEntry);
  selectedStats.set(entry.name, {
    name: entry.name,
    size: decoded.length,
    sha256: manifestEntry.sha256,
    shapeCount: 0,
    flagCounts: {},
    dataTypeCounts: {},
    immediateDummyParentShapeCount: 0,
    immediateParentNames: new Set(),
    markedShapes: [],
    flag85CollisionBranchPaths: [],
  });
}
manifest.sort((left, right) => left.name.localeCompare(right.name));
const manifestSha256 = sha256(Buffer.from(JSON.stringify(manifest), 'utf8'));

for (const entry of nifEntries) {
  let decoded;
  try {
    decoded = decodeGrsResource(buildingGrs.buffer, buildingGrs.index, entry, keyStream);
  } catch {
    continue;
  }
  let parsed;
  try {
    parsed = parseNif(decoded, {
      extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
    });
    census.parsedNifCount += 1;
  } catch (error) {
    census.parseFailureCount += 1;
    census.parseFailures.push({ name: entry.name, stage: 'parse', message: String(error.message) });
    continue;
  }
  for (const block of parsed.blocks) {
    if (!Number.isInteger(block.flags)) continue;
    census.flaggedBlockCount += 1;
    if (((block.flags >> 1) & 7) === NIF_PROPAGATE_SKIP_COLLISION) {
      census.rawPropagate4NodeCount += 1;
    }
  }
  const lods = collectSceneLods(parsed);
  census.sceneLodCount += lods.length;
  let nifHasDummyFamily = false;
  const selected = selectedStats.get(entry.name);
  for (const lod of lods) {
    for (const shape of lod.shapes) {
      census.shapeCount += 1;
      const flags = Number(shape.flags ?? 0) & 0xffff;
      const flagsHex = hex(flags, 2);
      increment(census.flagCounts, flagsHex);
      const propagate = (flags >> 1) & 7;
      increment(census.shapePropagateCounts, String(propagate));
      const dataBlock = parsed.blocks[parsed.blocks[shape.blockIndex]?.dataRef];
      const dataType = dataBlock?.type ?? 'unknown';
      increment(census.shapeDataTypeCounts, dataType);
      const collision = describeEnvironmentShapeCollision(shape);
      const immediateParentName = shape.ancestorNames.at(-1) ?? '';
      const immediateDummy = immediateParentName.toLowerCase().startsWith('dummy_');
      const anyDummyAncestor = shape.ancestorNames.some((name) => (
        String(name).toLowerCase().startsWith('dummy_')
      ));
      if (immediateDummy) census.immediateDummyParentShapeCount += 1;
      if (anyDummyAncestor) {
        census.anyDummyAncestorShapeCount += 1;
        nifHasDummyFamily = true;
      }
      const directMarker = (shape.extraDataStrings ?? []).some((value) => (
        typeof value === 'string' && value.includes('nocollision')
      ));
      const markerAncestors = (shape.ancestorNodes ?? []).filter((node) => (
        (node.extraDataStrings ?? []).some((value) => (
          typeof value === 'string' && value.includes('nocollision')
        ))
      ));
      const ancestorMarker = markerAncestors.length > 0;
      if (directMarker) census.directShapeMarkerCount += 1;
      if (ancestorMarker) census.ancestorMarkerShapeCount += 1;
      if (directMarker && ancestorMarker) census.bothMarkerCount += 1;
      const marked = directMarker || ancestorMarker;
      if (marked) census.unionMarkedShapeCount += 1;
      if (marked !== collision.nocollisionMarker || propagate !== collision.m_ePropagate) {
        census.markerEquivalenceMismatchCount += 1;
      }
      const crossKey = `${flagsHex}|${immediateDummy ? 'dummy' : 'other'}|${marked ? 'nocollision' : 'no'}`;
      crossTabMap.set(crossKey, (crossTabMap.get(crossKey) ?? 0) + 1);
      if (selected) {
        selected.shapeCount += 1;
        increment(selected.flagCounts, flagsHex);
        increment(selected.dataTypeCounts, dataType);
        if (immediateDummy) selected.immediateDummyParentShapeCount += 1;
        selected.immediateParentNames.add(immediateParentName);
        if (marked) {
          selected.markedShapes.push({
            nodePath: nodePathText(shape.nodePath),
            immediateParent: immediateParentName,
            flags: flagsHex,
            directShapeMarker: directMarker,
            ancestorMarker,
            markerAncestors: markerAncestors.map((node) => node.name),
            effectivePropagate: collision.effectivePropagate,
            propagate4Skip: collision.propagate4Skip,
          });
        }
        if (
          flags === 0x85
          && shape.ancestorNames.includes('collsion')
          && shape.ancestorNames.includes('Box01')
        ) {
          selected.flag85CollisionBranchPaths.push(nodePathText(shape.nodePath));
        }
      }
    }
  }
  if (nifHasDummyFamily) census.nifCountWithDummyFamily += 1;
}

census.shapeDataTypeCounts = sortObject(census.shapeDataTypeCounts);
census.flagCounts = sortObject(census.flagCounts, (left, right) => (
  Number.parseInt(left, 16) - Number.parseInt(right, 16)
));
census.shapePropagateCounts = sortNumericObject(census.shapePropagateCounts);
const crossTab = [...crossTabMap.entries()]
  .map(([key, count]) => {
    const [flags, parent, nocollision] = key.split('|');
    return {
      flags,
      immediateDummyParent: parent === 'dummy',
      nocollisionMarked: nocollision === 'nocollision',
      count,
    };
  })
  .sort((left, right) => (
    Number.parseInt(left.flags, 16) - Number.parseInt(right.flags, 16)
    || Number(left.immediateDummyParent) - Number(right.immediateDummyParent)
    || Number(left.nocollisionMarked) - Number(right.nocollisionMarked)
  ));

check('census.nif.parse', census.parsedNifCount === 125 && census.parseFailureCount === 0, JSON.stringify(census.parseFailures));
check('census.lod.count', census.sceneLodCount === 125, String(census.sceneLodCount));
check('census.shape.count', census.shapeCount === 21_496, String(census.shapeCount));
check(
  'census.shape.types',
  sameJson(census.shapeDataTypeCounts, {
    NiRotatingParticlesData: 17,
    NiTriShapeData: 21_468,
    NiTriStripsData: 11,
  }),
  JSON.stringify(census.shapeDataTypeCounts),
);
check(
  'census.shape.flags',
  sameJson(census.flagCounts, {
    '0x84': 2_517,
    '0x85': 18_777,
    '0x94': 15,
    '0xb4': 163,
    '0xb5': 20,
    '0xd4': 4,
  }),
  JSON.stringify(census.flagCounts),
);
check(
  'census.shape.propagate',
  sameJson(census.shapePropagateCounts, { 2: 21_496 }),
  JSON.stringify(census.shapePropagateCounts),
);
check('census.dummy.immediate', census.immediateDummyParentShapeCount === 18_767, String(census.immediateDummyParentShapeCount));
check('census.dummy.ancestor', census.anyDummyAncestorShapeCount === 18_783, String(census.anyDummyAncestorShapeCount));
check('census.dummy.nifCount', census.nifCountWithDummyFamily === 108, String(census.nifCountWithDummyFamily));
check('census.nocollision.direct', census.directShapeMarkerCount === 41, String(census.directShapeMarkerCount));
check('census.nocollision.ancestor', census.ancestorMarkerShapeCount === 1_760, String(census.ancestorMarkerShapeCount));
check('census.nocollision.both', census.bothMarkerCount === 4, String(census.bothMarkerCount));
check('census.nocollision.union', census.unionMarkedShapeCount === 1_797, String(census.unionMarkedShapeCount));
check('census.nocollision.rawPropagate4Nodes', census.rawPropagate4NodeCount === 0, String(census.rawPropagate4NodeCount));
check('census.nocollision.markerEquivalence', census.markerEquivalenceMismatchCount === 0, String(census.markerEquivalenceMismatchCount));
check('census.flaggedBlockCount', census.flaggedBlockCount === 45_123, String(census.flaggedBlockCount));
check(
  'census.crossTab.sum',
  crossTab.reduce((sum, entry) => sum + entry.count, 0) === 21_496,
  String(crossTab.reduce((sum, entry) => sum + entry.count, 0)),
);
check(
  'census.crossTab.values',
  sameJson(crossTab, [
    { flags: '0x84', immediateDummyParent: false, nocollisionMarked: false, count: 916 },
    { flags: '0x84', immediateDummyParent: false, nocollisionMarked: true, count: 1_592 },
    { flags: '0x84', immediateDummyParent: true, nocollisionMarked: true, count: 9 },
    { flags: '0x85', immediateDummyParent: false, nocollisionMarked: false, count: 37 },
    { flags: '0x85', immediateDummyParent: false, nocollisionMarked: true, count: 2 },
    { flags: '0x85', immediateDummyParent: true, nocollisionMarked: false, count: 18_726 },
    { flags: '0x85', immediateDummyParent: true, nocollisionMarked: true, count: 12 },
    { flags: '0x94', immediateDummyParent: false, nocollisionMarked: true, count: 15 },
    { flags: '0xb4', immediateDummyParent: false, nocollisionMarked: true, count: 163 },
    { flags: '0xb5', immediateDummyParent: true, nocollisionMarked: false, count: 20 },
    { flags: '0xd4', immediateDummyParent: false, nocollisionMarked: true, count: 4 },
  ]),
  JSON.stringify(crossTab),
);
check('census.manifest.count', manifest.length === 125, String(manifest.length));
check(
  'census.manifest.sha256',
  manifestSha256 === 'cdffce4ddc4b1382bcbe81e8abf0f07614b059fd5ec9db7df3b38dbcf2c44485',
  manifestSha256,
);

const representativeNifs = [...expectedSelectedNifs].sort().map((name) => {
  const stats = selectedStats.get(name);
  const markedShapes = [...stats.markedShapes].sort((left, right) => (
    left.nodePath.localeCompare(right.nodePath)
  ));
  return {
    name,
    size: stats.size,
    sha256: stats.sha256,
    shapeCount: stats.shapeCount,
    flagCounts: sortObject(stats.flagCounts, (left, right) => (
      Number.parseInt(left, 16) - Number.parseInt(right, 16)
    )),
    dataTypeCounts: sortObject(stats.dataTypeCounts),
    immediateDummyParentShapeCount: stats.immediateDummyParentShapeCount,
    immediateParentNames: [...stats.immediateParentNames].sort(),
    markedShapes,
    flag85UnderAncestorNocollision: markedShapes.filter((shape) => (
      shape.flags === '0x85' && shape.ancestorMarker
    )),
    flag85CollisionBranchPaths: [...stats.flag85CollisionBranchPaths].sort(),
  };
});
const representativeByName = new Map(representativeNifs.map((entry) => [entry.name, entry]));

for (const [name, expected] of Object.entries({
  '/ge_bridge05.NIF': {
    size: 109_187,
    sha256: '9b97caaf8f7ccd6e450dfa6c1786e0ca6eaa7bb4ddd929fe2dc86d6796299727',
    shapeCount: 96,
    flags: { '0x84': 6, '0x85': 90 },
    dummyParents: 90,
    markedCount: 5,
  },
  '/ge_tru_ston02.NIF': {
    size: 7_169,
    sha256: '8890d24eae690517332f734789d4e05db594609c727fe39f5dccc5e516afb3dd',
    shapeCount: 7,
    flags: { '0x84': 1, '0x85': 6 },
    dummyParents: 6,
    markedCount: 1,
  },
  '/el_bridge05.NIF': {
    size: 169_352,
    sha256: '19e38b1cc2f62e2aa56935e557e3df1c6eeea4976dbf72adb15b6a682304b84f',
    shapeCount: 117,
    flags: { '0x84': 9, '0x85': 108 },
    dummyParents: 108,
    markedCount: 9,
  },
})) {
  const actual = representativeByName.get(name);
  check(`asset.${name}.size`, actual.size === expected.size, `${actual.size} == ${expected.size}`);
  check(`asset.${name}.sha256`, actual.sha256 === expected.sha256, actual.sha256);
  check(`asset.${name}.shapes`, actual.shapeCount === expected.shapeCount, String(actual.shapeCount));
  check(`asset.${name}.flags`, sameJson(actual.flagCounts, expected.flags), JSON.stringify(actual.flagCounts));
  check(`asset.${name}.dummyParents`, actual.immediateDummyParentShapeCount === expected.dummyParents, String(actual.immediateDummyParentShapeCount));
  check(`asset.${name}.marked`, actual.markedShapes.length === expected.markedCount, String(actual.markedShapes.length));
}
const geBridge = representativeByName.get('/ge_bridge05.NIF');
check(
  'asset.ge_bridge05.markedParents',
  sameJson(geBridge.markedShapes.map((shape) => shape.immediateParent), [
    'ob_01',
    'ob_02',
    'ob_03',
    'ob_04',
    'ob_05',
  ]),
  geBridge.markedShapes.map((shape) => shape.immediateParent).join(','),
);
check('asset.ge_bridge05.ob06Unmarked', geBridge.immediateParentNames.includes('ob_06') && !geBridge.markedShapes.some((shape) => shape.immediateParent === 'ob_06'));
const geStone = representativeByName.get('/ge_tru_ston02.NIF');
check('asset.ge_tru_ston02.Box17', sameJson(geStone.markedShapes.map((shape) => shape.immediateParent), ['Box17']));
const elBridge = representativeByName.get('/el_bridge05.NIF');
check(
  'asset.el_bridge05.markedPaths',
  sameJson(
    elBridge.markedShapes.map((shape) => `Scene Root > nocollision > ${shape.immediateParent}`),
    ['ob_01', 'ob_02', 'ob_03', 'ob_04', 'ob_05', 'ob_06', 'ob_07', 'ob_08', 'ob_09']
      .map((name) => `Scene Root > nocollision > ${name}`),
  ),
  elBridge.markedShapes.map((shape) => shape.nodePath).join('|'),
);
const esImp = representativeByName.get('/es_imp.NIF');
check('asset.es_imp.size', esImp.size === 166_140, String(esImp.size));
check(
  'asset.es_imp.sha256',
  esImp.sha256 === '991c92b96203873376e2d2cec91786aefde71443da0382509c8f0708923fa98a',
  esImp.sha256,
);
check(
  'asset.es_imp.flags',
  sameJson(esImp.flagCounts, { '0x84': 1, '0x85': 7, '0x94': 8 }),
  JSON.stringify(esImp.flagCounts),
);
check(
  'asset.es_imp.flag85_nocollision_counterexample',
  sameJson(
    esImp.flag85UnderAncestorNocollision.map((shape) => shape.nodePath),
    [
      'Scene Root > m > ob_04 > Editable Mesh',
      'Scene Root > m > ob_05 > Editable Mesh',
    ],
  ),
  esImp.flag85UnderAncestorNocollision.map((shape) => shape.nodePath).join('|'),
);
check(
  'asset.es_imp.flag85_effectivePropagate4',
  esImp.flag85UnderAncestorNocollision.every((shape) => (
    shape.effectivePropagate === 4 && shape.propagate4Skip === true
  )),
);
const elBridge01 = representativeByName.get('/el_bridge01.NIF');
check('asset.el_bridge01.size', elBridge01.size === 229_922, String(elBridge01.size));
check(
  'asset.el_bridge01.sha256',
  elBridge01.sha256 === 'c5252529466403b12f389a6ad929c8c1ff812dd8b80a15b4e7ceb9485775220b',
  elBridge01.sha256,
);
check(
  'asset.el_bridge01.flag84_nocollision',
  sameJson(elBridge01.markedShapes.map((shape) => shape.immediateParent), [
    'dummy_01',
    'dummy_02',
    'dummy_03',
    'dummy_04',
    'dummy_05',
    'dummy_06',
    'dummy_07',
    'dummy_08',
    'dummy_09',
  ]) && elBridge01.markedShapes.every((shape) => shape.flags === '0x84'),
  elBridge01.markedShapes.map((shape) => `${shape.immediateParent}:${shape.flags}`).join(','),
);
const elBuilding = representativeByName.get('/el_1buil_l.NIF');
check('asset.el_1buil_l.size', elBuilding.size === 128_552, String(elBuilding.size));
check(
  'asset.el_1buil_l.sha256',
  elBuilding.sha256 === '2abc20edd0e0044b2d0feabd136fd0be1fc31e8e392530f26fb1cf8df5d8550b',
  elBuilding.sha256,
);
check(
  'asset.el_1buil_l.flag85_collision_branch',
  sameJson(elBuilding.flag85CollisionBranchPaths, [
    'Scene Root > collsion > Box01 > Editable Poly',
  ]),
  elBuilding.flag85CollisionBranchPaths.join('|'),
);

const halfOpenBounds = {
  minX: -10,
  minZ: -20,
  maxX: 10,
  maxZ: 20,
};
const isInsideHalfOpen = (bounds, x, z) => (
  bounds.minX <= x && x < bounds.maxX && bounds.minZ <= z && z < bounds.maxZ
);
const insertionCases = [
  { id: 'minCorner', x: -10, z: -20, expectedInside: true },
  { id: 'insideNearMax', x: 9.5, z: 19.5, expectedInside: true },
  { id: 'maxXExclusive', x: 10, z: 0, expectedInside: false },
  { id: 'maxZExclusive', x: 0, z: 20, expectedInside: false },
  { id: 'belowMinX', x: -10.5, z: 0, expectedInside: false },
  { id: 'belowMinZ', x: 0, z: -20.5, expectedInside: false },
].map((entry) => ({
  ...entry,
  inside: isInsideHalfOpen(halfOpenBounds, entry.x, entry.z),
}));
const insertionCoordinateCases = [
  {
    id: 'type7UsesOffsets1c20',
    type: 7,
    offsets: { x1c: 3, z20: 4, x24: 300, z28: 400 },
    expected: [3, 4],
  },
  {
    id: 'type10UsesOffsets2428',
    type: 10,
    offsets: { x1c: 3, z20: 4, x24: 5, z28: 6 },
    expected: [5, 6],
  },
].map((entry) => ({
  ...entry,
  coordinate: entry.type === 10
    ? [entry.offsets.x24, entry.offsets.z28]
    : [entry.offsets.x1c, entry.offsets.z20],
}));
const insertionHalfOpenFixture = {
  sourceSemantics: 'FUN_00570710 uses minX <= x < maxX and minZ <= z < maxZ',
  bounds: halfOpenBounds,
  cases: insertionCases,
  coordinateCases: insertionCoordinateCases,
};
check(
  'fixture.insertion.halfOpen',
  insertionCases.every((entry) => entry.inside === entry.expectedInside)
    && insertionCoordinateCases.every((entry) => sameJson(entry.coordinate, entry.expected)),
  JSON.stringify(insertionHalfOpenFixture),
);

const shouldSplitNode = ({ count, depth }) => count >= 9 && depth <= 9;
const splitCases = [
  { count: 8, depth: 0, expected: false },
  { count: 9, depth: 0, expected: true },
  { count: 9, depth: 9, expected: true },
  { count: 9, depth: 10, expected: false },
  { count: 10, depth: 10, expected: false },
].map((entry) => ({
  ...entry,
  split: shouldSplitNode(entry),
}));
const splitTreeFixture = {
  sourceSemantics: 'FUN_005707b0 splits when count>=9 and depth<=9; depth argument increments by one per level',
  zeroBasedRootDepth: 0,
  maxSplittingDepth: 9,
  minimumRecordCount: 9,
  childOffsets: ['0x1c', '0x20', '0x24', '0x28'],
  cases: splitCases,
  nineRecordsAtDepthZero: {
    rootChildrenCreated: shouldSplitNode({ count: 9, depth: 0 }) ? 4 : 0,
    childRecursionDepth: 1,
  },
  nineRecordsAtDepthNine: {
    childrenCreated: shouldSplitNode({ count: 9, depth: 9 }) ? 4 : 0,
    grandchildRecursionDepth: 10,
    grandchildrenCanSplit: shouldSplitNode({ count: 9, depth: 10 }),
  },
};
check(
  'fixture.split.thresholdAndDepth',
  splitCases.every((entry) => entry.split === entry.expected)
    && splitTreeFixture.nineRecordsAtDepthZero.rootChildrenCreated === 4
    && splitTreeFixture.nineRecordsAtDepthNine.childrenCreated === 4
    && splitTreeFixture.nineRecordsAtDepthNine.grandchildrenCanSplit === false,
  JSON.stringify(splitTreeFixture),
);

const rectsOverlapInclusive = (left, right) => (
  left.minX <= right.maxX
  && right.minX <= left.maxX
  && left.minZ <= right.maxZ
  && right.minZ <= left.maxZ
);
const queryRect = {
  minX: -500,
  minZ: -500,
  maxX: 500,
  maxZ: 500,
};
const queryBoundaryCases = [
  { id: 'leftTouch', rect: { minX: -1000, minZ: -10, maxX: -500, maxZ: 10 }, expected: true },
  { id: 'rightTouch', rect: { minX: 500, minZ: -10, maxX: 1000, maxZ: 10 }, expected: true },
  { id: 'leftOutside', rect: { minX: -1000, minZ: -10, maxX: -500.5, maxZ: 10 }, expected: false },
  { id: 'rightOutside', rect: { minX: 500.5, minZ: -10, maxX: 1000, maxZ: 10 }, expected: false },
  { id: 'frontTouch', rect: { minX: -10, minZ: -1000, maxX: 10, maxZ: -500 }, expected: true },
  { id: 'backTouch', rect: { minX: -10, minZ: 500, maxX: 10, maxZ: 1000 }, expected: true },
  { id: 'frontOutside', rect: { minX: -10, minZ: -1000, maxX: 10, maxZ: -500.5 }, expected: false },
  { id: 'backOutside', rect: { minX: -10, minZ: 500.5, maxX: 10, maxZ: 1000 }, expected: false },
  { id: 'cornerTouch', rect: { minX: 500, minZ: 500, maxX: 600, maxZ: 600 }, expected: true },
  { id: 'inside', rect: { minX: -10, minZ: -10, maxX: 10, maxZ: 10 }, expected: true },
].map((entry) => ({
  ...entry,
  overlaps: rectsOverlapInclusive(entry.rect, queryRect),
}));
const queryWindowFixture = {
  sourceSemantics: 'FUN_00571200 builds ±500 query; FUN_005712e0 uses inclusive rect intersection',
  halfExtent: pe.floatAt(0x0066e8f0),
  queryRect,
  cases: queryBoundaryCases,
};
check(
  'fixture.query.inclusiveBoundary',
  queryWindowFixture.halfExtent === 500
    && queryBoundaryCases.every((entry) => entry.overlaps === entry.expected),
  JSON.stringify(queryWindowFixture),
);

const runTraversalModel = (root, query, output) => {
  const visit = (node) => {
    if (!node || !rectsOverlapInclusive(node.bounds, query)) return;
    for (const child of node.children ?? []) visit(child);
    if (!node.leaf) return;
    for (const record of node.leafRecords ?? []) {
      if (record.rootPointer !== null && record.rootPointer !== 0) {
        output.push(record.rootPointer);
      }
    }
    for (const entry of node.overflow ?? []) {
      const rootPointer = entry.record?.rootPointer ?? null;
      if (rootPointer === null || rootPointer === 0) continue;
      if (!output.includes(rootPointer)) output.push(rootPointer);
    }
  };
  visit(root);
  return output;
};
const traversalTree = {
  bounds: queryRect,
  leaf: false,
  children: [
    {
      bounds: { minX: -1000, minZ: -1000, maxX: -500, maxZ: -500 },
      leaf: true,
      leafRecords: [
        { rootPointer: 0x1001 },
        { rootPointer: 0 },
      ],
      overflow: [
        { record: { rootPointer: 0x1001 } },
        { record: { rootPointer: 0x1002 } },
        { record: { rootPointer: 0 } },
      ],
    },
    {
      bounds: { minX: 501, minZ: 501, maxX: 600, maxZ: 600 },
      leaf: true,
      leafRecords: [{ rootPointer: 0x9999 }],
      overflow: [],
    },
    null,
    {
      bounds: { minX: 500, minZ: 500, maxX: 1000, maxZ: 1000 },
      leaf: true,
      leafRecords: [
        { rootPointer: 0x1004 },
        { rootPointer: 0x1002 },
      ],
      overflow: [],
    },
  ],
};
const traversalResult = runTraversalModel(traversalTree, queryRect, []);
const clearCases = [
  { id: 'containerPresent', globalPresent: true, initial: [0x7777], expectedAfterClear: [] },
  { id: 'containerNullClearSkipped', globalPresent: false, initial: [0x7777], expectedAfterClear: [0x7777] },
].map((entry) => ({
  ...entry,
  afterClear: entry.globalPresent ? [] : [...entry.initial],
}));
const resultContainerFixture = {
  sourceSemantics: 'FUN_00571200 clears de7c when non-null; FUN_005712e0 appends leaf roots without dedup and appends overflow roots only when absent from the current result; FUN_00571280 is read-only',
  clearCases,
  traversal: {
    tree: traversalTree,
    result: traversalResult,
    expected: [0x1001, 0x1002, 0x1004, 0x1002],
    nullRootPointerSkipped: true,
    overflowDuplicateRootPointerDeduplicated: true,
    leafDuplicateRootPointerPreserved: true,
  },
  directGlobalAssignments: resultGlobalScan.filter((entry) => entry.access === 'write'),
};
check(
  'fixture.resultContainer.clearPopulate',
  clearCases.every((entry) => sameJson(entry.afterClear, entry.expectedAfterClear))
    && sameJson(traversalResult, [0x1001, 0x1002, 0x1004, 0x1002]),
  JSON.stringify(resultContainerFixture),
);

const niNodeRtti = 0x008c0458;
const selectByResultIndex = (resultObjects, index) => {
  if (index >= resultObjects.length) return null;
  const object = resultObjects[index];
  if (!object) return null;
  return object.rttiChain.includes(niNodeRtti)
    ? { objectAddress: object.objectAddress }
    : null;
};
const resultObjects = [
  { objectAddress: 0x2001, rttiChain: [0x008c0478, 0x008c0458] },
  null,
  { objectAddress: 0x2002, rttiChain: [0x008c0e98] },
  { objectAddress: 0x2003, rttiChain: [0x008c0e98, 0x008c0458] },
];
const rttiIndexCases = [
  { index: 0, expected: { objectAddress: 0x2001 } },
  { index: 1, expected: null },
  { index: 2, expected: null },
  { index: 3, expected: { objectAddress: 0x2003 } },
  { index: 4, expected: null },
].map((entry) => ({
  ...entry,
  actual: selectByResultIndex(resultObjects, entry.index),
}));
const resultSnapshot = JSON.stringify(resultObjects);
const readOnlyResult = selectByResultIndex(resultObjects, 0);
const rootRttiFixture = {
  sourceSemantics: 'FUN_005712e0 requires record+0x10 root pointer non-zero; FUN_00571280 performs signed index<count filtering without an explicit lower-bound check, then walks the RTTI chain for 0x008c0458; callers supply non-negative 0-based indices',
  rttiTarget: hex(niNodeRtti),
  rootPointerCases: [
    { rootPointer: 0, appended: false },
    { rootPointer: 0x2001, appended: true },
  ],
  indexCases: rttiIndexCases,
  readerOutputOnly: sameJson(JSON.parse(resultSnapshot), resultObjects) && Boolean(readOnlyResult),
};
check(
  'fixture.rootPointerAndRtti',
  rttiIndexCases.every((entry) => sameJson(entry.actual, entry.expected))
    && rootRttiFixture.readerOutputOnly,
  JSON.stringify(rootRttiFixture),
);

const selectNearestCandidate = (candidates, initialBestDistance = 10000) => {
  let bestDistance = initialBestDistance;
  let selectedId = null;
  let selectedHit = 0;
  for (const candidate of candidates) {
    if (candidate.dispatchHit !== 0 && candidate.distance < bestDistance) {
      bestDistance = candidate.distance;
      selectedId = candidate.id;
      selectedHit = candidate.dispatchHit;
    }
  }
  return { selectedId, selectedHit, bestDistance };
};
const nearestMain = selectNearestCandidate([
  { id: 'far', dispatchHit: 2, distance: 12.5 },
  { id: 'miss', dispatchHit: 0, distance: 0.25 },
  { id: 'near', dispatchHit: 7, distance: 3.25 },
  { id: 'tieLater', dispatchHit: 9, distance: 3.25 },
  { id: 'nearest', dispatchHit: 3, distance: 1.75 },
]);
const nearestTie = selectNearestCandidate([
  { id: 'first', dispatchHit: 4, distance: 2 },
  { id: 'second', dispatchHit: 5, distance: 2 },
]);
const nearestAtLimit = selectNearestCandidate([
  { id: 'atLimit', dispatchHit: 6, distance: 10000 },
]);
const nearestBelowLimit = selectNearestCandidate([
  { id: 'belowLimit', dispatchHit: 6, distance: 9999.5 },
]);
const nearestFixture = {
  sourceSemantics: 'FUN_004a4140 initializes best=10000 and replaces only when dispatchHit!=0 and distance<best; ties keep the first candidate',
  initialBestDistance: 10000,
  main: nearestMain,
  tie: nearestTie,
  atLimit: nearestAtLimit,
  belowLimit: nearestBelowLimit,
};
check(
  'fixture.nearestSelection',
  sameJson(nearestMain, { selectedId: 'nearest', selectedHit: 3, bestDistance: 1.75 })
    && sameJson(nearestTie, { selectedId: 'first', selectedHit: 4, bestDistance: 2 })
    && sameJson(nearestAtLimit, { selectedId: null, selectedHit: 0, bestDistance: 10000 })
    && sameJson(nearestBelowLimit, { selectedId: 'belowLimit', selectedHit: 6, bestDistance: 9999.5 }),
  JSON.stringify(nearestFixture),
);

const dispatchPasses = (flags, contextMode) => {
  const mask = flags & 0xe;
  if (mask === 8) return false;
  if (contextMode === 1 && mask === 2) return false;
  return true;
};
const propagationGateCases = [
  { id: '0x85-mode0', flags: 0x85, contextMode: 0, expected: true },
  { id: '0x85-mode1', flags: 0x85, contextMode: 1, expected: true },
  { id: '0x89-propagate4', flags: 0x89, contextMode: 0, expected: false },
  { id: '0x89-propagate4-mode1', flags: 0x89, contextMode: 1, expected: false },
  { id: '0x83-mode0', flags: 0x83, contextMode: 0, expected: true },
  { id: '0x83-mode1', flags: 0x83, contextMode: 1, expected: false },
  { id: '0x87-propagate3-mode1', flags: 0x87, contextMode: 1, expected: true },
  { id: '0xb5-propagate2-mode1', flags: 0xb5, contextMode: 1, expected: true },
  { id: '0x80-propagate0-mode1', flags: 0x80, contextMode: 1, expected: true },
].map((entry) => ({
  ...entry,
  passedDispatchFilter: dispatchPasses(entry.flags, entry.contextMode),
}));
const propagationFilterFixture = {
  sourceSemantics: 'FUN_004a4cd0 skips (flags&0xe)==8, plus (flags&0xe)==2 only when context+0x3c==1; 0x85 masks to 4 and is not gated',
  flagsOffset: '0x14',
  modeOffset: '0x3c',
  cases: propagationGateCases,
};
check(
  'fixture.propagationFilter',
  propagationGateCases.every((entry) => entry.passedDispatchFilter === entry.expected),
  JSON.stringify(propagationFilterFixture),
);

const decodeAvFlags = (flags) => ({
  raw: flags,
  rawHex: hex(flags, 4),
  m_bAppCulled: (flags & 1) !== 0,
  m_ePropagate: (flags >> 1) & 7,
  propagateMasked: flags & 0xe,
  highBits: flags & 0xfff0,
  bit7: (flags & 0x80) !== 0,
  bit7Named: false,
});
const flag85 = decodeAvFlags(0x85);
const flagSemanticsFixture = {
  sourceSemantics: 'NiAVObject+0x14 bit0 is m_bAppCulled; bits1..3 are m_ePropagate; 0x85 = 0x80 | 0x04 | 0x01 has propagate=2',
  bit0Mask: 0x0001,
  propagateMask: 0x000e,
  bit7Mask: 0x0080,
  flag85,
  composition: '0x80 | 0x04 | 0x01',
  isCollisionTypeGate: false,
};
check(
  'fixture.flags.0x85',
  flag85.m_bAppCulled === true
    && flag85.m_ePropagate === NIF_PROPAGATE_USE_OBBS
    && flag85.propagateMasked === 0x4
    && flag85.highBits === 0x80
    && flag85.bit7 === true
    && 0x85 === (0x80 | 0x04 | 0x01),
  JSON.stringify(flagSemanticsFixture),
);

const setPropagateValue = (oldFlags, propagate) => (
  ((propagate * 2) | (oldFlags & 0xfff1)) & 0xffff
);
const setterCases = [
  { id: '0x85-to-propagate4', oldFlags: 0x85, propagate: 4, expected: 0x89 },
  { id: '0x84-to-propagate4', oldFlags: 0x84, propagate: 4, expected: 0x88 },
  { id: '0x01-to-propagate4', oldFlags: 0x01, propagate: 4, expected: 0x09 },
  { id: '0xa5-to-propagate4', oldFlags: 0xa5, propagate: 4, expected: 0xa9 },
  { id: '0x85-to-propagate2', oldFlags: 0x85, propagate: 2, expected: 0x85 },
  { id: '0xffff-to-propagate4', oldFlags: 0xffff, propagate: 4, expected: 0xfff9 },
].map((entry) => ({
  ...entry,
  actual: setPropagateValue(entry.oldFlags, entry.propagate),
}));
const setterFixture = {
  sourceSemantics: 'FUN_005b9a90 computes (ushort)(param*2 | (oldFlags & 0xfff1))',
  preserveMask: '0xfff1',
  clearMask: '0x000e',
  cases: setterCases,
  preservesBit0: setterCases.every((entry) => (
    (entry.actual & 1) === (entry.oldFlags & 1)
  )),
  preservesBit7: setterCases.every((entry) => (
    (entry.actual & 0x80) === (entry.oldFlags & 0x80)
  )),
};
check(
  'fixture.flags.setterMask',
  setterCases.every((entry) => entry.actual === entry.expected)
    && setterFixture.preservesBit0
    && setterFixture.preservesBit7,
  JSON.stringify(setterFixture),
);

const propagateNames = {
  0: 'NONE',
  1: 'USE_TRIANGLES',
  2: 'USE_OBBS',
  3: 'CONTINUE',
};
const serializeAvFlags = (flags) => ({
  appCulled: (flags & 1) !== 0,
  propagate: (flags >> 1) & 7,
  propagateName: propagateNames[(flags >> 1) & 7] ?? null,
});
const serializerCases = [0x85, 0x84, 0x89, 0xb4, 0xb5, 0x94, 0xd4, 0x81, 0x83, 0x87].map((flags) => ({
  flags: hex(flags, 2),
  ...serializeAvFlags(flags),
}));
const serializerFixture = {
  sourceSemantics: 'FUN_005b9750 serializes bit0 as m_bAppCulled and bits1..3 as m_ePropagate names 0..3; propagate values 4..7 have no switch label',
  fieldNames: {
    bit0: pe.cstringAt(0x0080aa78),
    propagate: pe.cstringAt(0x0080a9c8),
  },
  propagateLabels: ['NONE', 'USE_TRIANGLES', 'USE_OBBS', 'CONTINUE'],
  cases: serializerCases,
  bit7HasSerializerName: false,
  bit7NamedBySwitch: false,
};
check(
  'fixture.flags.serializer',
  sameJson(serializeAvFlags(0x85), { appCulled: true, propagate: 2, propagateName: 'USE_OBBS' })
    && sameJson(serializeAvFlags(0x89), { appCulled: true, propagate: 4, propagateName: null })
    && serializerFixture.cases.filter((entry) => entry.flags === '0x85').length === 1
    && serializerFixture.bit7HasSerializerName === false,
  JSON.stringify(serializerFixture),
);

const nocollisionString = pe.cstringAt(0x00806a90);
const nocollisionRtti = 0x008c09d4;
const runNocollisionPrepassModel = (root) => {
  const hits = [];
  const visit = (node) => {
    const hasMarker = (node.extraData ?? []).some((entry) => (
      entry.rtti === nocollisionRtti
      && typeof entry.value === 'string'
      && entry.value.includes(nocollisionString)
    ));
    if (hasMarker) {
      node.flags = setPropagateValue(node.flags, 4);
      hits.push(node.id);
    }
    for (const child of node.children ?? []) visit(child);
  };
  visit(root);
  return hits;
};
const nocollisionTree = {
  id: 'root',
  flags: 0x84,
  extraData: [{ rtti: 0x008c0478, value: 'nocollision' }],
  children: [
    {
      id: 'marker-parent',
      flags: 0x85,
      extraData: [{ rtti: nocollisionRtti, value: 'prefix_nocollision_suffix' }],
      children: [
        {
          id: 'leaf-shape',
          flags: 0x85,
          extraData: [],
          children: [],
        },
      ],
    },
    {
      id: 'string-miss',
      flags: 0x84,
      extraData: [{ rtti: nocollisionRtti, value: 'collision' }],
      children: [],
    },
  ],
};
const nocollisionHits = runNocollisionPrepassModel(nocollisionTree);
const markerParent = nocollisionTree.children[0];
const leafShape = markerParent.children[0];
const nocollisionPrepassFixture = {
  sourceSemantics: 'FUN_00584880 requires NiStringExtraData RTTI 0x008c09d4 and substring nocollision, then FUN_005b9a90(4); recursive children follow',
  rttiTarget: hex(nocollisionRtti),
  stringNeedle: nocollisionString,
  hits: nocollisionHits,
  flagsAfter: {
    root: hex(nocollisionTree.flags, 4),
    markerParent: hex(markerParent.flags, 4),
    leafShape: hex(leafShape.flags, 4),
    stringMiss: hex(nocollisionTree.children[1].flags, 4),
  },
  leafHasMarkedAncestor: true,
  touchesSpatialGlobals: false,
};
const prepassBytes = pe.bytesAt(0x584880, 0x584946 - 0x584880 + 1);
check(
  'fixture.nocollisionPrepass',
  sameJson(nocollisionHits, ['marker-parent'])
    && markerParent.flags === 0x89
    && leafShape.flags === 0x85
    && nocollisionTree.flags === 0x84
    && nocollisionTree.children[1].flags === 0x84
    && !prepassBytes.includes(Buffer.from('b4ff0000', 'hex'))
    && !prepassBytes.includes(Buffer.from('7cde8600', 'hex')),
  JSON.stringify(nocollisionPrepassFixture),
);

const recenterCases = [
  { dx: 0, dz: 0, expected: false },
  { dx: 1999, dz: 0, expected: false },
  { dx: 2000, dz: 0, expected: true },
  { dx: 0, dz: 2000, expected: true },
  { dx: 1414, dz: 1414, expected: false },
  { dx: 1415, dz: 1415, expected: true },
].map((entry) => ({
  ...entry,
  squaredDistance: entry.dx * entry.dx + entry.dz * entry.dz,
  recenter: entry.dx * entry.dx + entry.dz * entry.dz >= 4_000_000,
}));
const recenterFixture = {
  sourceSemantics: 'FUN_0056eeb0 recenters when squared distance >= 4e6, uses ±20000 active window and swaps de74/de78',
  squaredThreshold: pe.floatAt(0x0067b224),
  activeHalfWindow: pe.floatAt(0x00806ab8),
  cycleSequence: [1, 2, 1, 2],
  cases: recenterCases,
};
check(
  'fixture.recenter.threshold',
  recenterFixture.squaredThreshold === 4_000_000
    && recenterFixture.activeHalfWindow === 20_000
    && recenterCases.every((entry) => entry.recenter === entry.expected),
  JSON.stringify(recenterFixture),
);

const zoneFamilyCases = [0, 1, 3, 9].map((family) => ({
  family,
  start: family * 100,
  endExclusive: family * 100 + 100,
  scannedZoneCount: 100,
}));
const zonePoolCases = [0, 7, 100, 414].map((sampledRowCount) => {
  const poolRecordCount = sampledRowCount + 100;
  return {
    sampledRowCount,
    poolRecordCount,
    recordPoolBytes: poolRecordCount * 0x38,
    overflowPoolBytes: poolRecordCount * 10 * 8,
  };
});
const zoneRangeFixture = {
  sourceSemantics: 'FUN_005702a0 scans zone ids family*100..family*100+99, sums 0x20-byte TOB row counts, then allocates (sampledRowCount+100)*0x38 record bytes and (sampledRowCount+100)*10*8 overflow bytes',
  recordStrideBytes: 0x38,
  recordHeadroom: 100,
  overflowMultiplier: 10,
  overflowEntryBytes: 8,
  familyCases: zoneFamilyCases,
  poolCases: zonePoolCases,
};
check(
  'fixture.zoneFamily.range',
  zoneFamilyCases.every((entry) => entry.endExclusive - entry.start === 100)
    && zonePoolCases.every((entry) => (
      entry.poolRecordCount === entry.sampledRowCount + 100
      && entry.recordPoolBytes === entry.poolRecordCount * 0x38
      && entry.overflowPoolBytes === entry.poolRecordCount * 10 * 8
    ))
    && zoneRangeFixture.recordHeadroom === 100,
  JSON.stringify(zoneRangeFixture),
);

const nonRegistrationCallSpecs = [
  [0x568298, 'e8933f0900', 0x5fc230],
  [0x5682f9, 'e8323f0900', 0x5fc230],
  [0x568303, 'e888ffffff', 0x568290],
  [0x56834d, 'e83effffff', 0x568290],
];
const nonRegistrationCalls = nonRegistrationCallSpecs.map(([address, expectedBytes, expectedTarget]) => {
  const bytes = pe.bytesAt(address, 5);
  const actualBytes = bytes.toString('hex');
  const actualTarget = address + 5 + bytes.readInt32LE(1);
  check(`nonRegistration.call.${hex(address)}.bytes`, actualBytes === expectedBytes, actualBytes);
  check(`nonRegistration.call.${hex(address)}.target`, actualTarget === expectedTarget, hex(actualTarget));
  return {
    address: hex(address),
    bytes: actualBytes,
    target: hex(actualTarget),
  };
});
const nonRegistrationFunctionBytes = pe.bytesAt(0x568290, 0x568362 - 0x568290 + 1);
const spatialFunctionTargets = new Set([
  0x56eeb0,
  0x56f0f0,
  0x56f460,
  0x56f530,
  0x56f7d0,
  0x56f8e0,
  0x56f980,
  0x5702a0,
  0x570710,
  0x5707b0,
  0x571200,
  0x571280,
  0x5712e0,
]);
const nonRegistrationFixture = {
  sourceSemantics: 'FUN_00568290 clears bits with 0xfff9 on [eax+8], traverses +0x34 chain and attachments/children; it never touches world+0xffb4, de7c, or record pools',
  directCalls: nonRegistrationCalls,
  directSpatialCalls: nonRegistrationCalls
    .filter((entry) => spatialFunctionTargets.has(Number.parseInt(entry.target, 16))),
  containsWorldOffsetDisplacement: nonRegistrationFunctionBytes.includes(Buffer.from('b4ff0000', 'hex')),
  containsResultContainerDisplacement: nonRegistrationFunctionBytes.includes(Buffer.from('7cde8600', 'hex')),
  mask: '0xfff9',
  classification: 'not_collision_registration',
};
check(
  'fixture.nonRegistration.568290',
  nonRegistrationFixture.directSpatialCalls.length === 0
    && !nonRegistrationFixture.containsWorldOffsetDisplacement
    && !nonRegistrationFixture.containsResultContainerDisplacement
    && nonRegistrationFixture.directCalls.every((entry) => entry.target === '0x005fc230' || entry.target === '0x00568290'),
  JSON.stringify(nonRegistrationFixture),
);

const findings = [
  {
    id: 'E90-F01',
    grade: 'A',
    title: 'world+0xffb4 是 0x20 字节嵌入式 TOB 空间管理器，全部生命周期接线闭合',
    conclusion: 'world+0xffb4 的 +0x00 虚表、+0x04 待插入/记录链、+0x08 树根、+0x0c..+0x18 AABB、+0x1c 家族缓存已由构造/重置/重建/帧更新/析构五处调用闭合；world+0xffbc 即树根并进入 0x00571200 查询。',
  },
  {
    id: 'E90-F02',
    grade: 'A/B',
    title: 'TOB 32 字节行进入 0x38 字节记录池，并在半开 AABB 四叉树内插入/分裂',
    conclusion: '0056f980 读 0x20 字节行并复制到记录 +0x14..+0x33；0056ee20 用中心 ± 半径扩管理器 AABB；005702a0 扫描 100 个 zone，并以 (TOB 行总数+100) 为基数分配 0x38 记录池与 10x8 溢出池；00570710 以 min<=coord<max 插入叶 (+0x34) 或溢出 (+0x30)；005707b0 在 count>=9 且 depth<=9 时四分并递归。',
    residual: 'DAT_0086ddf8 加载器列表与 TOB 记录池的实例同一性未静态闭合。',
  },
  {
    id: 'E90-F03',
    grade: 'A/B',
    title: '查询结果容器 DAT_0086de7c 的清理、遍历、RTTI 过滤与最近命中选择闭合',
    conclusion: '00571200 先清容器再构造 ±500 查询矩形；005712e0 对节点做包含式 AABB 相交、按四子槽顺序递归、只从叶标志 +0x08 的 +0x34 叶链和 +0x30 溢出链读取非零 +0x10 根，叶链直接追加、溢出链仅当根不在当前结果时追加；00571280 做有符号 index<count 与 RTTI 0x008c0458 过滤；004a4140 从 10000 初值以严格小于选最近命中。',
    residual: '实际运行态的候选数量、对象实例与动态黄金轨迹尚未采集。',
  },
  {
    id: 'E90-F04',
    grade: 'A',
    title: '0x85 不是碰撞类型门控；它是 NiAVObject app-cull + propagate=2 的组合值',
    conclusion: '0x85 = 0x80 | 0x04 | 0x01：bit0=m_bAppCulled，bits1..3=m_ePropagate=2(USE_OBBS)，bit7 无命名；005b9a90 计算 (value*2) | (oldFlags & 0xfff1) 并写回 u16；005b9750 只序列化 bit0 与 bits1..3 的 0..3 名称；004a4cd0 仅跳过 flags&0xe==8 以及 mode=1 时的 flags&0xe==2，0x85 的 0xe 掩码为 4，可通过。插入/查询跨度内无 16/32 位 CMP imm 0x85。',
  },
  {
    id: 'E90-F05',
    grade: 'A/B',
    title: 'nocollision 预扫描把匹配节点写为 propagate=4，资产 census 与反例闭合',
    conclusion: '00584880 递归检查 RTTI 0x008c09d4 的 NiStringExtraData，命中子串 nocollision 时对当前节点调用 005b9a90(4)，不写空间管理器；building.grs 125 个 NIF 全量解析，21496 shape 全部 propagate=2，0 个原始 propagate=4；es_imp.NIF 保留两条 0x85 且祖先 nocollision 的形状作为反例。',
    residual: '运行时父节点到子 shape 的传播/命中顺序未做动态互证。',
  },
  {
    id: 'E90-F06',
    grade: 'A',
    title: 'FUN_00568290 不是静态碰撞注册器',
    conclusion: '该函数只通过 0xfff9 掩码清位并遍历 +0x34 链、附件/子节点；直接调用只指向 005fc230 与自身，函数体内不含 world+0xffb4 或 DAT_0086de7c 引用，不是 TOB 树插入节点。',
  },
  {
    id: 'E90-F07',
    grade: 'C/D',
    title: 'TOB 记录到真实 NIF NiNode 实例的装载桥与动态等价性仍开放',
    conclusion: '0056f0f0/0056f530 写模型对象 +0x10，但遍历的是 DAT_0086ddf8/DAT_0086ddec；该列表由谁填充、与 DAT_0086de60 记录池如何一一对应尚未建立，不能把静态资产反例直接宣称为线上逐对象命中结果。',
  },
];

const residuals = [
  {
    id: 'E90-R01',
    grade: 'C',
    subject: 'loader_to_tob_record_linkage',
    description: 'DAT_0086ddf8/DAT_0086ddec 的生产者及其与 DAT_0086de60 0x38 字节 TOB 记录池的实例同一性未从二进制静态闭合；0056f0f0/0056f530 写对象 +0x10 不能直接等同于每条 TOB 记录的 +0x10。',
    closureAction: '追全量生产者/写点或运行态 watch 记录 +0x10 与模型根安装。',
  },
  {
    id: 'E90-R02',
    grade: 'C',
    subject: 'bit7_0x80_semantics',
    description: '0x85 中的 0x80 位由 005b9a90 的 0xfff1 掩码保留，但 005b9750 仅序列化 bit0 与 bits1..3，资产中大量 0x85/0xb4/0xb5 均含 0x80；该位的命名、读取者与是否参与另一条系统未闭合。',
    closureAction: '检索所有位测试/写入点并以运行态位观察确认，禁止臆造名称。',
  },
  {
    id: 'E90-R03',
    grade: 'C',
    subject: 'loader_fallback_paths',
    description: '0056f980 的文件/资源路径分支、#ENV 0x140 头跳过、type7 重映射与 0056f0f0 的时间片/失败回退边界仅按已观察控制流记录，未完成全输入域与异常状态互证。',
    closureAction: '构造 #ENV、缺失文件、空行、type7 映射和失败态夹具并逐分支核对。',
  },
  {
    id: 'E90-R04',
    grade: 'C',
    subject: 'runtime_candidate_instances',
    description: '查询链的静态行为已闭合，但真实 zone 中每次查询的候选数、叶/溢出实例、去重前后顺序及 10000 距离初始值下的真实命中集合尚未采集。',
    closureAction: '对固定机位/坐标做原版客户端运行态 watch 或日志探针；不要以资产数量代替实例数。',
  },
  {
    id: 'E90-R05',
    grade: 'C',
    subject: 'nocollision_propagation_runtime',
    description: '00584880 的节点级 setter(4) 与 NIF 祖先标记语义已证明；运行时父节点 propagate 是否经引擎层级传播到子 shape、以及传播发生在树查询前还是后，仍缺动态时序。',
    closureAction: '记录预扫描前后每个节点 +0x14 与查询命中序列，确认时序。',
  },
  {
    id: 'E90-R06',
    grade: 'D',
    subject: 'dynamic_bridge_wall_step_trajectories',
    description: '桥面、墙角、台阶的真实三维扫掠黄金轨迹以及树过滤/三角网/hit 类型组合尚无原版动态录制，不能由静态夹具等价替代。',
    closureAction: '采集固定种子、固定输入路径与逐帧位置/候选/命中快照，作为正向实现基准。',
  },
  {
    id: 'E90-R07',
    grade: 'D',
    subject: 'web_authority_integration',
    description: '本轮只输出逆向规格和资产证据，未修改 Web 权威移动、预测阻挡或客户端渲染；在 R01/R04/R05/R06 闭合前不得将 scene-collision 升级为权威碰撞。',
    closureAction: '保留 candidate-diagnostic-only；待动态链闭合后再单独立项接入并回归。',
  },
];

const implementationRequirements = [
  {
    id: 'E90-REQ-01',
    owner: 'RR-07-U05',
    requirement: 'TOB 索引实现必须保留 0x20 字节输入行 → 0x38 字节记录、按 100 个 zone 家族扫描、以 (TOB 行总数+100) 为基数的 0x38 记录池与 10x8 溢出池、半开插入边界以及 count>=9/depth<=9 分裂契约。',
  },
  {
    id: 'E90-REQ-02',
    owner: 'RR-07-U05',
    requirement: '生命周期接线必须保持 init→construct、rebuild→build、frame→recenter/load、reset→reset、destruct→destruct 五条入口；重居中阈值 4e6、活动半窗 20000、双缓冲 de74/de78 与代次 1↔2 不得改动。',
  },
  {
    id: 'E90-REQ-03',
    owner: 'RR-05-U07',
    requirement: '查询端必须先清空结果容器，再以 ±500 包含式 AABB 遍历四子槽和叶/溢出链；仅接受 record+0x10 非零根，按 RTTI 0x008c0458(NiNode) 过滤，并只对溢出链相对当前结果做指针去重。',
  },
  {
    id: 'E90-REQ-04',
    owner: 'RR-05-U07',
    requirement: '碰撞分派必须实现 flags 位语义：flags+0x14 的 bits1..3，跳过 (flags&0xe)==8，且在 context+0x3c==1 时额外跳过 (flags&0xe)==2；不得加入“==0x85 才是碰撞”的门控。',
  },
  {
    id: 'E90-REQ-05',
    owner: 'RR-05-U07',
    requirement: '最近命中选择从距离 10000 出发，仅当 dispatchHit 非零且 distance 严格小于当前 best 时替换；相等距离保持先到候选。',
  },
  {
    id: 'E90-REQ-06',
    owner: 'RR-07-U05',
    requirement: 'NiAVObject flags 写值必须采用 (value*2) | (old & 0xfff1)，保留 bit0/bit7 并清 bits1..3；nocollision 预扫描须同时校验 RTTI 0x008c09d4 与字符串子串 nocollision，再写 propagate=4。',
  },
  {
    id: 'E90-REQ-07',
    owner: 'RR-05-U07 / RR-07-U05',
    requirement: '在 loader→record 实例桥、运行态候选/传播时序和动态黄金轨迹（E90-R01/R04/R05/R06）闭合前，只可作为逆向候选契约与诊断夹具，不得宣称原版运行态 1:1 或接入权威移动。',
  },
];

const grades = {
  definitions: {
    A: '可由输入 SHA-256、PE 映射、函数跨度 SHA-256、指令字节、直接调用和确定性夹具直接复算',
    'A/B': '静态控制流与数据结构闭合，确定性夹具覆盖；缺少原版运行态实例或动态时序互证',
    C: '有静态线索或资产证据，但生产者/实例同一性、完整输入域或运行时序未闭合',
    D: '必须依赖原版客户端运行态/动态录制或正向实现集成，当前仅保留边界',
  },
  findingGrades: findings.map((entry) => ({ id: entry.id, grade: entry.grade })),
  residualGrades: residuals.map((entry) => ({ id: entry.id, grade: entry.grade })),
};

const evidence = {
  schema: 'gayax-e90-static-collision-evidence-v1',
  round: 38,
  evidence: 'E90',
  chain: 'C74',
  targets: ['RR-05-U07', 'RR-07-U05'],
  priority: 'P0',
  evidenceDate: '2026-12-18',
  scope: {
    included: [
      'world+0xffb4 嵌入式 TOB 空间管理器的初始化、重建、帧更新、重置与析构接线',
      'TOB 0x20 字节行解析、0x38 字节记录池、AABB 扩展与半开边界四叉树插入/分裂',
      'DAT_0086de7c 结果容器、±500 包含式遍历、+0x10 过滤、NiNode RTTI 与最近命中选择',
      'NiAVObject 0x85 位语义、propagate 写值与序列化、004a4cd0 过滤门控',
      '00584880 nocollision 预扫描、building.grs 全量 NIF census 与反例资产',
      'FUN_00568290 非碰撞注册排除',
    ],
    excluded: [
      '产品运行时代码修改',
      '共享知识库索引/CSV 与其他轮次报告修改',
      'Git/GitHub 状态修改',
      '原版客户端在线动态抓取与真实 zone 运行态实例统计',
    ],
  },
  script: 'gayax-web/scripts/verify-static-collision-insertion.mjs',
  output: {
    evidence: outputRelativePath,
  },
  reproducibility: {
    command: 'node gayax-web/scripts/verify-static-collision-insertion.mjs --write',
    validationCommand: 'node gayax-web/scripts/verify-static-collision-insertion.mjs',
    deterministic: true,
    outputFormat: 'JSON.stringify(evidence, null, 2) + LF',
  },
  inputArtifacts,
  binaryEvidence: {
    pe: {
      format: 'PE32 I386',
      imageBase: hex(pe.imageBase),
      sizeOfImage: hex(pe.sizeOfImage),
      sections: pe.sections.map((section) => ({
        name: section.name,
        virtualAddress: hex(section.virtualAddress),
        virtualSize: section.virtualSize,
        rawPointer: section.rawPointer,
        rawSize: section.rawSize,
        characteristics: hex(section.characteristics),
      })),
    },
    functionAnchors,
    instructionAnchors,
    programWideScans: {
      world_ffb4: {
        encoding: 'disp32=0xffb4 within LEA reg,[base+disp32] in .text',
        count: worldOffsetScan.length,
        matches: worldOffsetScan,
        conclusion: '五个引用分别闭合 init/rebuild/frame/reset/destruct，无额外 world+0xffb4 引用。',
      },
      result_de7c: {
        encoding: 'operand addresses 0x0086de7c within MOV absolute in .text',
        count: resultGlobalScan.length,
        matches: resultGlobalScan,
        conclusion: '非空赋值只见于构造器 0056f883/0056f88b；析构器 0056f938 写零；查询侧仅读取并清空/追加。',
      },
      cmp_imm_0x85: {
        range: '0x0056eeb0..0x005713c2',
        encodingScope: '16/32-bit x86 CMP accumulator/ModRM with immediate 0x0085',
        count: cmp85Matches.length,
        matches: cmp85Matches,
        conclusion: '插入与查询跨度内不存在把 flags 与 0x85 作等值比较的 16/32 位立即数 CMP。',
      },
    },
    memoryConstants,
    rttiTargets: [
      {
        id: 'NiNode',
        address: hex(niNodeRtti),
        observedAt: ['0x005712aa', '0x0056831e'],
        role: '00571280 结果对象 RTTI 链过滤；00568290 子节点递归分支',
      },
      {
        id: 'NiStringExtraData',
        address: hex(nocollisionRtti),
        observedAt: ['0x005848aa'],
        role: '00584880 nocollision extra-data RTTI 门控',
      },
    ],
    fieldModels: {
      worldEmbeddedSpatialManager: {
        baseExpression: 'world+0xffb4',
        sizeBytes: 0x20,
        fields: [
          { offset: '0x00', width: 4, meaning: 'vtable/object header' },
          { offset: '0x04', width: 4, meaning: 'pending/record list head' },
          { offset: '0x08', width: 4, meaning: 'spatial tree root; world+0xffbc aliases this field' },
          { offset: '0x0c', width: 4, meaning: 'manager AABB minX (f32)' },
          { offset: '0x10', width: 4, meaning: 'manager AABB minZ (f32)' },
          { offset: '0x14', width: 4, meaning: 'manager AABB maxX (f32)' },
          { offset: '0x18', width: 4, meaning: 'manager AABB maxZ (f32)' },
          { offset: '0x1c', width: 4, meaning: 'zone-family cache key; reset value -1' },
        ],
      },
      tobSpatialRecord: {
        strideBytes: 0x38,
        fields: [
          { offset: '0x00', width: 4, meaning: 'leaf next link' },
          { offset: '0x04', width: 2, meaning: 'retained short counter' },
          { offset: '0x06', width: 2, meaning: 'active/reference short counter' },
          { offset: '0x0c', width: 4, meaning: 'owning tree node back-reference' },
          { offset: '0x10', width: 4, meaning: 'model/NiNode root pointer; query skips zero' },
          { offset: '0x14', width: 0x20, meaning: 'copied 0x20-byte TOB row; type at +0x14' },
          { offset: '0x24', width: 4, meaning: 'type10 X coordinate source (f32)' },
          { offset: '0x28', width: 4, meaning: 'type10 Z coordinate source (f32)' },
          { offset: '0x1c', width: 4, meaning: 'non-type10 X coordinate source (f32)' },
          { offset: '0x20', width: 4, meaning: 'non-type10 Z coordinate source (f32)' },
          { offset: '0x30', width: 4, meaning: 'AABB expansion radius (f32)' },
          { offset: '0x34', width: 1, meaning: 'type10 loader state/key byte; initialized zero, written by loaders, cleared on unload' },
          { offset: '0x35', width: 1, meaning: 'queue/loading flag byte; initialized zero, set to 1 by 005713d0 and cleared by loaders/unload' },
        ],
      },
      spatialTreeNode: {
        strideBytes: 0x40,
        fields: [
          { offset: '0x00', width: 4, meaning: 'vtable pointer' },
          { offset: '0x08', width: 1, meaning: 'leaf flag; traversal appends records only when non-zero' },
          { offset: '0x0c', width: 4, meaning: 'AABB minX (f32)' },
          { offset: '0x10', width: 4, meaning: 'AABB minZ (f32)' },
          { offset: '0x14', width: 4, meaning: 'AABB maxX (f32)' },
          { offset: '0x18', width: 4, meaning: 'AABB maxZ (f32)' },
          { offset: '0x1c', width: 0x10, meaning: 'four child pointers at +0x1c,+0x20,+0x24,+0x28' },
          { offset: '0x30', width: 4, meaning: 'overflow pair-list head' },
          { offset: '0x34', width: 4, meaning: 'leaf record-list head' },
          { offset: '0x38', width: 4, meaning: 'leaf record count' },
        ],
      },
      queryResultContainer: {
        globalAddress: '0x0086de7c',
        objectSizeBytes: 0x14,
        construction: 'FUN_0056f7d0 allocates with FUN_00591e30(1000,100); vtable at +0x00',
        fields: [
          { offset: '0x04', width: 4, meaning: 'result count' },
          { offset: '0x10', width: 4, meaning: 'result pointer array base' },
        ],
        lifecycle: {
          nonNullAssignments: ['0x0056f883', '0x0056f88b'],
          destructorNullAssignment: '0x0056f938',
          clearCall: '0x00571212 -> 0x00592160(0)',
          appendCalls: ['0x00571368 -> 0x00592360', '0x005713ab -> 0x00592360'],
        },
      },
    },
  },
  assetCensus: {
    buildingGrs: {
      entryCount: buildingGrs.index.entries.length,
      nifEntryCount: nifEntries.length,
      nonNifEntries,
      manifest: {
        count: manifest.length,
        sha256: manifestSha256,
        projection: ['name', 'size', 'sha256'],
        sort: 'name.localeCompare (Node.js en collation)',
      },
      ...census,
      crossTab,
      representativeNifs,
    },
  },
  fixtures: {
    insertionHalfOpen: insertionHalfOpenFixture,
    splitThresholdAndDepth: splitTreeFixture,
    queryInclusiveWindow: queryWindowFixture,
    resultContainerClearPopulate: resultContainerFixture,
    rootPointerAndRtti: rootRttiFixture,
    nearestSelection: nearestFixture,
    propagationFilter: propagationFilterFixture,
    flagSemantics0x85: flagSemanticsFixture,
    propagateSetter: setterFixture,
    flagSerializer: serializerFixture,
    nocollisionPrepass: nocollisionPrepassFixture,
    recenter: recenterFixture,
    zoneFamilyRange: zoneRangeFixture,
    nonRegistration568290: nonRegistrationFixture,
  },
  findings,
  residuals,
  implementationRequirements,
  grades,
  completionClaims: {
    rr07u05: 'A/B-partial: TOB insertion/tree/flags asset and binary contracts are recorded; loader-to-record runtime link and dynamic trajectories remain C/D.',
    rr05u07: 'A/B-partial: query/result/filter/nearest contracts are recorded; runtime candidates, nocollision propagation timing and golden trajectories remain C/D.',
    implementationStatus: 'reverse-only; no runtime code changed; do not upgrade Web scene-collision to authority.',
  },
  readonlyBoundary: {
    originalBinariesAndResources: 'read-only',
    productRuntimeCodeModified: false,
    sharedDocsIndexesOrCsvModified: false,
    gitOrGithubModified: false,
    remoteAccess: 'not used',
  },
  checks,
};

if (checkIds.size !== checks.length) {
  throw new Error('duplicate check ids detected');
}
const failedChecks = checks.filter((entry) => !entry.passed).map((entry) => entry.id);
evidence.summary = {
  total: checks.length,
  passed: checks.filter((entry) => entry.passed).length,
  failed: failedChecks.length,
  failedChecks,
};

if (evidence.summary.failed > 0) {
  process.stderr.write(
    `${JSON.stringify(
      {
        summary: evidence.summary,
        failed: checks.filter((entry) => !entry.passed),
      },
      null,
      2,
    )}\n`,
  );
  process.exitCode = 1;
} else if (writeMode) {
  const serialized = `${JSON.stringify(evidence, null, 2)}\n`;
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, serialized, 'utf8');
  process.stdout.write(
    `${JSON.stringify(
      {
        evidence: outputRelativePath,
        checks: evidence.summary,
        byteLength: Buffer.byteLength(serialized, 'utf8'),
        evidenceSha256: sha256(Buffer.from(serialized, 'utf8')),
      },
      null,
      2,
    )}\n`,
  );
} else {
  process.stdout.write(
    `${JSON.stringify(
      {
        evidence: outputRelativePath,
        write: false,
        checks: evidence.summary,
      },
      null,
      2,
    )}\n`,
  );
}
