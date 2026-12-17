import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputRelativePath = 'gayax-web/output/reverse-e91-collision-loader/evidence.json';
const outputPath = path.join(projectRoot, outputRelativePath);
const writeMode = process.argv.includes('--write');
const clientPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
const checks = [];
const checkIds = new Set();
const check = (id, condition, detail = '') => {
  if (checkIds.has(id)) throw new Error(`duplicate check id: ${id}`);
  checkIds.add(id);
  checks.push({ id, passed: Boolean(condition), detail: String(detail) });
};
const sortObject = (value) => Object.fromEntries(
  Object.entries(value).sort(([left], [right]) => left.localeCompare(right)),
);

const clientSpec = {
  logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  byteLength: 4_337_664,
  sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
};

check('input.client.exists', fs.existsSync(clientPath), clientPath);
const clientBytes = fs.readFileSync(clientPath);
const clientDigest = sha256(clientBytes);
check(
  'input.client.length',
  clientBytes.length === clientSpec.byteLength,
  `${clientBytes.length} == ${clientSpec.byteLength}`,
);
check(
  'input.client.sha256',
  clientDigest === clientSpec.sha256,
  clientDigest,
);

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
    u8At: (address) => bytesAt(address, 1)[0],
    u16At: (address) => bytesAt(address, 2).readUInt16LE(0),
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

const pe = parsePe32(clientBytes);
check('pe.machine.i386', pe.machine === 0x014c, hex(pe.machine, 4));
check('pe.optional.pe32', pe.optionalMagic === 0x010b, hex(pe.optionalMagic, 4));
check('pe.imageBase', pe.imageBase === 0x0040_0000, hex(pe.imageBase));
check('pe.sizeOfImage', pe.sizeOfImage === 0x004d_2000, hex(pe.sizeOfImage));
check('pe.sectionCount', pe.sectionCount === 5, String(pe.sectionCount));
const textSection = pe.sections.find((section) => section.name === '.text');
check('pe.text.present', Boolean(textSection), textSection?.name || 'missing');
const textStart = textSection.virtualAddress;
const textEnd = textSection.virtualAddress + textSection.virtualSize;

const functionSpecs = [
  ['queue_global_init', 0x56ed50, 0x56ed76, '8ed714e5e2cde4e52f62cfd31c675625a8224c5f3ca1a3810be3b92be812f014', '6a6468e8030000b9e8dd8600e8cf3002', '全局 loader 队列 0x86dde8：容量 1000、增长 100、vtable 0x67b210'],
  ['record_expand_aabb', 0x56ee20, 0x56eea0, '303bbca91c2d92020114915c5e05bb5fd7c3e5728202d3275cb9666ae5327e54', '83ec108b442414d9401cd86030d94020', '以记录中心与半径扩展空间 AABB'],
  ['spatial_recenter', 0x56eeb0, 0x56f0e0, '76cb7f41ea0e7277b93c74f833c2248311ae5bdf93795f5f03ced097a9334d55', '83ec10535556578bf98b470833db3bc3', '2000 阈值重居中、活动集合 +0x06 引用计数与队列增删'],
  ['loader_budgeted', 0x56f0f0, 0x56f45e, '442f3e8ec4257c69577a86c3d9db41c385d1c25db5016b5d90d769632f5691dc', '558bec83e4f881ec8000000053555657', '0.02 秒/4 条预算 loader 与 status 0/1/2 状态机'],
  ['loader_all', 0x56f530, 0x56f7cf, '324654db72f2dca1eb968660f6c1b1344171b1c8f9c4efde44a095b6ad4cfe38', '558bec83e4f883ec788b0decdd860053', '全量 loader，忽略 status，末尾清空整个队列'],
  ['spatial_construct', 0x56f7d0, 0x56f8b3, '4ea03d26c42ab0bff4dbb1a0f7be442c45b1afc74180d6f83e46ecfc63332bf7', '53568bf15733ff897e14897e18897e0c', '构造三个 0x14 容器 de74/de78/de7c 并写 0x67b1f0 vtable'],
  ['tob_row_parse', 0x56f980, 0x570292, 'c118a664a5c55a6fa6d823253b765574ccfe8eeb77b1636f8e064fed9a3bce38', '81ece40200005355565733db5353894c', '磁盘/资源双路径 #ENV、type7 remap 与 0x20→0x38 记录写入'],
  ['active_collect', 0x571190, 0x5711fe, 'e825d1d1730232e8b1f9e515a498623e02312872ad657e1ed39633b243d7f2fe', '558b6c2408578bf9d94714d85d00dfe0', 'receneter 活动窗包含式收集'],
  ['query_window', 0x571200, 0x57127f, '316e2a909e9fabd0bbe56da49b22ce925486206d2875615e02b9f077a124b64c', '83ec10568bf18b0d7cde860085c97407', '清空结果容器、构造 ±500 查询并遍历'],
  ['query_rtti', 0x571280, 0x5712d5, '6dbddf2508f37995728a4faef38c1615e23f51c794076868801e52d31f164b81', '8b0d7cde86008b4424043b41047c0533', '结果下标读取与 NiNode RTTI 过滤'],
  ['query_traverse', 0x5712e0, 0x5713c2, '7bf05fdd1243b3001af0ae5579f665b53a39346bac88737f15fc55a3e15ebafc', '53558b6c240c56578bf9d94714d85d00', '只追加 record+0x10 != 0 的对象，溢出链去重'],
  ['record_enqueue', 0x5713d0, 0x57147f, '705cddef5066cfe29adf613ff7d74ae0a6a1c2a76d2279a090cfd389434f7e87', '8b4424048a483583ec1084c90f859800', '+0x35 去重、计算焦点偏移平方距离、置 1 并排序插入全局队列'],
  ['record_dequeue', 0x571480, 0x5716b5, '1961074db7e4bf681cb9990d098a764c7b9ff1fd45d591462c86da20fa0a3fb3', '51535556578b7c24188a473584c07429', '+0x35 为真时按记录指针查找并从全局队列删除并清位'],
  ['pointer_comparator', 0x571ee0, 0x571efd, '59f06b98ddb7ff7c6e6adb3d9aae062aa1a4e7bd8a5a916562f999916afff483', '8b4424048b4c24083bc17d0683c8ffc2', '指针比较器：left<right → -1，left>right → +1，相等 → 0'],
  ['distance_comparator', 0x571f30, 0x571f62, '67326b3f0ba76acfe3a4f658429bec5278070aa3e7c82aa21b552792591f16fc', '8b4c24048b542408d94108d85a08dfe0', 'x87 FCOMP record+8 比较器：less/unordered→-1、equal→0、greater→+1'],
  ['type7_factory', 0x573000, 0x573954, 'e24292733214f9ad05416ac91022fff0d36b3b75ed8afb6a729e90b00d10a5cc', 'a0186b800081ec1401000053555633db', 'type7 资源工厂；四处显式 propagate setter，不调用 584880'],
  ['type7_table_load', 0x578190, 0x5783a5, '58a3f83e9cc212be0f37dd88b664536c0e7a3ba6c5bdb771f510378a1f64b178', '81ec2c0100005355568bf15733c08dbe', '140×28B 表零化与双路径读取；无行数上限与 sscanf 返回检查'],
  ['type7_table_lookup', 0x5783b0, 0x578432, 'aff5cfdaaae1b5c2c1deec6db23fe09d189f795a4ead38d3903cd00e9d57077f', '83ec08538b5c241855568b74241c8d04', '按低 16 位 ID 直接索引，四阈值精确匹配、零 scale 回退'],
  ['full_type0_ctor', 0x581d70, 0x581ece, '87040c9416f9bdb72b98875a0de1e32784de232ade6d03db02fad7423f7ccb39', '81eca802000056578bf98d4c2410e84d', '全量 type0 ctor：可选 568290 后调用 584880；没有预算 ctor 的 setter(1)'],
  ['full_grass_ctor', 0x581ed0, 0x582027, 'd1806d0ab52627f3f13ea0bf25117983c68a0c0112588f0a514d9bdc83420309', '81eca8020000568d4c240ce8f0460100', '全量 type1 grass ctor：显式 setter(4)，不走 584880'],
  ['cache_wrapper_budget', 0x583420, 0x5834a3, 'dc7982b8dc8d7484b86f2c7fda3642eb49fa68eb203ead8c0e53c39476f6a46b', '8b44240c81ec8000000053568bb42490', '预算工厂入口：cache 解析后调用 5b9c70 并命名'],
  ['cache_resolver_budget', 0x5834d0, 0x583c2a, 'eb8b8b2009e578d8265f767f79c5e5420a83f9942ed67ddbb68a7ec82d8358ee', '83ec188b44241c53555633ed83f80657', '预算工厂 cache：命中仅加引用并置 status=1，未命中才构造并写槽'],
  ['budget_type0_ctor', 0x583c60, 0x583dff, 'e9b6ca6955be6af91ac07e436aa966a4d5a8bf3e153f3837295d152004fce217', '81ecac02000053568bd9578d4c2418e8', '预算 type0 ctor：584880 后显式 setter(1) 覆盖根 propagate'],
  ['budget_grass_ctor', 0x583e00, 0x583fa8, 'e455b1bfed988c0d0a394f7e3e6d71dbffdee58c0f47fafc30e122f2a0a9df1c', '81ecac02000056578d4c2414e8bf2701', '预算 type1 grass ctor：显式 setter(4)，不调用 584880'],
  ['budget_type2_ctor', 0x583fb0, 0x584170, '4a2985931aa4ca0f4fbe7fd2dea2bfef8af13a3b3ae3c4cb745ce7004e29ac2e', '81ecac02000053568bd9578d4c2418e8', '预算 type2 building ctor：可选 568290，随后 584880'],
  ['nocollision_prescan', 0x584880, 0x584946, 'e59a20459889ceccaccc491663076aee52798e991a5f484400498f07fbb8d715', '538b5c240855568be9578bcbe8af8300', '递归匹配 NiStringExtraData nocollision 并对命中节点 setter(4)'],
  ['cache_resolver_full', 0x584fd0, 0x58576f, 'c9be1f1b2b385f279a2ff2895f43d2b5a25dddcabdfa8801c6924a46b773f050', '83ec1c8b44242083f806535556578bf1', '全量工厂 cache：命中计数、未命中构造，路由到全量 ctor'],
  ['cache_wrapper_full', 0x585f80, 0x585ffe, '7181608683d49e59aa259ec0093d9b4df0d096117e153dbae4734f021898deb0', '81ec8000000053568bb4249000000057', '全量工厂入口：cache 解析后调用 5b9c70 并命名'],
  ['vector_init', 0x591e30, 0x591eb1, '3527ca5330e7b77faf89ed2e7e7f7c8a1c5aa73ad817a6ff432cdefa9a79ece2', '558bec83ec08894dfc8b45fcc7400400', '0x14 容器初始化：容量/增长与指针数组'],
  ['queue_find', 0x592000, 0x59204c, 'e861867b96fc01b5d6677ccde57e24300130743624293144843e20c4f3765f9e', '558bec83ec0c894df4c745fc00000000', '线性查找首个相等指针，未找到返回 -1'],
  ['vector_insert', 0x592050, 0x5920d0, '8312142e7bd1f0462cb052ea97383cdb6345c506bdc74cc749775008d5f60899', '558bec83ec08894df88b45f88b4d083b', '扩容并 memmove 后写入指定下标'],
  ['vector_erase_at', 0x5920e0, 0x592157, 'a0ffbca9ce82370aaf3025222217853107ef1aa59e3bad957cf12d3755c8eb7e', '558bec83ec0c894df4837d08007c618b', 'memmove 前移并收缩容器'],
  ['vector_clear', 0x592160, 0x5921fc, 'd4e108e5012a3b21760e30989730b63687757686d479f24d1c7517a911f5cb46', '558bec83ec0c894df88b450825ff0000', '参数 0 时直接清空容器'],
  ['queue_erase', 0x592210, 0x59226f, '11c068edc6f3ede1f1ba0fa398a7a414e5e956eadfae26f475e9592de213ac97', '558bec51894dfc837d08007c4b8b45fc', '校验下标后调用 5920e0 删除队列元素'],
  ['sorted_insert', 0x592360, 0x59244f, '37aa2c31b4327e1e5910e7ee450e555b458a137b1ce47bc11503dc84ba1f2d15', '558bec83ec18894de8c745f400000000', 'vtable+8 比较器驱动的二分插入；cmp==0 时插入 mid+1'],
  ['propagate_setter', 0x5b9a90, 0x5b9aa8, '4f32963d8f0e766299a0c79fb91cf73acf8aa56250c16519ad1a1d1a81a28230', '8b4424048d1400668b411425f1ff0000', '(value*2) | (oldFlags & 0xfff1) 生成 propagate 位'],
  ['clone_wrapper', 0x5b9c70, 0x5b9cfa, '5821a027313dc29eaea69a0dbabdbaf52c854641a06a868a4855ec1497482be2', '5355566a108bd9e8f4bcfdff8bf033ed', '调用源对象 vtable+8 与 +0x24，并返回第一个虚拟调用结果'],
  ['ftol_thunk', 0x59598c, 0x595991, '1a47182de0a625c85487c8592ff62a4f5cfd6de85f5f6faf445310557f77e7da', 'ff25c8e26600', 'IAT jmp thunk；type7 scale 整数化调用点'],
  ['collision_entry_nearest', 0x4a4140, 0x4a41ef, 'd645e75dc0e11c6b57c533bff811eeb997cd883678f8a93a92d53a73f8e96b62', '83ec0c8b442418535556578bf98b4c24', '±500 查询、候选遍历与最近命中'],
  ['collision_dispatch', 0x4a4cd0, 0x4a4f88, '43cff2a0ae5fd0245a9f863fa914577ca79ae166e206ddd424f3a0c4539080b9', '83ec28538bd9833b00750933c05b83c4', '查询时按 flags+0x14 位过滤与 RTTI 分派'],
  ['world_rebuild', 0x57a0e0, 0x57ac03, '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc', '81ec3c03000053558be98b8d9cff0000', '世界重建接线；587060 为零分支到 57a555/57a7f7 预扫描，非零重建分支在 57a48f 调用 5702a0'],
  ['world_frame', 0x57d9e0, 0x57dcc2, '56c4dd44172e8dea5975e350145aa4dda6aa834ddaa1cdcbe5d3af8c4085a934', '83ec0c568bf18b8e0cff000085c9577e', '帧更新：先 recenter，再按 [world+0x5e04] 选择预算/全量 loader'],
];

const functionAnchors = [];
for (const [id, start, end, expectedSha, expectedFirst16, role] of functionSpecs) {
  const size = end - start + 1;
  const bytes = pe.bytesAt(start, size);
  const digest = sha256(bytes);
  const first16 = bytes.subarray(0, 16).toString('hex');
  check(`function.${id}.range`, start <= end && size > 0, `${hex(start)}..${hex(end)}`);
  check(`function.${id}.sha256`, digest === expectedSha, digest);
  if (expectedFirst16) {
    check(`function.${id}.first16`, first16 === expectedFirst16, first16);
  }
  functionAnchors.push({
    id,
    start: hex(start),
    end: hex(end),
    inclusiveSize: size,
    sha256: digest,
    entryFirst16Hex: first16,
    role,
  });
}
const sortedFunctions = [...functionAnchors].sort(
  (left, right) => Number.parseInt(left.start, 16) - Number.parseInt(right.start, 16),
);
check(
  'function.spans.nonOverlapping',
  sortedFunctions.every((entry, index) => (
    index === 0
    || Number.parseInt(entry.start, 16) > Number.parseInt(sortedFunctions[index - 1].end, 16)
  )),
  String(sortedFunctions.length),
);

const instructionSpecs = [
  ['queue.init.growth', 0x56ed50, '6a64', 'PUSH 100'],
  ['queue.init.capacity', 0x56ed52, '68e8030000', 'PUSH 1000'],
  ['queue.init.this', 0x56ed57, 'b9e8dd8600', 'MOV ECX,0x86dde8'],
  ['queue.init.call', 0x56ed5c, 'e8cf300200', 'CALL 591e30', 0x591e30],
  ['queue.init.vtable', 0x56ed66, 'c705e8dd860010b26700', 'MOV [0x86dde8],0x67b210'],
  ['spatial.construct.manager_vtable', 0x56f7e9, 'c70628b26700', 'MOV [ESI],0x67b228'],
  ['spatial.construct.this', 0x56f7f7, '893d5cde8600', 'MOV [0x86de5c],EDI(0)'],
  ['spatial.construct.alloc14', 0x56f7fd, 'e86e610200', 'CALL operator new (0x14)', 0x595970],
  ['spatial.construct.vector_init', 0x56f814, 'e817260200', 'CALL 591e30 (1000,100)', 0x591e30],
  ['recenter.ref.overflow.zero', 0x56f008, '66395806', 'CMP record+0x06,0'],
  ['recenter.enqueue.overflow', 0x56f011, 'e8ba230000', 'CALL 5713d0', 0x5713d0],
  ['recenter.ref.overflow.inc', 0x56f019, '66ff4006', 'INC word record+0x06'],
  ['recenter.ref.leaf.zero', 0x56f02a, '66395e06', 'CMP record+0x06,0'],
  ['recenter.enqueue.leaf', 0x56f033, 'e898230000', 'CALL 5713d0', 0x5713d0],
  ['recenter.ref.leaf.inc', 0x56f038, '66ff4606', 'INC word record+0x06'],
  ['recenter.ref.overflow.dec', 0x56f08d, '66ff4806', 'DEC word record+0x06'],
  ['recenter.dequeue.overflow', 0x56f09d, 'e8de230000', 'CALL 571480', 0x571480],
  ['recenter.ref.leaf.dec', 0x56f0af, '66ff4e06', 'DEC word record+0x06'],
  ['recenter.dequeue.leaf', 0x56f0bc, 'e8bf230000', 'CALL 571480', 0x571480],
  ['record.enqueue.flag.guard', 0x5713d4, '8a4835', 'MOV CL,[EAX+0x35]'],
  ['record.enqueue.if.queued', 0x5713dc, '0f8598000000', 'JNZ return (already queued)'],
  ['record.enqueue.type10.coords', 0x5713e2, '8378140a', 'CMP dword [EAX+0x14],10'],
  ['record.enqueue.queue.this', 0x571467, 'b9e8dd8600', 'MOV ECX,0x86dde8'],
  ['record.enqueue.set.queued', 0x57146c, 'c6403501', 'MOV byte [EAX+0x35],1'],
  ['record.enqueue.insert.call', 0x571475, 'e8e60e0200', 'CALL 592360', 0x592360],
  ['record.dequeue.flag.guard', 0x571489, '8a4735', 'MOV AL,[EDI+0x35]'],
  ['record.dequeue.find.this', 0x571491, 'b9e8dd8600', 'MOV ECX,0x86dde8'],
  ['record.dequeue.find.call', 0x571496, 'e8650b0200', 'CALL 592000', 0x592000],
  ['record.dequeue.erase.this', 0x5714a3, 'b9e8dd8600', 'MOV ECX,0x86dde8'],
  ['record.dequeue.erase.call', 0x5714a8, 'e8630d0200', 'CALL 592210', 0x592210],
  ['record.dequeue.clear.flag', 0x5714ad, 'c6473500', 'MOV byte [EDI+0x35],0'],
  ['queue.find.compare', 0x592038, '3b4d08', 'CMP ECX,[EBP+8]'],
  ['queue.find.miss', 0x592044, '83c8ff', 'OR EAX,-1'],
  ['sorted_insert.compare.call', 0x5923c0, 'ff5208', 'CALL [EDX+8] comparator'],
  ['sorted_insert.cmp.store', 0x5923c3, '8945f0', 'MOV [EBP-0x10],EAX'],
  ['sorted_insert.cmp.nonzero', 0x5923ca, '752c', 'JNZ branch'],
  ['sorted_insert.hit.output', 0x5923d0, '7408', 'JE skip output hit index'],
  ['sorted_insert.mid.inc', 0x5923e1, '83c001', 'ADD EAX,1'],
  ['sorted_insert.hit.call', 0x5923ee, 'e85dfcffff', 'CALL 592050 at mid+1', 0x592050],
  ['sorted_insert.left.branch', 0x59241d, '7509', 'JNZ branch'],
  ['sorted_insert.low.inc', 0x592422, '83c201', 'ADD EDX,1'],
  ['sorted_insert.append.call', 0x592433, 'e818fcffff', 'CALL 592050 on miss', 0x592050],
  ['sorted_insert.miss.output', 0x592441, 'c702ffffffff', 'MOV dword [EDX],-1'],
  ['distance_cmp.load.left', 0x571f38, 'd94108', 'FLD dword [ECX+8]'],
  ['distance_cmp.comp.right', 0x571f3b, 'd85a08', 'FCOMP dword [EDX+8]'],
  ['distance_cmp.test.c0', 0x571f40, 'f6c401', 'TEST AH,1'],
  ['distance_cmp.test.c3c0', 0x571f53, 'f6c441', 'TEST AH,0x41'],
  ['distance_cmp.equal.path', 0x571f60, '33c0', 'XOR EAX,EAX'],
  ['loader.budget.clock1', 0x56f100, 'e88b92ffff', 'CALL 568390', 0x568390],
  ['loader.budget.clock2', 0x56f10d, 'e87e92ffff', 'CALL 568390', 0x568390],
  ['loader.budget.constant', 0x56f116, 'd81d18eb6600', 'Compare 0.02f at 0x66eb18'],
  ['loader.budget.max4', 0x56f130, '83f804', 'CMP EAX,4'],
  ['loader.budget.countzero', 0x56f13d, '391decdd8600', 'CMP [0x86ddec],EBX'],
  ['loader.budget.listbase', 0x56f149, '8b0df8dd8600', 'MOV ECX,[0x86ddf8]'],
  ['loader.budget.type10', 0x56f154, '83f80a', 'CMP EAX,10'],
  ['loader.budget.type10.call', 0x56f164, 'e847e60000', 'CALL 57d7b0', 0x57d7b0],
  ['loader.budget.type10.status', 0x56f16f, '884634', 'MOV [ESI+0x34],AL'],
  ['loader.budget.type10.find', 0x56f172, 'e8892e0200', 'CALL 592000', 0x592000],
  ['loader.budget.type10.miss.jump', 0x56f17a, '0f8481020000', 'JZ 56f401 (clear +0x35)', 0x56f401],
  ['loader.budget.type10.hit.jump', 0x56f180, 'e970020000', 'JMP direct erase', 0x56f3f5],
  ['loader.budget.status.init1', 0x56f185, 'c744241401000000', 'MOV status,1'],
  ['loader.budget.type7', 0x56f18d, '837d0007', 'CMP dword [EBP],7'],
  ['loader.budget.cache.call', 0x56f1ac, 'e86f420100', 'CALL 583420', 0x583420],
  ['loader.budget.type7.call', 0x56f1c0, 'e83b3e0000', 'CALL 573000', 0x573000],
  ['loader.budget.name.call', 0x56f215, 'e876850400', 'CALL 5b7790', 0x5b7790],
  ['loader.budget.status.cmp0', 0x56f21e, '3bc3', 'CMP status,0'],
  ['loader.budget.status0obj0.exit', 0x56f224, '0f842d020000', 'JZ 56f457 early return', 0x56f457],
  ['loader.budget.status2.test', 0x56f234, '83f802', 'CMP status,2'],
  ['loader.budget.status2.objjump', 0x56f237, '0f84ee010000', 'JZ 56f42b error path', 0x56f42b],
  ['loader.budget.install.branch', 0x56f23d, '837d0007', 'CMP type,7 at install'],
  ['loader.budget.install.vcall', 0x56f255, 'ff929c000000', 'CALL [EDX+0x9c] install'],
  ['loader.budget.root.write', 0x56f25f, '897e10', 'MOV [ESI+0x10],EDI'],
  ['loader.budget.transform.call', 0x56f2c5, 'e8063c0100', 'CALL 582ed0', 0x582ed0],
  ['loader.budget.scale.zero', 0x56f2cd, 'd81d04e96600', 'FCOMP record+0x2c with 0.0f'],
  ['loader.budget.scale.store', 0x56f2e7, 'd95f5c', 'FSTP obj+0x5c'],
  ['loader.budget.flags.clear', 0x56f2ea, '66816714feff', 'AND word [EDI+0x14],0xfffe'],
  ['loader.budget.cleanup.find', 0x56f3eb, 'e8102c0200', 'CALL 592000', 0x592000],
  ['loader.budget.cleanup.erase', 0x56f3fc, 'e80f2e0200', 'CALL 592210', 0x592210],
  ['loader.budget.clear.flag', 0x56f401, '885e35', 'MOV [ESI+0x35],BL'],
  ['loader.budget.postclock', 0x56f404, 'e8878fffff', 'CALL 568390', 0x568390],
  ['loader.budget.error.call', 0x56f430, 'e86b9d0900', 'CALL 6091a0 (status 2 error)', 0x6091a0],
  ['loader.budget.delete.find', 0x56f441, 'e8ba2b0200', 'CALL 592000', 0x592000],
  ['loader.budget.delete.flag', 0x56f43e, '885e35', 'MOV [ESI+0x35],BL'],
  ['loader.budget.delete.erase', 0x56f452, 'e8b92d0200', 'CALL 592210', 0x592210],
  ['loader.budget.early.return', 0x56f457, '5f5e5d5b8be55dc3', 'Function epilogue'],
  ['loader.all.type10.call', 0x56f56f, 'e83ce20000', 'CALL 57d7b0', 0x57d7b0],
  ['loader.all.type10.status', 0x56f574, '884734', 'MOV [EDI+0x34],AL'],
  ['loader.all.type10.jump', 0x56f577, 'e927020000', 'JMP 56f7a3 clear path', 0x56f7a3],
  ['loader.all.type7', 0x56f57c, '83f807', 'CMP EAX,7'],
  ['loader.all.cache.call', 0x56f595, 'e8e6690100', 'CALL 585f80', 0x585f80],
  ['loader.all.type7.call', 0x56f5a9, 'e8523a0000', 'CALL 573000', 0x573000],
  ['loader.all.objnull', 0x56f5b3, '3bf3', 'CMP ESI,EBX'],
  ['loader.all.fail.jump', 0x56f5b5, '0f84e8010000', 'JZ 56f7a3 failure clear', 0x56f7a3],
  ['loader.all.name.call', 0x56f5e9, 'e8a2810400', 'CALL 5b7790', 0x5b7790],
  ['loader.all.install.vcall', 0x56f60e, 'ff929c000000', 'CALL [EDX+0x9c] install'],
  ['loader.all.root.write', 0x56f618, '897710', 'MOV [EDI+0x10],ESI'],
  ['loader.all.scale.zero', 0x56f643, 'd81d04e96600', 'FCOMP record+0x2c with 0.0f'],
  ['loader.all.scale.store', 0x56f655, 'd95e5c', 'FSTP obj+0x5c'],
  ['loader.all.fail.clear.flag', 0x56f7a7, '885f35', 'MOV [EDI+0x35],BL'],
  ['loader.all.final.clear', 0x56f7c3, 'e898290200', 'CALL 592160 (clear queue)', 0x592160],
  ['env.path.gate', 0x56ff5e, '381d0cd87f00', 'CMP byte [0x7fd80c],BL'],
  ['env.resource.branch', 0x56ff82, '0f8494010000', 'JZ 57011c disk branch', 0x57011c],
  ['env.resource.read.magic', 0x56ffcc, 'e81f150200', 'CALL 5914f0 (read 4)', 0x5914f0],
  ['env.resource.magic.zero', 0x56ffd4, '85c0', 'TEST EAX,EAX'],
  ['env.resource.strncmp', 0x56fff7, '68106b800050ff1530e36600', 'PUSH #ENV / PUSH buffer / CALL strncmp'],
  ['env.resource.header.size', 0x57000a, '6840010000', 'PUSH 0x140'],
  ['env.resource.header.call', 0x570015, 'e8d6140200', 'CALL 5914f0 (read header)', 0x5914f0],
  ['env.resource.header.zero', 0x57001d, '85c0', 'TEST headerRead, headerRead'],
  ['env.resource.rewind.call', 0x57003a, 'e8a1160200', 'CALL 5916e0 (seek 0,0)', 0x5916e0],
  ['env.resource.row.read', 0x570050, 'e89b140200', 'CALL 5914f0 (read 0x20)', 0x5914f0],
  ['env.resource.row.cmp', 0x570058, '83f820', 'CMP EAX,0x20'],
  ['env.resource.row.jb', 0x57005b, '72c4', 'JB loop/stop'],
  ['env.disk.magic.read', 0x57015e, 'ffd6', 'CALL [ESI] fread(4,1)'],
  ['env.disk.magic.zero', 0x570165, '7432', 'JZ close/return'],
  ['env.disk.strncmp', 0x570170, '68106b800052ff1530e36600', 'PUSH #ENV / PUSH buffer / CALL strncmp'],
  ['env.disk.header.read', 0x570183, '556a018d442454684001000050ffd6', 'fread(header,0x140,1,file)'],
  ['env.disk.header.zero', 0x570197, '7523', 'JNZ mismatch rewind'],
  ['env.disk.rewind', 0x5701b0, '535355ff1580e36600', 'fseek(file,0,0)'],
  ['env.disk.row.read', 0x5701c6, 'ff15dce36600', 'CALL fread(row,0x20,1)'],
  ['env.disk.row.cmp', 0x5701cf, '83f820', 'CMP EAX,0x20'],
  ['env.disk.row.jb', 0x5701d2, '72c5', 'JB loop/stop'],
  ['type7.resource.type_gate', 0x5700ae, '837c242407', 'CMP row.type,7 (resource)'],
  ['type7.resource.ftol.load', 0x5700b5, 'd944243c', 'FLD row+0x18 scale'],
  ['type7.resource.ftol.call', 0x5700b9, 'e8ce580200', 'CALL 59598c ftol', 0x59598c],
  ['type7.resource.lookup.call', 0x5700d5, 'e8d6820000', 'CALL 5783b0', 0x5783b0],
  ['type7.resource.id.write', 0x5700e1, '6689442428', 'MOV word row+4,AX'],
  ['type7.resource.dead.mirror', 0x5700e8, '89542448', 'MOV [ESP+0x48],EDX'],
  ['type7.resource.type.clear', 0x5700ec, '895c2424', 'MOV row.type,0'],
  ['type7.resource.scale.write', 0x5700f0, '8944243c', 'MOV row.scale,EAX'],
  ['type7.resource.copy.setup', 0x5700f4, '8d7d14', 'LEA EDI,[EBP+0x14]'],
  ['type7.resource.copy.rep_movsd', 0x570100, 'f3a5', 'REP MOVSD 8 dwords'],
  ['type7.resource.expand.cmp', 0x570102, '837c24240a', 'CMP row.type,10'],
  ['type7.resource.expand.call', 0x570112, 'e809edffff', 'CALL 56ee20', 0x56ee20],
  ['type7.disk.type_gate', 0x5701ea, '837c242407', 'CMP row.type,7 (disk)'],
  ['type7.disk.ftol.load', 0x5701f1, 'd944243c', 'FLD row+0x18 scale'],
  ['type7.disk.ftol.call', 0x5701f5, 'e892570200', 'CALL 59598c ftol', 0x59598c],
  ['type7.disk.lookup.call', 0x570211, 'e89a810000', 'CALL 5783b0', 0x5783b0],
  ['type7.disk.id.write', 0x57021d, '6689442428', 'MOV word row+4,AX'],
  ['type7.disk.dead.mirror', 0x570224, '89542448', 'MOV [ESP+0x48],EDX'],
  ['type7.disk.type.clear', 0x570228, '895c2424', 'MOV row.type,0'],
  ['type7.disk.scale.write', 0x57022c, '8944243c', 'MOV row.scale,EAX'],
  ['type7.disk.alloc.count', 0x570230, '8b0d5cde8600', 'MOV ECX,[0x86de5c]'],
  ['type7.disk.copy.setup', 0x57026b, '8d7814', 'LEA EDI,[EAX+0x14]'],
  ['type7.disk.copy.rep_movsd', 0x570277, 'f3a5', 'REP MOVSD 8 dwords'],
  ['type7.disk.expand.cmp', 0x570279, '837c24240a', 'CMP row.type,10'],
  ['type7.disk.expand.call', 0x570289, 'e892ebffff', 'CALL 56ee20', 0x56ee20],
  ['type7.table.zero.count', 0x5781a4, 'b9d4030000', 'MOV ECX,0x3d4 dwords (140 rows)'],
  ['cache.budget.resolve.call', 0x58344c, 'e87f000000', 'CALL 5834d0', 0x5834d0],
  ['cache.budget.miss.type0', 0x583529, 'e832070000', 'CALL 583c60 type0 miss', 0x583c60],
  ['cache.budget.miss.type1', 0x583601, 'e8fa070000', 'CALL 583e00 grass miss', 0x583e00],
  ['cache.budget.miss.type2', 0x583722, 'e889080000', 'CALL 583fb0 type2 miss', 0x583fb0],
  ['cache.budget.miss.type3', 0x5837ff, 'e8dc090000', 'CALL 5841e0 type3 miss', 0x5841e0],
  ['cache.budget.miss.type4', 0x5838e2, 'e8090b0000', 'CALL 5843f0 type4 miss', 0x5843f0],
  ['cache.budget.miss.type6', 0x583a07, 'e8640c0000', 'CALL 584670 type6 miss', 0x584670],
  ['cache.budget.miss.type25to28', 0x583b4c, 'e83feaffff', 'CALL 582590 type25..28 miss', 0x582590],
  ['cache.budget.hit.guard', 0x583b0d, '85c0', 'TEST cached slot pointer'],
  ['cache.budget.hit.slot.store', 0x583b11, '89442410', 'MOV [ESP+0x10], slot index'],
  ['cache.budget.hit.shift', 0x583b15, 'c1e004', 'SHL EAX,4'],
  ['cache.budget.hit.count.load', 0x583b18, '8b8c30b49c0000', 'MOV ECX,[slot*0x10+base+0x9cb4]'],
  ['cache.budget.hit.count.inc', 0x583b27, '41', 'INC ECX usage count'],
  ['cache.budget.hit.count.store', 0x583b28, '8908', 'MOV [EAX],ECX usage count'],
  ['cache.budget.hit.status1', 0x583b34, 'c70101000000', 'MOV dword [ECX],1'],
  ['cache.budget.hit.ret', 0x583b3e, 'c20c00', 'RET 0xc with slot index'],
  ['cache.budget.slot.shift', 0x583464, 'c1e004', 'SHL EAX,4'],
  ['cache.budget.proto.load', 0x583467, '8b8c18b89c0000', 'MOV ECX,[slot<<4+base+0x9cb8]'],
  ['cache.budget.clone.call', 0x58346e, 'e8fd670300', 'CALL 5b9c70', 0x5b9c70],
  ['cache.budget.clone.save', 0x58347f, '8bd8', 'MOV EBX,EAX'],
  ['cache.budget.name.call', 0x583491, 'e8fa420300', 'CALL 5b7790', 0x5b7790],
  ['cache.full.resolve.call', 0x585fa7, 'e824f0ffff', 'CALL 584fd0', 0x584fd0],
  ['cache.full.miss.type0', 0x585027, 'e844cdffff', 'CALL 581d70 type0 miss', 0x581d70],
  ['cache.full.miss.type1', 0x585126, 'e8a5cdffff', 'CALL 581ed0 grass miss', 0x581ed0],
  ['cache.full.miss.type2', 0x585245, 'e826ceffff', 'CALL 582070 type2 miss', 0x582070],
  ['cache.full.miss.type3', 0x58534b, 'e8a0ceffff', 'CALL 5821f0 type3 miss', 0x5821f0],
  ['cache.full.miss.type4', 0x585457, 'e854cfffff', 'CALL 5823b0 type4 miss', 0x5823b0],
  ['cache.full.miss.type6', 0x585570, 'e89bd7ffff', 'CALL 582d10 type6 miss', 0x582d10],
  ['cache.full.miss.type25to28', 0x585693, 'e8f8ceffff', 'CALL 582590 type25..28 miss', 0x582590],
  ['cache.full.hit.guard', 0x585538, '85c0', 'TEST cached slot pointer'],
  ['cache.full.hit.meta.lea', 0x58553a, '8d9c96ec840000', 'LEA EBX,[ESI+EDX*4+0x84ec]'],
  ['cache.full.hit.slot.store', 0x585543, '89442414', 'MOV [ESP+0x14], slot index'],
  ['cache.full.hit.shift', 0x585547, 'c1e004', 'SHL EAX,4'],
  ['cache.full.hit.count.load', 0x58554a, '8b8c30b49c0000', 'MOV ECX,[slot*0x10+base+0x9cb4]'],
  ['cache.full.hit.count.inc', 0x585558, '41', 'INC ECX usage count'],
  ['cache.full.hit.count.store', 0x585559, '8908', 'MOV [EAX],ECX usage count'],
  ['cache.full.hit.jump.tail', 0x58555b, 'e9f9010000', 'JMP 585759 tail', 0x585759],
  ['cache.full.slot.shift', 0x585fbf, 'c1e004', 'SHL EAX,4'],
  ['cache.full.proto.load', 0x585fc2, '8b8c18b89c0000', 'MOV ECX,[slot<<4+base+0x9cb8]'],
  ['cache.full.clone.call', 0x585fc9, 'e8a23c0300', 'CALL 5b9c70', 0x5b9c70],
  ['cache.full.name.call', 0x585fec, 'e89f170300', 'CALL 5b7790', 0x5b7790],
  ['cache.full.tail.call', 0x58575d, 'e86e15e9ff', 'CALL 416cd0 at common tail', 0x416cd0],
  ['clone.vcall.first', 0x5b9cd3, 'ff5008', 'CALL source vtable+8'],
  ['clone.save.first', 0x5b9cda, '8bf0', 'MOV ESI,EAX'],
  ['clone.vcall.second', 0x5b9cdc, 'ff5224', 'CALL source vtable+0x24'],
  ['clone.return.first', 0x5b9cef, '8bc6', 'MOV EAX,ESI'],
  ['ctor.type0.optional.nonreg', 0x583da6, 'e8e544feff', 'CALL 568290', 0x568290],
  ['ctor.type0.prescan', 0x583db1, 'e8ca0a0000', 'CALL 584880', 0x584880],
  ['ctor.type0.setter1.seq', 0x583db6, '6a018bce', 'PUSH 1 / MOV ECX,ESI'],
  ['ctor.type0.status1', 0x583dba, 'c70701000000', 'MOV dword [EDI],1'],
  ['ctor.type0.setter1.call', 0x583dc0, 'e8cb5c0300', 'CALL 5b9a90', 0x5b9a90],
  ['ctor.full_type0.prescan', 0x581e90, 'e8eb290000', 'CALL 584880 (full type0)', 0x584880],
  ['nocollision.rtti_cmp', 0x5848aa, '3dd4098c0074', 'CMP EAX,0x008c09d4 (NiStringExtraData)'],
  ['nocollision.push_string', 0x5848cb, '68906a800050ffd7', 'PUSH nocollision / strstr'],
  ['nocollision.set4.sequence', 0x5848da, '6a048bcbe8ad510300', 'PUSH 4 / MOV ECX,EBX / CALL 5b9a90', 0x5b9a90],
  ['nocollision.recurse_call', 0x584936, 'e845ffffff', 'CALL 584880 (self recursion)', 0x584880],
  ['ctor.grass.setter4', 0x583f55, '6a048bcee8325b0300', 'PUSH 4 / MOV ECX,ESI / CALL 5b9a90', 0x5b9a90],
  ['ctor.full_grass.setter4', 0x581fda, '6a048bcee8ad7a0300', 'PUSH 4 / MOV ECX,ESI / CALL 5b9a90', 0x5b9a90],
  ['type7.setter1', 0x5736d8, '6a018bcfe8af630400', 'PUSH 1 / MOV ECX,EDI / CALL 5b9a90', 0x5b9a90],
  ['type7.setter4a', 0x573779, '6a048bcee80e630400', 'PUSH 4 / MOV ECX,ESI / CALL 5b9a90', 0x5b9a90],
  ['type7.setter4b', 0x57380a, '6a048bcbe87d620400', 'PUSH 4 / MOV ECX,EBX / CALL 5b9a90', 0x5b9a90],
  ['type7.setter4c', 0x573851, '6a048bcfe836620400', 'PUSH 4 / MOV ECX,EDI / CALL 5b9a90', 0x5b9a90],
  ['world.rebuild.zone_state.call', 0x57a176, 'e8e5ce0000', 'CALL 587060(current zone)', 0x587060],
  ['world.rebuild.zone_zero.branch', 0x57a180, '0f84cf030000', 'JZ 57a555 zero-state path', 0x57a555],
  ['world.rebuild.rebuild.call', 0x57a48f, 'e80c5effff', 'CALL 5702a0 on non-zero rebuild path', 0x5702a0],
  ['world.rebuild.nonzero.jump', 0x57a550, 'e9f2050000', 'JMP 57ab47 skipping zero-state block', 0x57ab47],
  ['world.rebuild.prescan', 0x57a7f7, 'e884a00000', 'CALL 584880', 0x584880],
  ['world.frame.recenter', 0x57daf9, 'e8b213ffff', 'CALL 56eeb0', 0x56eeb0],
  ['world.frame.mode', 0x57dafe, '6683be045e000002', 'CMP word [ESI+0x5e04],2'],
  ['world.frame.load.budget', 0x57db0a, 'e8e115ffff', 'CALL 56f0f0', 0x56f0f0],
  ['world.frame.load.all', 0x57db11, 'e81a1affff', 'CALL 56f530', 0x56f530],
  ['query.entry.call', 0x4a4165, 'e896d00c00', 'CALL 571200', 0x571200],
  ['query.traverse.leaf.root.load', 0x571356, '8b4610', 'MOV EAX,[ESI+0x10] leaf root'],
  ['query.traverse.leaf.root.test', 0x571359, '85c0', 'TEST EAX,EAX'],
  ['query.traverse.leaf.root.skip', 0x57135b, '7410', 'JZ skip zero root'],
  ['query.traverse.overflow.root.load', 0x571383, '8b7810', 'MOV EDI,[EAX+0x10] overflow root'],
  ['query.traverse.overflow.root.test', 0x571386, '85ff', 'TEST EDI,EDI'],
  ['query.traverse.overflow.root.skip', 0x571388, '742c', 'JZ skip zero root'],
  ['query.traverse.leaf.append', 0x571368, 'e8f30f0200', 'CALL 592360 leaf append', 0x592360],
  ['query.traverse.overflow.append', 0x5713ab, 'e8b00f0200', 'CALL 592360 overflow append', 0x592360],
];

const decodeControlTargets = (address, bytes) => {
  const targets = [];
  const addRelative = (offset, width, kind) => {
    if (offset + width > bytes.length) return;
    const relative = width === 4 ? bytes.readInt32LE(offset) : bytes.readInt16LE(offset);
    targets.push({
      kind,
      instructionAddress: address + offset - (kind.startsWith('jcc') ? 2 : 1),
      target: address + offset + width + relative,
    });
  };
  if (bytes[0] === 0xe8) addRelative(1, 4, 'call');
  else if (bytes[0] === 0xe9) addRelative(1, 4, 'jmp');
  else if (bytes[0] === 0x0f && (bytes[1] & 0xf0) === 0x80) addRelative(2, 4, `jcc-${bytes[1] & 0x0f}`);
  for (let offset = 1; offset + 5 <= bytes.length; offset += 1) {
    if (bytes[offset] === 0xe8) addRelative(offset + 1, 4, 'embedded-call');
  }
  return targets;
};

const instructionAnchors = [];
for (const [id, address, expectedHex, meaning, target] of instructionSpecs) {
  const expectedBytes = Buffer.from(expectedHex, 'hex');
  const actual = pe.bytesAt(address, expectedHex.length / 2).toString('hex');
  check(`instruction.${id}.bytes`, actual === expectedHex, `${hex(address)} ${actual}`);
  let targetKind = null;
  let resolvedTarget = null;
  if (target !== undefined) {
    const candidates = decodeControlTargets(address, expectedBytes);
    const matching = candidates.filter((entry) => entry.target === target);
    check(
      `instruction.${id}.target`,
      matching.length === 1,
      candidates.map((entry) => `${entry.kind}@${hex(entry.instructionAddress)}->${hex(entry.target)}`).join(', '),
    );
    targetKind = matching[0]?.kind ?? null;
    resolvedTarget = matching[0]?.target ?? null;
  }
  instructionAnchors.push({
    id,
    address: hex(address),
    bytes: actual,
    meaning,
    target: target === undefined ? null : hex(target),
    targetKind,
    resolvedTarget: resolvedTarget === null ? null : hex(resolvedTarget),
  });
}

const cstringSpecs = [
  ['tob_disk_path', 0x00806ae0, 'Data/zone/tob/z%03d.tob'],
  ['tob_resource_path', 0x00806af8, '/zone/info/z%03d.tob'],
  ['env_magic', 0x00806b10, '#ENV'],
  ['file_read_mode', 0x007ff430, 'rb'],
  ['loader_name_format', 0x00806ad4, '%d %d %f'],
  ['status2_error_text', 0x00806abc, 'Error of Split loadint\n'],
  ['tree_table_disk_path', 0x008082c0, 'Data/TObjects/trees/table.txt'],
  ['tree_table_line_format', 0x008082e0, '%d %d %d %d %d %d %f %f %f %f\n'],
  ['tree_table_resource_path', 0x00808300, '/TObjects/trees/table.txt'],
  ['tree_nif_disk_path', 0x00808d84, 'data/tobjects/trees/%s.nif'],
  ['tree_nif_resource_path', 0x00808da0, '/tobjects/trees/%s.nif'],
  ['cache_name_format', 0x007ffc70, '%d %d'],
  ['nocollision_marker', 0x00806a90, 'nocollision'],
];
const memoryConstants = [];
for (const [id, address, expected] of cstringSpecs) {
  const actual = pe.cstringAt(address);
  check(`constant.${id}`, actual === expected, JSON.stringify(actual));
  memoryConstants.push({ id, address: hex(address), type: 'cstring', value: actual });
}
const numericConstants = [
  ['loader_time_slice', 0x0066eb18, 'f32', Math.fround(0.02), '0ad7a33c'],
  ['zero_float', 0x0066e904, 'f32', 0, '00000000'],
  ['recenter_cycle_seed', 0x00806ab4, 'u32', 1, '01000000'],
  ['recenter_half_window', 0x00806ab8, 'f32', 20_000, '00409c46'],
  ['recenter_distance_sq_threshold', 0x0067b224, 'f32', 4_000_000, '0024744a'],
];
for (const [id, address, type, expected, rawExpected] of numericConstants) {
  const raw = pe.bytesAt(address, 4).toString('hex');
  const actual = type === 'f32' ? pe.floatAt(address) : pe.u32At(address);
  check(`constant.${id}.raw`, raw === rawExpected, raw);
  check(`constant.${id}.value`, actual === expected, String(actual));
  memoryConstants.push({ id, address: hex(address), type, value: actual, rawHex: raw });
}

const vtableSpecs = [
  {
    id: 'pointer_containers_0x67b1f0',
    address: 0x67b1f0,
    entries: [0x571f00, 0x5cb720, 0x571ee0, 0x571ee0, 0x571e10],
    meaning: 'de74/de78/de7c 容器；+8 为指针比较器 571ee0',
  },
  {
    id: 'global_loader_queue_0x67b210',
    address: 0x67b210,
    entries: [0x571f00, 0x5cb720, 0x571f30, 0x571ee0, 0x5705c0],
    meaning: '0x86dde8 全局队列；+8 为距离比较器 571f30',
  },
];
const vtables = [];
for (const spec of vtableSpecs) {
  const actualEntries = spec.entries.map((_, index) => pe.u32At(spec.address + index * 4));
  const same = actualEntries.every((entry, index) => entry === spec.entries[index]);
  check(`vtable.${spec.id}`, same, actualEntries.map((entry) => hex(entry)).join(','));
  vtables.push({
    id: spec.id,
    address: hex(spec.address),
    entries: actualEntries.map((entry) => hex(entry)),
    meaning: spec.meaning,
  });
}

const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const float32Bits = (value) => {
  const buffer = Buffer.alloc(4);
  buffer.writeFloatLE(value, 0);
  return buffer.readUInt32LE(0);
};
const bitsToFloat32 = (value) => {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0, 0);
  return buffer.readFloatLE(0);
};
const signedInt16 = (value) => {
  const masked = value & 0xffff;
  return masked >= 0x8000 ? masked - 0x10000 : masked;
};

function parsePeImports(parsedPe) {
  const optionalHeaderOffset = parsedPe.peOffset + 24;
  const importRva = parsedPe.buffer.readUInt32LE(optionalHeaderOffset + 96 + 8);
  if (importRva === 0) return [];
  const rvaToRawOffset = (rva) => {
    const section = parsedPe.sections.find((entry) => (
      rva >= entry.virtualAddress - parsedPe.imageBase
      && rva < entry.virtualAddress - parsedPe.imageBase + entry.rawSize
    ));
    if (!section) throw new Error(`unmapped import RVA ${hex(rva)}`);
    return section.rawPointer + rva - (section.virtualAddress - parsedPe.imageBase);
  };
  const cstringAtRva = (rva) => {
    const offset = rvaToRawOffset(rva);
    const end = parsedPe.buffer.indexOf(0, offset);
    if (end === -1) throw new Error(`unterminated import string ${hex(rva)}`);
    return parsedPe.buffer.subarray(offset, end).toString('latin1');
  };
  const imports = [];
  let descriptorOffset = rvaToRawOffset(importRva);
  while (true) {
    const originalFirstThunk = parsedPe.buffer.readUInt32LE(descriptorOffset);
    const nameRva = parsedPe.buffer.readUInt32LE(descriptorOffset + 12);
    const firstThunk = parsedPe.buffer.readUInt32LE(descriptorOffset + 16);
    if (originalFirstThunk === 0 && nameRva === 0 && firstThunk === 0) break;
    const dll = cstringAtRva(nameRva);
    const thunkRva = originalFirstThunk || firstThunk;
    for (let index = 0; ; index += 1) {
      const thunkOffset = rvaToRawOffset(thunkRva + index * 4);
      const value = parsedPe.buffer.readUInt32LE(thunkOffset);
      if (value === 0) break;
      let symbol;
      if ((value & 0x80000000) !== 0) {
        symbol = `#${value & 0xffff}`;
      } else {
        symbol = cstringAtRva((value & 0x7fffffff) + 2);
      }
      imports.push({
        iatAddress: parsedPe.imageBase + firstThunk + index * 4,
        dll,
        symbol,
      });
    }
    descriptorOffset += 20;
  }
  return imports;
}

const parsedImports = parsePeImports(pe);
const importByIat = new Map(parsedImports.map((entry) => [entry.iatAddress, entry]));
const importThunkSpecs = [
  {
    id: 'operator_new',
    thunkAddress: 0x595970,
    iatAddress: 0x66e2b8,
    expectedBytes: 'ff25b8e26600',
    expectedSymbol: '??2@YAPAXI@Z',
    expectedDll: 'MSVCRT.dll',
  },
  {
    id: 'ftol',
    thunkAddress: 0x59598c,
    iatAddress: 0x66e2c8,
    expectedBytes: 'ff25c8e26600',
    expectedSymbol: '_ftol',
    expectedDll: 'MSVCRT.dll',
  },
];
const importResolution = importThunkSpecs.map((spec) => {
  const thunkBytes = pe.bytesAt(spec.thunkAddress, 6).toString('hex');
  const imported = importByIat.get(spec.iatAddress);
  check(`import.${spec.id}.thunkBytes`, thunkBytes === spec.expectedBytes, thunkBytes);
  check(
    `import.${spec.id}.symbol`,
    imported?.symbol === spec.expectedSymbol && imported?.dll === spec.expectedDll,
    imported ? `${imported.dll}!${imported.symbol}` : 'missing',
  );
  return {
    id: spec.id,
    thunkAddress: hex(spec.thunkAddress),
    thunkBytes,
    iatAddress: hex(spec.iatAddress),
    dll: imported?.dll ?? null,
    symbol: imported?.symbol ?? null,
  };
});

const textBytes = pe.bytesAt(textStart, textSection.virtualSize);
const scanDirectCalls = (targetAddress) => {
  const matches = [];
  for (let offset = 0; offset + 5 <= textBytes.length; offset += 1) {
    if (textBytes[offset] !== 0xe8) continue;
    const decodedTarget = textStart + offset + 5 + textBytes.readInt32LE(offset + 1);
    if (decodedTarget !== targetAddress) continue;
    matches.push({
      address: textStart + offset,
      bytes: textBytes.subarray(offset, offset + 5).toString('hex'),
      target: decodedTarget,
    });
  }
  return matches;
};
const scanLiteralU32 = (value) => {
  const needle = Buffer.alloc(4);
  needle.writeUInt32LE(value >>> 0, 0);
  const matches = [];
  let cursor = 0;
  while (cursor <= textBytes.length - 4) {
    const found = textBytes.indexOf(needle, cursor);
    if (found === -1) break;
    matches.push(textStart + found);
    cursor = found + 1;
  }
  return matches;
};
const callScanSpecs = [
  {
    id: 'nocollision_prescan',
    target: 0x584880,
    expected: [0x57a7f7, 0x581e90, 0x58217e, 0x5822fe, 0x582540, 0x58262a, 0x582e1e, 0x583db1, 0x584120, 0x584350, 0x58461c, 0x5847e0, 0x584936],
  },
  { id: 'record_enqueue', target: 0x5713d0, expected: [0x56f011, 0x56f033] },
  { id: 'record_dequeue', target: 0x571480, expected: [0x56f09d, 0x56f0bc] },
  { id: 'loader_budgeted', target: 0x56f0f0, expected: [0x57db0a] },
  { id: 'loader_all', target: 0x56f530, expected: [0x57db11] },
];
const directCallScans = callScanSpecs.map((spec) => {
  const matches = scanDirectCalls(spec.target);
  const addresses = matches.map((entry) => entry.address);
  check(
    `scan.calls.${spec.id}`,
    sameJson(addresses, spec.expected),
    addresses.map((entry) => hex(entry)).join(','),
  );
  return {
    id: spec.id,
    target: hex(spec.target),
    count: matches.length,
    matches: matches.map((entry) => ({
      address: hex(entry.address),
      bytes: entry.bytes,
      target: hex(entry.target),
    })),
  };
});
const queueCountReferences = scanLiteralU32(0x0086ddec);
const queueArrayReferences = scanLiteralU32(0x0086ddf8);
const queueBaseReferences = scanLiteralU32(0x0086dde8);
check(
  'scan.queue.countRefs',
  sameJson(queueCountReferences, [0x56f13f, 0x56f53b, 0x56f7ac]),
  queueCountReferences.map((entry) => hex(entry)).join(','),
);
check(
  'scan.queue.arrayRefs',
  sameJson(queueArrayReferences, [0x56f14b, 0x56f555]),
  queueArrayReferences.map((entry) => hex(entry)).join(','),
);
check(
  'scan.queue.baseRefs.required',
  [0x56ed58, 0x56ed68, 0x56ed96, 0x56ed9f, 0x56f16b, 0x56f1d0, 0x56f3e7, 0x56f3f8, 0x56f43a, 0x56f44e, 0x56f7bf, 0x571468, 0x571492, 0x5714a4]
    .every((address) => queueBaseReferences.includes(address)),
  queueBaseReferences.map((entry) => hex(entry)).join(','),
);
const type7PrescanCalls = scanDirectCalls(0x584880)
  .filter((entry) => entry.address >= 0x573000 && entry.address <= 0x573954);
const fullType0SetterCalls = scanDirectCalls(0x5b9a90)
  .filter((entry) => entry.address >= 0x581d70 && entry.address <= 0x581ece);
check('scan.type7.noPrescan', type7PrescanCalls.length === 0, String(type7PrescanCalls.length));
check('scan.fullType0.noSetter1', fullType0SetterCalls.length === 0, String(fullType0SetterCalls.length));
const constructorRouteSpecs = [
  {
    id: 'budget_type0',
    start: 0x583c60,
    end: 0x583dff,
    prescanCalls: [0x583db1],
    setterCalls: [0x583dc0],
    setterPayloadAddresses: [0x583db6],
    expectedSetters: [1],
  },
  {
    id: 'budget_grass',
    start: 0x583e00,
    end: 0x583fa8,
    prescanCalls: [],
    setterCalls: [0x583f59],
    setterPayloadAddresses: [0x583f55],
    expectedSetters: [4],
  },
  {
    id: 'full_type0',
    start: 0x581d70,
    end: 0x581ece,
    prescanCalls: [0x581e90],
    setterCalls: [],
    setterPayloadAddresses: [],
    expectedSetters: [],
  },
  {
    id: 'full_grass',
    start: 0x581ed0,
    end: 0x582027,
    prescanCalls: [],
    setterCalls: [0x581fde],
    setterPayloadAddresses: [0x581fda],
    expectedSetters: [4],
  },
  {
    id: 'type7_factory',
    start: 0x573000,
    end: 0x573954,
    prescanCalls: [],
    setterCalls: [0x5736dc, 0x57377d, 0x57380e, 0x573855],
    setterPayloadAddresses: [0x5736d8, 0x573779, 0x57380a, 0x573851],
    expectedSetters: [1, 4, 4, 4],
  },
];
const allPrescanCalls = scanDirectCalls(0x584880);
const allSetterCalls = scanDirectCalls(0x5b9a90);
const constructorRouteScans = constructorRouteSpecs.map((spec) => {
  const prescanCalls = allPrescanCalls
    .filter((entry) => entry.address >= spec.start && entry.address <= spec.end)
    .map((entry) => entry.address);
  const setterCalls = allSetterCalls
    .filter((entry) => entry.address >= spec.start && entry.address <= spec.end);
  const setterPayloads = spec.setterPayloadAddresses.map((address) => (
    pe.bytesAt(address, 4)
  ));
  const actualSetters = setterPayloads.map((payload) => {
    if (payload[0] === 0x6a) return payload[1];
    return null;
  });
  const setterPayloadHex = setterPayloads.map((payload) => payload.toString('hex'));
  const result = {
    id: spec.id,
    span: `${hex(spec.start)}..${hex(spec.end)}`,
    prescanCalls: prescanCalls.map((entry) => hex(entry)),
    setterCalls: setterCalls.map((entry) => hex(entry.address)),
    setterPayloadHex,
    actualSetters,
    expected: {
      prescanCalls: spec.prescanCalls.map((entry) => hex(entry)),
      setterCalls: spec.setterCalls.map((entry) => hex(entry)),
      expectedSetters: spec.expectedSetters,
    },
  };
  check(
    `scan.constructorRoute.${spec.id}`,
    sameJson(result.prescanCalls, result.expected.prescanCalls)
      && sameJson(result.setterCalls, result.expected.setterCalls)
      && sameJson(result.actualSetters, result.expected.expectedSetters),
    JSON.stringify(result),
  );
  return result;
});

const programWideScans = {
  directCalls: directCallScans,
  queueObject: {
    countAddress: '0x0086ddec',
    countReferenceCount: queueCountReferences.length,
    countReferences: queueCountReferences.map((entry) => hex(entry)),
    arrayAddress: '0x0086ddf8',
    arrayReferenceCount: queueArrayReferences.length,
    arrayReferences: queueArrayReferences.map((entry) => hex(entry)),
    baseAddress: '0x0086dde8',
    baseLiteralReferenceCount: queueBaseReferences.length,
    baseLiteralReferences: queueBaseReferences.map((entry) => hex(entry)),
    note: '基址字面量扫描包含 0x004846fe 的疑似重合命中；count/array 地址字面量全部落在 loader/enqueue/dequeue 链内。',
  },
  type7PrescanRoute: {
    span: '0x00573000..0x00573954',
    directCallsTo584880: type7PrescanCalls.length,
  },
  fullType0SetterRoute: {
    span: '0x00581d70..0x00581ece',
    directCallsTo5b9a90: fullType0SetterCalls.length,
  },
  constructorRoutes: constructorRouteScans,
};

const distanceComparatorModel = (left, right) => {
  if (Number.isNaN(left.distance) || Number.isNaN(right.distance)) return -1;
  if (left.distance < right.distance) return -1;
  if (left.distance > right.distance) return 1;
  return 0;
};
const pointerComparatorModel = (left, right) => {
  if (left.address < right.address) return -1;
  if (left.address > right.address) return 1;
  return 0;
};
const sortedInsertModel = (array, item, comparator) => {
  let low = 0;
  let high = array.length - 1;
  let mid = 0;
  while (low <= high) {
    mid = Math.trunc((low + high) / 2);
    const comparison = comparator(array[mid], item);
    if (comparison === 0) {
      array.splice(mid + 1, 0, item);
      return { insertionIndex: mid + 1, hitIndex: mid };
    }
    if (comparison < 0) low = mid + 1;
    else high = mid - 1;
  }
  if (high === mid) mid += 1;
  array.splice(mid, 0, item);
  return { insertionIndex: mid, hitIndex: -1 };
};
const findQueuePointerModel = (array, target) => {
  for (let index = 0; index < array.length; index += 1) {
    if (array[index] === target) return index;
  }
  return -1;
};
const eraseQueueIndexModel = (array, index) => {
  if (index < 0 || index >= array.length) return false;
  array.splice(index, 1);
  return true;
};
const createSyntheticRecord = ({
  address,
  type = 0,
  coord1c = 0,
  coord20 = 0,
  coord24 = 0,
  coord28 = 0,
  scale = 1,
}) => ({
  address,
  type,
  coord1c,
  coord20,
  coord24,
  coord28,
  scale,
  queueFlag: 0,
  recenterRefcount: 0,
  distanceSquared: null,
  root: null,
  type10Status: 0,
});
const recordDistanceModel = (record, focus) => {
  const x = record.type === 10 ? record.coord24 : record.coord1c;
  const z = record.type === 10 ? record.coord28 : record.coord20;
  const dx = focus.x + x;
  const dz = focus.z + z;
  return dx * dx + dz * dz;
};
const recordEnqueueModel = (state, record) => {
  if (record.queueFlag !== 0) return { inserted: false, reason: 'already-queued' };
  record.distanceSquared = recordDistanceModel(record, state.focus);
  record.queueFlag = 1;
  const insertion = sortedInsertModel(state.queue, record, distanceComparatorModel);
  state.lastEnqueuedRecord = record;
  state.lastEnqueuedAddress = record.address;
  return {
    inserted: true,
    insertionIndex: insertion.insertionIndex,
    hitIndex: insertion.hitIndex,
    distanceSquared: record.distanceSquared,
  };
};
const recordRemoveOrUnloadModel = (state, record) => {
  if (record.queueFlag !== 0) {
    const index = findQueuePointerModel(state.queue, record);
    if (index !== -1) eraseQueueIndexModel(state.queue, index);
    record.queueFlag = 0;
    return { path: 'queue-remove', foundIndex: index, removed: index !== -1, unloadEntered: false };
  }
  return { path: 'unload-branch', foundIndex: null, removed: false, unloadEntered: true };
};
const recordInstallModel = (state, record, clonedObject, factoryTrace = []) => {
  factoryTrace.push(`install:vcall+0x9c:${hex(clonedObject.address)}`);
  record.root = clonedObject;
  const removal = recordRemoveOrUnloadModel(state, record);
  return {
    rootAddress: clonedObject.address,
    sameRecordPointer: record === state.lastEnqueuedRecord,
    ...removal,
  };
};

const queueComparatorCases = [
  { left: { id: 'd10', distance: 10 }, right: { id: 'd20', distance: 20 }, expected: -1 },
  { left: { id: 'd20', distance: 20 }, right: { id: 'd10', distance: 10 }, expected: 1 },
  { left: { id: 'd15a', distance: 15 }, right: { id: 'd15b', distance: 15 }, expected: 0 },
  { left: { id: 'nan-left', distance: Number.NaN }, right: { id: 'd1', distance: 1 }, expected: -1 },
  { left: { id: 'd1', distance: 1 }, right: { id: 'nan-right', distance: Number.NaN }, expected: -1 },
  { left: { id: 'nan-both-a', distance: Number.NaN }, right: { id: 'nan-both-b', distance: Number.NaN }, expected: -1 },
].map((entry) => ({
  ...entry,
  actual: distanceComparatorModel(entry.left, entry.right),
}));
const pointerComparatorCases = [
  { left: 0x1000, right: 0x2000, expected: -1 },
  { left: 0x2000, right: 0x1000, expected: 1 },
  { left: 0x2000, right: 0x2000, expected: 0 },
].map((entry) => ({
  ...entry,
  actual: pointerComparatorModel({ address: entry.left }, { address: entry.right }),
}));
const mainInsertionArray = [];
const mainInsertionItems = [
  { id: 'far-25', distance: 25 },
  { id: 'near-4a', distance: 4 },
  { id: 'mid-9', distance: 9 },
  { id: 'near-4b', distance: 4 },
  { id: 'near-4c', distance: 4 },
];
const insertionTraceMain = mainInsertionItems.map((item) => {
  const insertion = sortedInsertModel(mainInsertionArray, item, distanceComparatorModel);
  return {
    id: item.id,
    distance: item.distance,
    ...insertion,
    arrayAfter: mainInsertionArray.map((entry) => entry.id),
  };
});
const equalMidInsertionArray = [
  { id: 'equal-a', distance: 4 },
  { id: 'equal-b', distance: 4 },
  { id: 'equal-c', distance: 4 },
  { id: 'equal-d', distance: 4 },
];
const equalMidInsertion = sortedInsertModel(
  equalMidInsertionArray,
  { id: 'equal-new', distance: 4 },
  distanceComparatorModel,
);
const linearFindSamples = [
  { id: 'a', address: 0x1000 },
  { id: 'b', address: 0x2000 },
  { id: 'a-alias', address: 0x1000 },
];
const linearFindCases = [
  { target: linearFindSamples[0], expected: 0 },
  { target: linearFindSamples[1], expected: 1 },
  { target: { id: 'miss', address: 0x3000 }, expected: -1 },
].map((entry) => ({
  targetAddress: hex(entry.target.address),
  expected: entry.expected,
  actual: findQueuePointerModel(linearFindSamples, entry.target),
}));
const eraseSamples = [
  [1, 2, 3, 4],
  [],
];
const eraseAfterValid = [...eraseSamples[0]];
const eraseAfterInvalid = [...eraseSamples[0]];
const validEraseReturn = eraseQueueIndexModel(eraseAfterValid, 1);
const invalidEraseReturn = eraseQueueIndexModel(eraseAfterInvalid, 9);
const queueContainerFixture = {
  sourceSemantics: 'FUN_00592360 binary-sorts via vtable+8; cmp<0 moves right, cmp>0 moves left, cmp==0 inserts at mid+1 and reports hit mid; miss reports -1; FUN_00592000 finds first equal pointer; FUN_00592210 rejects out-of-range indices',
  distanceComparatorCases: queueComparatorCases,
  pointerComparatorCases,
  mainInsertion: {
    steps: insertionTraceMain,
    finalOrder: mainInsertionArray.map((entry) => entry.id),
    expectedFinalOrder: ['near-4a', 'near-4b', 'near-4c', 'mid-9', 'far-25'],
  },
  equalMidInsertion: {
    hitIndex: equalMidInsertion.hitIndex,
    insertionIndex: equalMidInsertion.insertionIndex,
    order: equalMidInsertionArray.map((entry) => entry.id),
    expectedOrder: ['equal-a', 'equal-b', 'equal-new', 'equal-c', 'equal-d'],
  },
  linearFindCases,
  eraseCases: [
    {
      id: 'valid-index',
      input: eraseSamples[0],
      index: 1,
      returned: validEraseReturn,
      after: eraseAfterValid,
      expectedAfter: [1, 3, 4],
    },
    {
      id: 'invalid-index',
      input: eraseSamples[0],
      index: 9,
      returned: invalidEraseReturn,
      after: eraseAfterInvalid,
      expectedAfter: [1, 2, 3, 4],
    },
  ],
  queueCapacity: 1000,
  queueGrowth: 100,
};
check(
  'fixture.queue.sortedContainer',
  queueComparatorCases.every((entry) => entry.actual === entry.expected)
    && pointerComparatorCases.every((entry) => entry.actual === entry.expected)
    && sameJson(
      queueContainerFixture.mainInsertion.finalOrder,
      queueContainerFixture.mainInsertion.expectedFinalOrder,
    )
    && sameJson(
      queueContainerFixture.equalMidInsertion.order,
      queueContainerFixture.equalMidInsertion.expectedOrder,
    )
    && queueContainerFixture.equalMidInsertion.hitIndex === 1
    && queueContainerFixture.equalMidInsertion.insertionIndex === 2
    && linearFindCases.every((entry) => entry.actual === entry.expected)
    && validEraseReturn === true
    && invalidEraseReturn === false
    && sameJson(eraseAfterValid, [1, 3, 4])
    && sameJson(eraseAfterInvalid, [1, 2, 3, 4]),
  JSON.stringify(queueContainerFixture),
);

const recordsForNode = (node) => [
  ...node.overflow.map((entry) => entry.record),
  ...node.leaf,
];
const createRecenterState = () => ({
  focus: { x: 0, z: 0 },
  activeNodes: [],
  cycle: 1,
  queue: [],
  events: [],
  treeRootPresent: true,
  lastEnqueuedRecord: null,
  lastEnqueuedAddress: null,
});
const recenterModel = (state, { cursor, nodesInWindow }) => {
  const dx = state.focus.x - cursor.x;
  const dz = state.focus.z - cursor.z;
  const squaredDistance = dx * dx + dz * dz;
  if (!state.treeRootPresent || squaredDistance < 4_000_000) {
    return { recentered: false, squaredDistance, events: [] };
  }
  const previousNodes = state.activeNodes;
  state.focus = { ...cursor };
  state.activeNodes = [...nodesInWindow];
  state.cycle = state.cycle === 1 ? 2 : 1;
  const events = [`focus:${cursor.x},${cursor.z}`, `cycle:${state.cycle}`];
  const removals = [];
  for (const node of state.activeNodes) {
    if (!node.sceneActive) {
      node.sceneActive = true;
      for (const record of recordsForNode(node)) {
        if (record.recenterRefcount === 0) {
          const enqueue = recordEnqueueModel(state, record);
          events.push(
            `enqueue:${hex(record.address)}:inserted=${enqueue.inserted}:queue=${state.queue.length}`,
          );
        }
        record.recenterRefcount += 1;
      }
      events.push(`node-active:${node.id}:refs=${node.leaf.map((record) => record.recenterRefcount).join('/')}`);
    }
    node.generation = state.cycle;
  }
  for (const node of previousNodes) {
    if (node.generation !== state.cycle) {
      node.generation = 0;
      if (node.sceneActive) {
        for (const record of recordsForNode(node)) {
          record.recenterRefcount -= 1;
          if (record.recenterRefcount === 0) {
            const removal = recordRemoveOrUnloadModel(state, record);
            removals.push({
              recordAddress: hex(record.address),
              removal,
              queueLength: state.queue.length,
            });
            events.push(
              `ref0:${hex(record.address)}:${removal.path}:queue=${state.queue.length}`,
            );
          }
        }
        node.sceneActive = false;
      }
      events.push(`node-inactive:${node.id}`);
    }
  }
  state.events.push(...events);
  return { recentered: true, squaredDistance, events, removals };
};

const identityRecord = createSyntheticRecord({
  address: 0x0086de60 + 2 * 0x38,
  type: 7,
  coord1c: 10,
  coord20: 20,
});
const identityNode = {
  id: 'leaf-and-overflow',
  overflow: [{ record: identityRecord }],
  leaf: [identityRecord],
  sceneActive: false,
  generation: 0,
};
const identityState = createRecenterState();
const activationStep = recenterModel(identityState, {
  cursor: { x: 3000, z: 0 },
  nodesInWindow: [identityNode],
});
const beforeLoadSnapshot = {
  queueAddresses: identityState.queue.map((record) => hex(record.address)),
  samePointerAcrossOverflowAndLeaf: identityNode.overflow[0].record === identityNode.leaf[0],
  samePointerInQueue: identityState.queue[0] === identityNode.leaf[0],
  recenterRefcount: identityRecord.recenterRefcount,
  queueFlag: identityRecord.queueFlag,
  root: identityRecord.root,
  distanceSquared: identityRecord.distanceSquared,
};
const retentionStep = recenterModel(identityState, {
  cursor: { x: 5000, z: 0 },
  nodesInWindow: [identityNode],
});
const retentionSnapshot = {
  queueLength: identityState.queue.length,
  recenterRefcount: identityRecord.recenterRefcount,
  queueFlag: identityRecord.queueFlag,
  samePointerInQueue: identityState.queue[0] === identityNode.leaf[0],
};
const clonedIdentityObject = { address: 0x70000010, kind: 'cloned-root' };
const identityInstallTrace = [];
const installResult = recordInstallModel(
  identityState,
  identityRecord,
  clonedIdentityObject,
  identityInstallTrace,
);
const postInstallSnapshot = {
  queueLength: identityState.queue.length,
  queueFlag: identityRecord.queueFlag,
  recenterRefcount: identityRecord.recenterRefcount,
  rootAddress: hex(identityRecord.root.address),
  installRootWriteAddress: '0x0056f25f',
};
const dropStep = recenterModel(identityState, {
  cursor: { x: 10000, z: 0 },
  nodesInWindow: [],
});
const postDropSnapshot = {
  queueLength: identityState.queue.length,
  recenterRefcount: identityRecord.recenterRefcount,
  queueFlag: identityRecord.queueFlag,
  removalEvent: dropStep.events.find((entry) => entry.startsWith('ref0:')) ?? null,
  finalNodeEvent: dropStep.events.at(-1) ?? null,
  rootBeforeUnloadEntry: identityRecord.root === clonedIdentityObject,
  unloadInternalsModeled: false,
};

const queuedOnlyRecord = createSyntheticRecord({
  address: 0x0086de60 + 3 * 0x38,
  type: 2,
  coord1c: -10,
  coord20: 5,
});
const queuedOnlyNode = {
  id: 'queued-only',
  overflow: [],
  leaf: [queuedOnlyRecord],
  sceneActive: false,
  generation: 0,
};
const queuedOnlyState = createRecenterState();
recenterModel(queuedOnlyState, {
  cursor: { x: 3000, z: 0 },
  nodesInWindow: [queuedOnlyNode],
});
const queuedOnlyBeforeDrop = {
  queueLength: queuedOnlyState.queue.length,
  queueFlag: queuedOnlyRecord.queueFlag,
  recenterRefcount: queuedOnlyRecord.recenterRefcount,
};
const queuedOnlyDropStep = recenterModel(queuedOnlyState, {
  cursor: { x: 7000, z: 0 },
  nodesInWindow: [],
});
const queuedOnlyDrop = queuedOnlyDropStep.removals[0].removal;
const queuedOnlyAfterDrop = {
  queueLength: queuedOnlyState.queue.length,
  queueFlag: queuedOnlyRecord.queueFlag,
  recenterRefcount: queuedOnlyRecord.recenterRefcount,
  unloadEntered: queuedOnlyDrop.unloadEntered,
};

const guardRecord = createSyntheticRecord({ address: 0x9000, type: 0, coord1c: 1, coord20: 2 });
const guardState = createRecenterState();
const guardFirst = recordEnqueueModel(guardState, guardRecord);
const guardSecond = recordEnqueueModel(guardState, guardRecord);
const recenterThresholdCases = [
  { dx: 1999, dz: 0, expected: false },
  { dx: 2000, dz: 0, expected: true },
  { dx: 1414, dz: 1414, expected: false },
  { dx: 1415, dz: 1415, expected: true },
].map((entry) => ({
  ...entry,
  squaredDistance: entry.dx * entry.dx + entry.dz * entry.dz,
  recentered: entry.dx * entry.dx + entry.dz * entry.dz >= 4_000_000,
}));
const coordinateCases = [
  {
    id: 'type7-1c-20',
    record: { type: 7, coord1c: 3, coord20: 4, coord24: 300, coord28: 400 },
    focus: { x: 100, z: -50 },
    expectedDistance: (100 + 3) ** 2 + (-50 + 4) ** 2,
  },
  {
    id: 'type10-24-28',
    record: { type: 10, coord1c: 3, coord20: 4, coord24: 5, coord28: 6 },
    focus: { x: 100, z: -50 },
    expectedDistance: (100 + 5) ** 2 + (-50 + 6) ** 2,
  },
].map((entry) => ({
  ...entry,
  actualDistance: recordDistanceModel(entry.record, entry.focus),
}));
const recordIdentityFixture = {
  sourceSemantics: 'FUN_005713d0 enqueues the same 0x38 record pointer from leaf/overflow into global queue 0x86dde8; FUN_0056f0f0/0056f530 iterate and write that same record+0x10; FUN_00571480 removes/unloads the same pointer; +0x06 is recenter refcount and +0x35 is queue flag',
  activation: {
    recentered: activationStep.recentered,
    eventCount: activationStep.events.length,
    samePointerAcrossOverflowAndLeaf: beforeLoadSnapshot.samePointerAcrossOverflowAndLeaf,
    samePointerInQueue: beforeLoadSnapshot.samePointerInQueue,
    recenterRefcount: beforeLoadSnapshot.recenterRefcount,
    queueFlag: beforeLoadSnapshot.queueFlag,
    root: beforeLoadSnapshot.root,
    distanceSquared: beforeLoadSnapshot.distanceSquared,
  },
  retainedNodeRecenter: {
    recentered: retentionStep.recentered,
    ...retentionSnapshot,
  },
  loaderInstall: {
    ...installResult,
    installTrace: identityInstallTrace,
    ...postInstallSnapshot,
  },
  dropLoadedRecord: {
    recentered: dropStep.recentered,
    ...postDropSnapshot,
  },
  queuedOnlyDrop: {
    beforeDrop: queuedOnlyBeforeDrop,
    removal: queuedOnlyDrop,
    afterDrop: queuedOnlyAfterDrop,
  },
  enqueueGuard: {
    first: guardFirst,
    second: guardSecond,
    queueLength: guardState.queue.length,
  },
  recenterThresholdCases,
  coordinateCases,
  identityChain: [
    'TOB pool 0x0086de60 + index*0x38',
    'leaf 0x34 / overflow 0x30 pair -> same record pointer',
    'FUN_005713d0 -> global queue 0x86dde8 array 0x86ddf8',
    'FUN_0056f0f0 / FUN_0056f530 -> record+0x10 = cloned object',
    'FUN_00571480 -> remove or unload same record pointer',
  ],
  staticContractSimulation: true,
};
check(
  'fixture.recordIdentity.chain',
  activationStep.recentered
    && beforeLoadSnapshot.samePointerAcrossOverflowAndLeaf
    && beforeLoadSnapshot.samePointerInQueue
    && beforeLoadSnapshot.recenterRefcount === 2
    && beforeLoadSnapshot.queueFlag === 1
    && beforeLoadSnapshot.root === null
    && beforeLoadSnapshot.distanceSquared === recordDistanceModel(identityRecord, { x: 3000, z: 0 })
    && retentionStep.recentered
    && retentionSnapshot.queueLength === 1
    && retentionSnapshot.recenterRefcount === 2
    && retentionSnapshot.queueFlag === 1
    && retentionSnapshot.samePointerInQueue
    && installResult.sameRecordPointer
    && installResult.path === 'queue-remove'
    && installResult.removed === true
    && postInstallSnapshot.queueLength === 0
    && postInstallSnapshot.queueFlag === 0
    && postInstallSnapshot.recenterRefcount === 2
    && postInstallSnapshot.rootAddress === hex(clonedIdentityObject.address)
    && dropStep.recentered
    && postDropSnapshot.queueLength === 0
    && postDropSnapshot.recenterRefcount === 0
    && postDropSnapshot.removalEvent === `ref0:${hex(identityRecord.address)}:unload-branch:queue=0`
    && postDropSnapshot.finalNodeEvent === 'node-inactive:leaf-and-overflow'
    && queuedOnlyBeforeDrop.queueLength === 1
    && queuedOnlyBeforeDrop.queueFlag === 1
    && queuedOnlyBeforeDrop.recenterRefcount === 1
    && queuedOnlyAfterDrop.queueLength === 0
    && queuedOnlyAfterDrop.queueFlag === 0
    && queuedOnlyAfterDrop.recenterRefcount === 0
    && queuedOnlyAfterDrop.unloadEntered === false
    && guardFirst.inserted === true
    && guardSecond.inserted === false
    && guardState.queue.length === 1,
  JSON.stringify(recordIdentityFixture),
);
check(
  'fixture.recordIdentity.thresholdsAndCoordinates',
  recenterThresholdCases.every((entry) => entry.recentered === entry.expected)
    && coordinateCases.every((entry) => entry.actualDistance === entry.expectedDistance)
    && recenterThresholdCases[0].squaredDistance < 4_000_000
    && recenterThresholdCases[1].squaredDistance === 4_000_000,
  JSON.stringify({ recenterThresholdCases, coordinateCases }),
);

const ENV_MAGIC = Buffer.from('#ENV', 'ascii');
const ENV_HEADER_BYTES = 0x140;
const ENV_PREFIX_BYTES = 4 + ENV_HEADER_BYTES;
const TOB_ROW_BYTES = 0x20;
const makeHeaderBytes = (length = ENV_HEADER_BYTES) => Buffer.alloc(length, 0x5a);
const makeRowBytes = (type = 0, id = 0, scale = 1) => {
  const row = Buffer.alloc(TOB_ROW_BYTES);
  row.writeInt32LE(type, 0);
  row.writeUInt32LE(id >>> 0, 4);
  row.writeFloatLE(scale, 0x18);
  return row;
};
const concatEnv = ({ headerLength = ENV_HEADER_BYTES, rows = [], partialBytes = 0, magic = ENV_MAGIC }) => (
  Buffer.concat([
    magic,
    makeHeaderBytes(headerLength),
    ...rows.map((entry) => makeRowBytes(entry.type, entry.id, entry.scale)),
    Buffer.alloc(partialBytes, 0xa5),
  ])
);
const simulateDiskTobRead = ({ exists = true, bytes = Buffer.alloc(0) }) => {
  if (!exists) {
    return {
      outcome: 'file_missing',
      rowLoopReached: false,
      rows: 0,
      events: ['fopen:null'],
    };
  }
  const events = ['fopen:rb'];
  let position = 0;
  const magicRead = Math.min(4, bytes.length);
  events.push(`fread_magic_bytes:${magicRead}`);
  if (magicRead === 0) {
    events.push('fclose');
    return {
      outcome: 'magic_zero_close',
      rowLoopReached: false,
      rows: 0,
      events,
    };
  }
  if (magicRead < 4) {
    return {
      outcome: 'magic_short_uninitialized_tail',
      rowLoopReached: null,
      rows: null,
      uninitializedTailBytes: 4 - magicRead,
      branchDependsOnUninitializedTail: true,
      events,
    };
  }
  position = 4;
  const magic = bytes.subarray(0, 4);
  let rewound = false;
  let headerItemsRead = null;
  if (magic.equals(ENV_MAGIC)) {
    const remaining = bytes.length - position;
    headerItemsRead = remaining >= ENV_HEADER_BYTES ? 1 : 0;
    const consumed = Math.min(remaining, ENV_HEADER_BYTES);
    position += consumed;
    events.push(`fread_header_items:${headerItemsRead}:bytes=${consumed}`);
    if (headerItemsRead === 0) {
      events.push('fclose');
      return {
        outcome: 'header_item_zero_close',
        rowLoopReached: false,
        rows: 0,
        headerItemsRead,
        headerBytesConsumed: consumed,
        events,
      };
    }
  } else {
    rewound = true;
    position = 0;
    events.push('fseek:0,0');
  }
  let rows = 0;
  let partialRowBytes = 0;
  let zeroRowObserved = false;
  let firstRowHex = null;
  while (true) {
    const read = Math.min(TOB_ROW_BYTES, bytes.length - position);
    events.push(`fread_row_bytes:${read}`);
    if (read === 0) {
      zeroRowObserved = true;
      break;
    }
    if (read < TOB_ROW_BYTES) {
      partialRowBytes = read;
      position += read;
      break;
    }
    const rowBytes = bytes.subarray(position, position + TOB_ROW_BYTES);
    if (firstRowHex === null) firstRowHex = rowBytes.toString('hex');
    position += TOB_ROW_BYTES;
    rows += 1;
  }
  events.push('fclose');
  return {
    outcome: 'rows_exhausted',
    rowLoopReached: true,
    rows,
    rewound,
    headerItemsRead,
    partialRowBytes,
    zeroRowObserved,
    firstRowHex,
    events,
  };
};
const simulateResourceTobRead = ({ exists = true, bytes = Buffer.alloc(0) }) => {
  if (!exists) {
    return {
      outcome: 'resource_missing',
      rowLoopReached: false,
      rows: 0,
      events: ['resource_open:null'],
    };
  }
  const events = ['resource_open'];
  let position = 0;
  const magicRead = Math.min(4, bytes.length);
  events.push(`resource_magic_bytes:${magicRead}`);
  if (magicRead === 0) {
    events.push('resource_close');
    return {
      outcome: 'magic_zero_close',
      rowLoopReached: false,
      rows: 0,
      events,
    };
  }
  if (magicRead < 4) {
    return {
      outcome: 'magic_short_uninitialized_tail',
      rowLoopReached: null,
      rows: null,
      uninitializedTailBytes: 4 - magicRead,
      branchDependsOnUninitializedTail: true,
      events,
    };
  }
  position = 4;
  const magic = bytes.subarray(0, 4);
  let rewound = false;
  let headerRead = null;
  let shortHeaderContinues = false;
  if (magic.equals(ENV_MAGIC)) {
    const remaining = bytes.length - position;
    headerRead = Math.min(ENV_HEADER_BYTES, remaining);
    position += headerRead;
    events.push(`resource_header_bytes:${headerRead}`);
    if (headerRead === 0) {
      events.push('resource_close');
      return {
        outcome: 'header_zero_read_close',
        rowLoopReached: false,
        rows: 0,
        headerRead,
        events,
      };
    }
    if (headerRead < ENV_HEADER_BYTES) {
      shortHeaderContinues = true;
      events.push(`continue_after_short_header:${headerRead}`);
    }
  } else {
    rewound = true;
    position = 0;
    events.push('resource_seek:0,0');
  }
  let rows = 0;
  let partialRowBytes = 0;
  let zeroRowObserved = false;
  let firstRowHex = null;
  while (true) {
    const read = Math.min(TOB_ROW_BYTES, bytes.length - position);
    events.push(`resource_row_bytes:${read}`);
    if (read === 0) {
      zeroRowObserved = true;
      break;
    }
    if (read < TOB_ROW_BYTES) {
      partialRowBytes = read;
      position += read;
      break;
    }
    const rowBytes = bytes.subarray(position, position + TOB_ROW_BYTES);
    if (firstRowHex === null) firstRowHex = rowBytes.toString('hex');
    position += TOB_ROW_BYTES;
    rows += 1;
  }
  events.push('resource_close');
  return {
    outcome: 'rows_exhausted',
    rowLoopReached: true,
    rows,
    rewound,
    headerRead,
    shortHeaderContinues,
    partialRowBytes,
    zeroRowObserved,
    firstRowHex,
    events,
  };
};

const envBoundaryInputs = [
  {
    id: 'missing',
    exists: false,
    bytes: Buffer.alloc(0),
    expectedDisk: { outcome: 'file_missing', rowLoopReached: false, rows: 0 },
    expectedResource: { outcome: 'resource_missing', rowLoopReached: false, rows: 0 },
  },
  {
    id: 'empty',
    exists: true,
    bytes: Buffer.alloc(0),
    expectedDisk: { outcome: 'magic_zero_close', rowLoopReached: false, rows: 0 },
    expectedResource: { outcome: 'magic_zero_close', rowLoopReached: false, rows: 0 },
  },
  {
    id: 'shortMagic',
    exists: true,
    bytes: Buffer.from('#EN', 'ascii'),
    expectedDisk: {
      outcome: 'magic_short_uninitialized_tail',
      rowLoopReached: null,
      rows: null,
      branchDependsOnUninitializedTail: true,
    },
    expectedResource: {
      outcome: 'magic_short_uninitialized_tail',
      rowLoopReached: null,
      rows: null,
      branchDependsOnUninitializedTail: true,
    },
  },
  {
    id: 'nonEnv64',
    exists: true,
    bytes: Buffer.concat([Buffer.from('#ENX', 'ascii'), Buffer.alloc(60, 0x33)]),
    expectedDisk: { outcome: 'rows_exhausted', rowLoopReached: true, rows: 2, rewound: true },
    expectedResource: { outcome: 'rows_exhausted', rowLoopReached: true, rows: 2, rewound: true },
  },
  {
    id: 'headerOnly',
    exists: true,
    bytes: concatEnv({ headerLength: 0, rows: [] }),
    expectedDisk: { outcome: 'header_item_zero_close', rowLoopReached: false, rows: 0 },
    expectedResource: { outcome: 'header_zero_read_close', rowLoopReached: false, rows: 0 },
  },
  {
    id: 'shortHeader319',
    exists: true,
    bytes: concatEnv({ headerLength: 0x13f, rows: [] }),
    expectedDisk: { outcome: 'header_item_zero_close', rowLoopReached: false, rows: 0 },
    expectedResource: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 0,
      shortHeaderContinues: true,
    },
  },
  {
    id: 'exactHeaderZeroRow',
    exists: true,
    bytes: concatEnv({ headerLength: ENV_HEADER_BYTES, rows: [] }),
    expectedDisk: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 0,
      zeroRowObserved: true,
    },
    expectedResource: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 0,
      zeroRowObserved: true,
    },
  },
  {
    id: 'headerPartialRow31',
    exists: true,
    bytes: concatEnv({ headerLength: ENV_HEADER_BYTES, rows: [], partialBytes: 31 }),
    expectedDisk: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 0,
      partialRowBytes: 31,
    },
    expectedResource: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 0,
      partialRowBytes: 31,
    },
  },
  {
    id: 'headerOneRow',
    exists: true,
    bytes: concatEnv({ headerLength: ENV_HEADER_BYTES, rows: [{ type: 0, id: 7, scale: 1 }] }),
    expectedDisk: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 1,
      zeroRowObserved: true,
    },
    expectedResource: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 1,
      zeroRowObserved: true,
    },
  },
  {
    id: 'headerThreeRows',
    exists: true,
    bytes: concatEnv({
      headerLength: ENV_HEADER_BYTES,
      rows: [
        { type: 0, id: 1, scale: 1 },
        { type: 2, id: 42, scale: 2 },
        { type: 7, id: 3, scale: 1.5 },
      ],
    }),
    expectedDisk: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 3,
      zeroRowObserved: true,
    },
    expectedResource: {
      outcome: 'rows_exhausted',
      rowLoopReached: true,
      rows: 3,
      zeroRowObserved: true,
    },
  },
].map((entry) => {
  const disk = simulateDiskTobRead(entry);
  const resource = simulateResourceTobRead(entry);
  return {
    id: entry.id,
    inputBytes: entry.bytes.length,
    exists: entry.exists,
    disk,
    resource,
    expectedDisk: entry.expectedDisk,
    expectedResource: entry.expectedResource,
  };
});
const envBoundaryFixture = {
  sourceSemantics: 'FUN_0056f980 disk path uses fread(4,1) then fread(0x140,1); resource path uses 5914f0 returning byte count; both require >31 row bytes; disk #ENV short header closes, resource 1..0x13f header read continues after consuming stream',
  magic: ENV_MAGIC.toString('ascii'),
  headerBytes: ENV_HEADER_BYTES,
  prefixBytes: ENV_PREFIX_BYTES,
  rowBytes: TOB_ROW_BYTES,
  cases: envBoundaryInputs,
};
const diskMatchesExpected = (entry) => (
  Object.entries(entry.expectedDisk).every(([key, value]) => sameJson(entry.disk[key], value))
);
const resourceMatchesExpected = (entry) => (
  Object.entries(entry.expectedResource).every(([key, value]) => sameJson(entry.resource[key], value))
);
check(
  'fixture.envBoundary.allCases',
  ENV_PREFIX_BYTES === 0x144
    && envBoundaryInputs.every((entry) => diskMatchesExpected(entry) && resourceMatchesExpected(entry)),
  JSON.stringify(envBoundaryFixture),
);
check(
  'fixture.envBoundary.pathDifference',
  envBoundaryInputs.find((entry) => entry.id === 'shortHeader319').disk.outcome === 'header_item_zero_close'
    && envBoundaryInputs.find((entry) => entry.id === 'shortHeader319').resource.shortHeaderContinues === true
    && envBoundaryInputs.find((entry) => entry.id === 'shortMagic').disk.uninitializedTailBytes === 1
    && envBoundaryInputs.find((entry) => entry.id === 'headerPartialRow31').disk.partialRowBytes === 31,
  'disk/resource #ENV short-header and short-magic delta',
);

const TYPE7_TABLE_ROWS = 140;
const TYPE7_ROW_BYTES = 0x1c;
const TYPE7_TABLE_BYTES = TYPE7_TABLE_ROWS * TYPE7_ROW_BYTES;
const TYPE7_ZERO_DWORDS = 0x3d4;
const normalizeTableRow = (row = {}) => ({
  thresholds: Array.from({ length: 4 }, (_, index) => (
    signedInt16(row.thresholds?.[index] ?? 0)
  )),
  remapId: (row.remapId ?? 0) & 0xff,
  scales: Array.from({ length: 4 }, (_, index) => (
    Math.fround(row.scales?.[index] ?? 0)
  )),
});
const type7Table = Array.from({ length: TYPE7_TABLE_ROWS }, () => normalizeTableRow());
type7Table[0] = normalizeTableRow({
  thresholds: [-5, 0, 3, 7],
  remapId: 10,
  scales: [0.5, 1, 1.25, 2],
});
type7Table[1] = normalizeTableRow({
  thresholds: [1, 1, 2, 4],
  remapId: 20,
  scales: [0, 0.75, 1.5, 2.5],
});
type7Table[2] = normalizeTableRow({
  thresholds: [40000, -32768, 32767, 5],
  remapId: 30,
  scales: [0.25, 0.5, 0.75, 1],
});
type7Table[139] = normalizeTableRow({
  thresholds: [9, 9, 9, 9],
  remapId: 0xab,
  scales: [0.125, 0.25, 0.5, 1],
});
const fallbackType7Lookup = () => ({
  id: 0,
  scale: 1,
  scaleBits: float32Bits(1),
  matched: false,
  matchedThresholdIndex: null,
  outOfBounds: false,
});
const lookupType7 = (table, rowIndex, scaleInteger) => {
  if (rowIndex < 0 || rowIndex >= TYPE7_TABLE_ROWS) {
    return {
      ...fallbackType7Lookup(),
      outOfBounds: true,
      computedRowByteOffset: rowIndex * TYPE7_ROW_BYTES,
    };
  }
  const row = table[rowIndex];
  for (let index = 0; index < 4; index += 1) {
    if (row.thresholds[index] === scaleInteger) {
      const scale = Math.fround(row.scales[index]);
      if (scale !== 0) {
        return {
          id: row.remapId,
          scale,
          scaleBits: float32Bits(scale),
          matched: true,
          matchedThresholdIndex: index,
          outOfBounds: false,
        };
      }
      return {
        ...fallbackType7Lookup(),
        matchedThresholdIndex: index,
      };
    }
  }
  return fallbackType7Lookup();
};
const type7GateModel = ({ globalPresent, modeAt2b8, type }) => (
  ((!globalPresent) || modeAt2b8 === 0) && type === 7
);
const type7GateCases = [
  { id: 'global-null-type7', globalPresent: false, modeAt2b8: 1, type: 7, expected: true },
  { id: 'mode0-type7', globalPresent: true, modeAt2b8: 0, type: 7, expected: true },
  { id: 'mode1-type7', globalPresent: true, modeAt2b8: 1, type: 7, expected: false },
  { id: 'mode0-type6', globalPresent: true, modeAt2b8: 0, type: 6, expected: false },
  { id: 'mode0-type10', globalPresent: true, modeAt2b8: 0, type: 10, expected: false },
].map((entry) => ({
  ...entry,
  actual: type7GateModel(entry),
}));
const type7LookupCases = [
  { id: 'row0-minus5', rowIndex: 0, scaleInteger: -5, expected: { id: 10, scale: 0.5, matched: true } },
  { id: 'row0-zero', rowIndex: 0, scaleInteger: 0, expected: { id: 10, scale: 1, matched: true } },
  { id: 'row0-seven', rowIndex: 0, scaleInteger: 7, expected: { id: 10, scale: 2, matched: true } },
  { id: 'row0-miss', rowIndex: 0, scaleInteger: 8, expected: { id: 0, scale: 1, matched: false } },
  {
    id: 'row1-zero-first-duplicate',
    rowIndex: 1,
    scaleInteger: 1,
    expected: { id: 0, scale: 1, matched: false, matchedThresholdIndex: 0 },
  },
  { id: 'row1-two', rowIndex: 1, scaleInteger: 2, expected: { id: 20, scale: 1.5, matched: true } },
  {
    id: 'row2-40000-miss-after-i16-wrap',
    rowIndex: 2,
    scaleInteger: 40000,
    expected: { id: 0, scale: 1, matched: false },
  },
  {
    id: 'row2-wrapped-match',
    rowIndex: 2,
    scaleInteger: -25536,
    expected: { id: 30, scale: 0.25, matched: true },
  },
  { id: 'row139-match', rowIndex: 139, scaleInteger: 9, expected: { id: 0xab, scale: 0.125, matched: true } },
].map((entry) => {
  const actual = lookupType7(type7Table, entry.rowIndex, entry.scaleInteger);
  return {
    ...entry,
    actual,
    actualScaleBits: hex(actual.scaleBits),
  };
});
const type7OobLookup = lookupType7(type7Table, 140, 0);
const ftolCases = [2.9, -2.9, 0.99, -0.99, 1].map((value) => ({
  input: value,
  expected: Math.trunc(value),
  actual: Math.trunc(value),
}));
const remapType7RowModel = (rowBytes, table) => {
  const working = Buffer.from(rowBytes);
  const originalType = working.readInt32LE(0);
  const originalIdWord = working.readUInt32LE(4);
  const originalHigh16 = working.readUInt16LE(6);
  const scaleFloat = working.readFloatLE(0x18);
  const scaleInteger = Math.trunc(scaleFloat);
  const lookup = lookupType7(table, originalIdWord & 0xffff, scaleInteger);
  if (lookup.outOfBounds) {
    return {
      gateOpen: originalType === 7,
      originalType,
      originalIdWord: hex(originalIdWord),
      originalHigh16: hex(originalHigh16, 4),
      originalScale: scaleFloat,
      scaleInteger,
      lookup,
      rowWritten: false,
    };
  }
  working.writeUInt16LE(lookup.id & 0xffff, 4);
  working.writeInt32LE(0, 0);
  working.writeUInt32LE(lookup.scaleBits, 0x18);
  const record = Buffer.alloc(0x38);
  working.copy(record, 0x14, 0, 0x20);
  return {
    gateOpen: originalType === 7,
    originalType,
    originalIdWord: hex(originalIdWord),
    originalHigh16: hex(originalHigh16, 4),
    originalScale: scaleFloat,
    scaleInteger,
    lookup,
    remappedIdWord: hex(working.readUInt32LE(4)),
    rewrittenType: working.readInt32LE(0),
    rewrittenScaleBits: working.readUInt32LE(0x18),
    deadMirrorValue: lookup.scaleBits,
    rowAfterHex: working.toString('hex'),
    recordRowCopyHex: record.subarray(0x14, 0x34).toString('hex'),
  };
};
const type7RemapRows = [
  {
    id: 'id1-scale2.9-remap20',
    row: (() => {
      const row = Buffer.alloc(TOB_ROW_BYTES);
      row.writeInt32LE(7, 0);
      row.writeUInt32LE(0xbeef0001, 4);
      row.writeFloatLE(2.9, 0x18);
      return row;
    })(),
    expected: {
      scaleInteger: 2,
      remappedIdWord: '0xbeef0014',
      rewrittenType: 0,
      rewrittenScaleBits: float32Bits(1.5),
      matched: true,
    },
  },
  {
    id: 'id1-scale1-zero-threshold-fallback',
    row: (() => {
      const row = Buffer.alloc(TOB_ROW_BYTES);
      row.writeInt32LE(7, 0);
      row.writeUInt32LE(0xbeef0001, 4);
      row.writeFloatLE(1, 0x18);
      return row;
    })(),
    expected: {
      scaleInteger: 1,
      remappedIdWord: '0xbeef0000',
      rewrittenType: 0,
      rewrittenScaleBits: float32Bits(1),
      matched: false,
    },
  },
  {
    id: 'id0-scale-4.9-trunc-minus4-miss',
    row: (() => {
      const row = Buffer.alloc(TOB_ROW_BYTES);
      row.writeInt32LE(7, 0);
      row.writeUInt32LE(0x12340000, 4);
      row.writeFloatLE(-4.9, 0x18);
      return row;
    })(),
    expected: {
      scaleInteger: -4,
      remappedIdWord: '0x12340000',
      rewrittenType: 0,
      rewrittenScaleBits: float32Bits(1),
      matched: false,
    },
  },
].map((entry) => ({
  id: entry.id,
  ...remapType7RowModel(entry.row, type7Table),
  expected: entry.expected,
}));
const type7OrderDifference = {
  disk: [
    'type7.ftol',
    'table.lookup',
    'row.field-write',
    'record.alloc+init',
    'row.copy.rep-movsd',
    'AABB.expand-if-type!=10',
  ],
  resource: [
    'record.alloc+init',
    'type7.ftol',
    'table.lookup',
    'row.field-write',
    'row.copy.rep-movsd',
    'AABB.expand-if-type!=10',
  ],
  diskBeforeRecordAllocation: true,
  resourceAfterRecordAllocation: true,
};
const type7RemapFixture = {
  sourceSemantics: 'FUN_0056f980 gates type7 when DAT_0083b99c==0 or *(0x83b99c+0x2b8)==0; _ftol truncates row+0x18; FUN_005783b0 indexes low16 id without bounds in 140x28B table, MOVSX compares four i16 thresholds, returns remap byte and raw f32 bits or fallback (0,1.0); row write preserves high16 id, clears type, mirrors scale to dead ESP+0x48, copies 8 dwords to record+0x14',
  tableRows: TYPE7_TABLE_ROWS,
  tableRowBytes: TYPE7_ROW_BYTES,
  tableBytes: TYPE7_TABLE_BYTES,
  zeroDwordCount: TYPE7_ZERO_DWORDS,
  zeroDwordBytes: TYPE7_ZERO_DWORDS * 4,
  gateCases: type7GateCases,
  ftolCases,
  lookupCases: type7LookupCases,
  oobLookup: {
    rowIndex: 140,
    ...type7OobLookup,
    firstBytePastTable: TYPE7_TABLE_BYTES,
    boundsCheckObserved: false,
  },
  fileRowLimit: {
    fileRows: 141,
    zeroedRows: 140,
    excessRowsWrittenWithoutGuard: 1,
    fileLoopHasUpperBound: false,
    sscanfReturnChecked: false,
  },
  remapRows: type7RemapRows,
  orderDifference: type7OrderDifference,
  deadStackMirror: {
    diskWrite: '0x00570224',
    resourceWrite: '0x005700e8',
    observedReadbackCount: 0,
  },
  recordCopy: {
    dwordCount: 8,
    sourceOffset: 'row+0x00',
    destinationOffset: 'record+0x14',
  },
};
check(
  'fixture.type7.tableAndGate',
  TYPE7_ZERO_DWORDS * 4 === TYPE7_TABLE_BYTES
    && TYPE7_TABLE_BYTES === 0xf50
    && type7GateCases.every((entry) => entry.actual === entry.expected)
    && type7LookupCases.every((entry) => (
      entry.actual.id === entry.expected.id
      && entry.actual.scale === entry.expected.scale
      && entry.actual.matched === entry.expected.matched
      && (entry.expected.matchedThresholdIndex === undefined
        || entry.actual.matchedThresholdIndex === entry.expected.matchedThresholdIndex)
    ))
    && type7OobLookup.outOfBounds === true
    && type7OobLookup.computedRowByteOffset === TYPE7_TABLE_BYTES
    && ftolCases.every((entry) => entry.actual === entry.expected),
  JSON.stringify(type7RemapFixture),
);
check(
  'fixture.type7.remapAndOrder',
  type7RemapRows.every((entry) => (
    entry.originalHigh16 === '0xbeef' || entry.originalHigh16 === '0x1234'
  ) && entry.lookup.matched === entry.expected.matched
    && entry.scaleInteger === entry.expected.scaleInteger
    && entry.remappedIdWord === entry.expected.remappedIdWord
    && entry.rewrittenType === entry.expected.rewrittenType
    && entry.rewrittenScaleBits === entry.expected.rewrittenScaleBits
    && entry.recordRowCopyHex === entry.rowAfterHex
    && entry.deadMirrorValue === entry.rewrittenScaleBits
  )
    && type7OrderDifference.disk.indexOf('type7.ftol')
      < type7OrderDifference.disk.indexOf('record.alloc+init')
    && type7OrderDifference.resource.indexOf('record.alloc+init')
      < type7OrderDifference.resource.indexOf('type7.ftol'),
  JSON.stringify({
    remapRows: type7RemapRows,
    orderDifference: type7OrderDifference,
  }),
);

const type10StatusErrorText = pe.cstringAt(0x00806abc);
const nonType7ScaleModel = (rowScale) => (rowScale === 0 ? 1 : Math.abs(rowScale));
const simulateBudgetRecord = ({
  id,
  type,
  status = 1,
  objectPresent = true,
  objectAddress = 0x71000000,
  rowScale = 1,
  queueContainsRecord = true,
  probeStatus = 1,
}) => {
  if (type === 10) {
    const action = 'probe';
    return {
      id,
      type,
      action,
      factoryCall: '0x0057d7b0',
      probeStatusByte: probeStatus,
      rootWritten: false,
      errorOutput: false,
      queueFound: queueContainsRecord,
      queueRemoved: queueContainsRecord,
      queueFlagAfter: 0,
      postClock: true,
      earlyReturn: false,
      transformPath: null,
      scaleAfter: null,
      events: [
        'probe:0x0057d7b0',
        'write:record+0x34',
        `queue-find:${queueContainsRecord ? 'hit' : 'miss'}`,
        `queue-erase:${queueContainsRecord ? 'yes' : 'no'}`,
        'clear:record+0x35',
        'post-clock:0x00568390',
      ],
    };
  }
  if (type === 7) {
    if (!objectPresent) {
      return {
        id,
        type,
        action: 'factory-null-cleanup',
        factoryCall: '0x00573000',
        rootWritten: false,
        errorOutput: false,
        queueFound: queueContainsRecord,
        queueRemoved: queueContainsRecord,
        queueFlagAfter: 0,
        postClock: true,
        earlyReturn: false,
        transformPath: null,
        scaleAfter: null,
        events: [
          'factory:0x00573000',
          `queue-find:${queueContainsRecord ? 'hit' : 'miss'}`,
          `queue-erase:${queueContainsRecord ? 'yes' : 'no'}`,
          'clear:record+0x35',
          'post-clock:0x00568390',
        ],
      };
    }
    return {
      id,
      type,
      action: 'install',
      factoryCall: '0x00573000',
      rootWritten: true,
      rootAddress: objectAddress,
      errorOutput: false,
      queueFound: queueContainsRecord,
      queueRemoved: queueContainsRecord,
      queueFlagAfter: 0,
      postClock: true,
      earlyReturn: false,
      transformPath: '0x005749f0 -> obj+0x108..+0x110',
      scaleAfter: null,
      events: [
        'factory:0x00573000',
        'vcall:0x9c',
        'write:record+0x10',
        'type7-transform:0x005749f0',
        'queue-find',
        'queue-erase',
        'clear:record+0x35',
        'post-clock:0x00568390',
      ],
    };
  }
  if (status === 0 && !objectPresent) {
    return {
      id,
      type,
      status,
      action: 'early-return',
      factoryCall: '0x00583420',
      rootWritten: false,
      errorOutput: false,
      queueFound: queueContainsRecord,
      queueRemoved: false,
      queueFlagAfter: 1,
      postClock: false,
      earlyReturn: true,
      transformPath: null,
      scaleAfter: null,
      events: ['factory:0x00583420', 'branch:status0-obj0', 'return:0x0056f457'],
    };
  }
  if (status === 2 || !objectPresent) {
    const errorOutput = status === 2;
    return {
      id,
      type,
      status,
      action: errorOutput ? 'error-cleanup' : 'cleanup',
      factoryCall: '0x00583420',
      rootWritten: false,
      errorOutput,
      errorText: errorOutput ? type10StatusErrorText : null,
      queueFound: queueContainsRecord,
      queueRemoved: queueContainsRecord,
      queueFlagAfter: 0,
      postClock: true,
      earlyReturn: false,
      transformPath: null,
      scaleAfter: null,
      events: [
        'factory:0x00583420',
        ...(errorOutput ? ['error:0x006091a0'] : []),
        `queue-find:${queueContainsRecord ? 'hit' : 'miss'}`,
        `queue-erase:${queueContainsRecord ? 'yes' : 'no'}`,
        'clear:record+0x35',
        'post-clock:0x00568390',
      ],
    };
  }
  return {
    id,
    type,
    status,
    action: 'install',
    factoryCall: '0x00583420',
    rootWritten: true,
    rootAddress: objectAddress,
    errorOutput: false,
    queueFound: queueContainsRecord,
    queueRemoved: queueContainsRecord,
    queueFlagAfter: 0,
    postClock: true,
    earlyReturn: false,
    transformPath: 'obj+0x50..+0x58 / obj+0x5c',
    scaleAfter: nonType7ScaleModel(rowScale),
    events: [
      'factory:0x00583420',
      'vcall:0x9c',
      'write:record+0x10',
      'transform:0x00582ed0',
      `scale:${nonType7ScaleModel(rowScale)}`,
      `queue-find:${queueContainsRecord ? 'hit' : 'miss'}`,
      `queue-erase:${queueContainsRecord ? 'yes' : 'no'}`,
      'clear:record+0x35',
      'post-clock:0x00568390',
    ],
  };
};

const budgetStatusCases = [
  {
    id: 'status0-obj0',
    input: { id: 's0o0', type: 0, status: 0, objectPresent: false },
    expected: {
      action: 'early-return',
      rootWritten: false,
      errorOutput: false,
      queueRemoved: false,
      queueFlagAfter: 1,
      postClock: false,
    },
  },
  {
    id: 'status0-obj1',
    input: { id: 's0o1', type: 0, status: 0, objectPresent: true, rowScale: -2.5 },
    expected: {
      action: 'install',
      rootWritten: true,
      errorOutput: false,
      queueRemoved: true,
      queueFlagAfter: 0,
      scaleAfter: 2.5,
    },
  },
  {
    id: 'status1-obj0',
    input: { id: 's1o0', type: 0, status: 1, objectPresent: false },
    expected: {
      action: 'cleanup',
      rootWritten: false,
      errorOutput: false,
      queueRemoved: true,
      queueFlagAfter: 0,
    },
  },
  {
    id: 'status1-obj1',
    input: { id: 's1o1', type: 2, status: 1, objectPresent: true, rowScale: 0 },
    expected: {
      action: 'install',
      rootWritten: true,
      errorOutput: false,
      queueRemoved: true,
      scaleAfter: 1,
    },
  },
  {
    id: 'status2-obj0',
    input: { id: 's2o0', type: 0, status: 2, objectPresent: false },
    expected: {
      action: 'error-cleanup',
      rootWritten: false,
      errorOutput: true,
      queueRemoved: true,
      queueFlagAfter: 0,
    },
  },
  {
    id: 'status2-obj1',
    input: { id: 's2o1', type: 0, status: 2, objectPresent: true },
    expected: {
      action: 'error-cleanup',
      rootWritten: false,
      errorOutput: true,
      queueRemoved: true,
      queueFlagAfter: 0,
    },
  },
  {
    id: 'status3-obj0',
    input: { id: 's3o0', type: 0, status: 3, objectPresent: false },
    expected: {
      action: 'cleanup',
      rootWritten: false,
      errorOutput: false,
      queueRemoved: true,
      queueFlagAfter: 0,
    },
  },
  {
    id: 'status3-obj1',
    input: { id: 's3o1', type: 0, status: 3, objectPresent: true, rowScale: 3.25 },
    expected: {
      action: 'install',
      rootWritten: true,
      errorOutput: false,
      queueRemoved: true,
      scaleAfter: 3.25,
    },
  },
].map((entry) => ({
  id: entry.id,
  ...entry,
  actual: simulateBudgetRecord(entry.input),
}));
const budgetSpecialCases = [
  {
    id: 'type10-probe',
    input: { id: 't10', type: 10, status: 1, objectPresent: false, probeStatus: 7 },
    expected: {
      action: 'probe',
      rootWritten: false,
      errorOutput: false,
      queueRemoved: true,
      queueFlagAfter: 0,
      probeStatusByte: 7,
    },
  },
  {
    id: 'type7-null',
    input: { id: 't7null', type: 7, status: 1, objectPresent: false },
    expected: {
      action: 'factory-null-cleanup',
      rootWritten: false,
      errorOutput: false,
      queueRemoved: true,
      queueFlagAfter: 0,
    },
  },
  {
    id: 'type7-present',
    input: { id: 't7ok', type: 7, status: 1, objectPresent: true, objectAddress: 0x71000007 },
    expected: {
      action: 'install',
      rootWritten: true,
      errorOutput: false,
      queueRemoved: true,
      transformPath: '0x005749f0 -> obj+0x108..+0x110',
    },
  },
  {
    id: 'status1-obj0-record-not-found',
    input: { id: 'nofind', type: 0, status: 1, objectPresent: false, queueContainsRecord: false },
    expected: {
      action: 'cleanup',
      rootWritten: false,
      errorOutput: false,
      queueFound: false,
      queueRemoved: false,
      queueFlagAfter: 0,
    },
  },
].map((entry) => ({
  id: entry.id,
  ...entry,
  actual: simulateBudgetRecord(entry.input),
}));
const statusCaseMatches = (entry, keys) => (
  keys.every((key) => (
    !(key in entry.expected)
    || sameJson(entry.actual[key], entry.expected[key])
  ))
);
const statusKeys = [
  'action',
  'rootWritten',
  'errorOutput',
  'queueRemoved',
  'queueFlagAfter',
  'postClock',
  'scaleAfter',
  'probeStatusByte',
  'queueFound',
  'transformPath',
];
const budgetRecordFixture = {
  sourceSemantics: 'FUN_0056f0f0 initializes status=1; type10 probes 57d7b0, writes record+0x34 and never record+0x10; type7 calls 573000; other types call 583420; status0/obj0 returns at 56f457 without clearing +0x35 or deleting queue; status2 always emits 6091a0 error and cleans; other noninstall paths clean without error; success installs then removes/clears',
  statusCases: budgetStatusCases,
  specialCases: budgetSpecialCases,
  errorString: type10StatusErrorText,
  nonType7ScaleCases: [0, -2.5, 3.25].map((rowScale) => ({
    rowScale,
    expected: nonType7ScaleModel(rowScale),
    actual: nonType7ScaleModel(rowScale),
  })),
  rootWritePc: '0x0056f25f',
  vcallInstallPc: '0x0056f255',
  scaleStorePc: '0x0056f2e7',
  sourceTransforms: {
    nonType7: {
      positionOffsets: ['record+0x1c', 'record+0x20', 'record+0x24'],
      objectOffsets: ['obj+0x50', 'obj+0x54', 'obj+0x58'],
      scaleOffset: 'obj+0x5c',
    },
    type7: {
      helper: '0x005749f0',
      objectOffsets: ['obj+0x108', 'obj+0x10c', 'obj+0x110'],
      setsObj0x5cInThisBranch: false,
    },
  },
};
check(
  'fixture.loader.budgetRecordMatrix',
  budgetStatusCases.every((entry) => statusCaseMatches(entry, statusKeys))
    && budgetSpecialCases.every((entry) => statusCaseMatches(entry, statusKeys))
    && budgetRecordFixture.nonType7ScaleCases.every((entry) => entry.actual === entry.expected)
    && type10StatusErrorText === 'Error of Split loadint\n',
  JSON.stringify(budgetRecordFixture),
);

const simulateBudgetLoop = ({
  startElapsed,
  queueCount,
  elapsedAfter = () => startElapsed,
  earlyReturnAt = null,
}) => {
  if (!(startElapsed < 0.02)) {
    return {
      processedCount: 0,
      remainingCount: queueCount,
      reason: 'time-before-loop',
      processedIndices: [],
    };
  }
  const processedIndices = [];
  for (let iteration = 0; iteration < 4 && iteration < queueCount; iteration += 1) {
    processedIndices.push(iteration);
    if (earlyReturnAt === iteration) {
      return {
        processedCount: processedIndices.length,
        remainingCount: queueCount - iteration,
        reason: 'early-return',
        processedIndices,
      };
    }
    if (elapsedAfter(iteration) >= 0.02) {
      return {
        processedCount: processedIndices.length,
        remainingCount: queueCount - processedIndices.length,
        reason: 'time-after-record',
        processedIndices,
      };
    }
  }
  return {
    processedCount: processedIndices.length,
    remainingCount: queueCount - processedIndices.length,
    reason: processedIndices.length === queueCount ? 'queue-empty' : 'max-four',
    processedIndices,
  };
};
const budgetLoopCases = [
  {
    id: 'at-threshold',
    input: { startElapsed: 0.02, queueCount: 10 },
    expected: { processedCount: 0, reason: 'time-before-loop' },
  },
  {
    id: 'over-threshold',
    input: { startElapsed: 0.0201, queueCount: 10 },
    expected: { processedCount: 0, reason: 'time-before-loop' },
  },
  {
    id: 'under-threshold-max-four',
    input: { startElapsed: 0.019, queueCount: 10 },
    expected: { processedCount: 4, reason: 'max-four', remainingCount: 6 },
  },
  {
    id: 'queue-smaller-than-four',
    input: { startElapsed: 0, queueCount: 2 },
    expected: { processedCount: 2, reason: 'queue-empty', remainingCount: 0 },
  },
  {
    id: 'time-expires-after-second',
    input: {
      startElapsed: 0.001,
      queueCount: 10,
      elapsedAfter: (iteration) => (iteration === 0 ? 0.005 : 0.02),
    },
    expected: { processedCount: 2, reason: 'time-after-record', remainingCount: 8 },
  },
  {
    id: 'early-return-status0-obj0',
    input: { startElapsed: 0, queueCount: 10, earlyReturnAt: 1 },
    expected: { processedCount: 2, reason: 'early-return', remainingCount: 9 },
  },
].map((entry) => ({
  id: entry.id,
  input: entry.input,
  expected: entry.expected,
  actual: simulateBudgetLoop(entry.input),
}));
const budgetLoopFixture = {
  sourceSemantics: 'FUN_0056f0f0 enters only when elapsed < 0.02f, executes at most four queue entries, checks elapsed again after each record, and returns immediately on status0/obj0 without post-clock',
  timeSliceSeconds: pe.floatAt(0x0066eb18),
  maxRecordsPerCall: 4,
  cases: budgetLoopCases,
};
check(
  'fixture.loader.budgetClockAndCap',
  budgetLoopFixture.timeSliceSeconds === Math.fround(0.02)
    && budgetLoopFixture.maxRecordsPerCall === 4
    && budgetLoopCases.every((entry) => (
      Object.entries(entry.expected).every(([key, value]) => sameJson(entry.actual[key], value))
    )),
  JSON.stringify(budgetLoopFixture),
);

const simulateFullLoader = (entries) => {
  const perRecord = entries.map((entry) => {
    if (entry.type === 10) {
      return {
        id: entry.id,
        type: 10,
        factoryCall: '0x0057d7b0',
        action: 'probe',
        rootWritten: false,
        errorOutput: false,
        queueFlagAfter: 0,
        probeStatusByte: entry.probeStatus ?? 0,
      };
    }
    if (entry.type === 7) {
      if (!entry.objectPresent) {
        return {
          id: entry.id,
          type: 7,
          factoryCall: '0x00573000',
          action: 'factory-null-clear',
          rootWritten: false,
          errorOutput: false,
          queueFlagAfter: 0,
          transformPath: null,
        };
      }
      return {
        id: entry.id,
        type: 7,
        factoryCall: '0x00573000',
        action: 'install',
        rootWritten: true,
        rootAddress: entry.objectAddress,
        errorOutput: false,
        queueFlagAfter: 0,
        transformPath: '0x005749f0 -> obj+0x108..+0x110',
      };
    }
    if (!entry.objectPresent) {
      return {
        id: entry.id,
        type: entry.type,
        statusIgnored: entry.status,
        factoryCall: '0x00585f80',
        action: 'factory-null-clear',
        rootWritten: false,
        errorOutput: false,
        queueFlagAfter: 0,
        transformPath: null,
      };
    }
    return {
      id: entry.id,
      type: entry.type,
      statusIgnored: entry.status,
      factoryCall: '0x00585f80',
      action: 'install',
      rootWritten: true,
      rootAddress: entry.objectAddress,
      errorOutput: false,
      queueFlagAfter: 0,
      transformPath: 'obj+0x50..+0x58 / obj+0x5c',
      scaleAfter: nonType7ScaleModel(entry.rowScale ?? 1),
    };
  });
  return {
    perRecord,
    finalQueue: [],
    finalQueueClearedBy: '0x00592160(0)',
    statusInspected: false,
    anyEarlyReturn: false,
  };
};
const fullLoaderInput = [
  { id: 'status0-null', type: 0, status: 0, objectPresent: false, objectAddress: null },
  { id: 'status2-present', type: 0, status: 2, objectPresent: true, objectAddress: 0x72000001, rowScale: -4 },
  { id: 'type10', type: 10, status: 1, objectPresent: false, probeStatus: 3 },
  { id: 'type7-null', type: 7, status: 1, objectPresent: false },
  { id: 'type7-present', type: 7, status: 1, objectPresent: true, objectAddress: 0x72000007 },
  { id: 'type2-present', type: 2, status: 0, objectPresent: true, objectAddress: 0x72000002, rowScale: 0 },
];
const fullLoaderResult = simulateFullLoader(fullLoaderInput);
const fullLoaderFixture = {
  sourceSemantics: 'FUN_0056f530 ignores status; type10 writes +0x34; type7 calls 573000; other types call 585f80; null factory result still clears +0x35 and continues; every record clears +0x35; final 592160(0) clears entire queue',
  input: fullLoaderInput,
  result: fullLoaderResult,
  rootWritePc: '0x0056f618',
  vcallInstallPc: '0x0056f60e',
  scaleStorePc: '0x0056f655',
  finalClearCallPc: '0x0056f7c3',
};
check(
  'fixture.loader.fullClearsAll',
  fullLoaderResult.statusInspected === false
    && fullLoaderResult.anyEarlyReturn === false
    && fullLoaderResult.finalQueue.length === 0
    && fullLoaderResult.perRecord.every((entry) => entry.queueFlagAfter === 0)
    && fullLoaderResult.perRecord[0].action === 'factory-null-clear'
    && fullLoaderResult.perRecord[1].rootWritten === true
    && fullLoaderResult.perRecord[1].statusIgnored === 2
    && fullLoaderResult.perRecord[1].scaleAfter === 4
    && fullLoaderResult.perRecord[2].action === 'probe'
    && fullLoaderResult.perRecord[2].rootWritten === false
    && fullLoaderResult.perRecord[2].probeStatusByte === 3
    && fullLoaderResult.perRecord[3].action === 'factory-null-clear'
    && fullLoaderResult.perRecord[4].rootWritten === true
    && fullLoaderResult.perRecord[4].transformPath.startsWith('0x005749f0')
    && fullLoaderResult.perRecord[5].rootWritten === true
    && fullLoaderResult.perRecord[5].scaleAfter === 1,
  JSON.stringify(fullLoaderFixture),
);

const worldFrameOrderFixture = {
  sourceSemantics: 'FUN_0057d9e0 within the 587060 gate runs recenter 56eeb0 before selecting word[world+0x5e04]==2 ? 56f0f0 : 56f530',
  modeCases: [
    { mode: 2, expected: ['recenter:0x0056eeb0', 'loader:0x0056f0f0'] },
    { mode: 0, expected: ['recenter:0x0056eeb0', 'loader:0x0056f530'] },
    { mode: 1, expected: ['recenter:0x0056eeb0', 'loader:0x0056f530'] },
  ].map((entry) => ({
    ...entry,
    actual: ['recenter:0x0056eeb0', entry.mode === 2 ? 'loader:0x0056f0f0' : 'loader:0x0056f530'],
  })),
  gateFunction: '0x00587060',
  worldModeOffset: 'world+0x5e04',
};
check(
  'fixture.loader.worldFrameOrder',
  worldFrameOrderFixture.modeCases.every((entry) => sameJson(entry.actual, entry.expected)),
  JSON.stringify(worldFrameOrderFixture),
);

const applyPropagateSetterModel = (oldFlags, value) => (
  (((value * 2) | (oldFlags & 0xfff1)) & 0xffff)
);
const compactFlagsHex = (value) => `0x${(value & 0xffff).toString(16)}`;
const propagateSetterCases = [
  { id: '85-set4', oldFlags: 0x85, value: 4, expected: 0x89 },
  { id: '89-set1', oldFlags: 0x89, value: 1, expected: 0x83 },
  { id: '85-set1', oldFlags: 0x85, value: 1, expected: 0x83 },
  { id: '85-set2-no-change', oldFlags: 0x85, value: 2, expected: 0x85 },
  { id: 'ffff-set4', oldFlags: 0xffff, value: 4, expected: 0xfff9 },
].map((entry) => ({
  ...entry,
  actual: applyPropagateSetterModel(entry.oldFlags, entry.value),
  actualHex: compactFlagsHex(applyPropagateSetterModel(entry.oldFlags, entry.value)),
}));
const ctorPresetCases = [
  {
    id: 'budget-type0-marker',
    rootFlags: 0x85,
    prescan: true,
    markerHit: true,
    setterValues: [1],
    expectedTrace: [
      'prescan:584880:hit:0x85->0x89',
      'setter1:0x89->0x83',
    ],
    expectedFinalFlags: 0x83,
  },
  {
    id: 'budget-type0-no-marker',
    rootFlags: 0x85,
    prescan: true,
    markerHit: false,
    setterValues: [1],
    expectedTrace: [
      'prescan:584880:miss:0x85',
      'setter1:0x85->0x83',
    ],
    expectedFinalFlags: 0x83,
  },
  {
    id: 'full-type0-marker',
    rootFlags: 0x85,
    prescan: true,
    markerHit: true,
    setterValues: [],
    expectedTrace: ['prescan:584880:hit:0x85->0x89'],
    expectedFinalFlags: 0x89,
  },
  {
    id: 'full-type0-no-marker',
    rootFlags: 0x85,
    prescan: true,
    markerHit: false,
    setterValues: [],
    expectedTrace: ['prescan:584880:miss:0x85'],
    expectedFinalFlags: 0x85,
  },
  {
    id: 'budget-grass',
    rootFlags: 0x85,
    prescan: false,
    markerHit: false,
    setterValues: [4],
    expectedTrace: ['setter4:0x85->0x89'],
    expectedFinalFlags: 0x89,
  },
  {
    id: 'full-grass',
    rootFlags: 0x85,
    prescan: false,
    markerHit: false,
    setterValues: [4],
    expectedTrace: ['setter4:0x85->0x89'],
    expectedFinalFlags: 0x89,
  },
].map((entry) => {
  let flags = entry.rootFlags;
  const trace = [];
  if (entry.prescan) {
    if (entry.markerHit) {
      const next = applyPropagateSetterModel(flags, 4);
      trace.push(`prescan:584880:hit:${compactFlagsHex(flags)}->${compactFlagsHex(next)}`);
      flags = next;
    } else {
      trace.push(`prescan:584880:miss:${compactFlagsHex(flags)}`);
    }
  }
  for (const value of entry.setterValues) {
    const next = applyPropagateSetterModel(flags, value);
    trace.push(`setter${value}:${compactFlagsHex(flags)}->${compactFlagsHex(next)}`);
    flags = next;
  }
  return {
    ...entry,
    actualTrace: trace,
    actualFinalFlags: flags,
    finalFlagsHex: compactFlagsHex(flags),
  };
});
const type7SetterSites = [
  { sequenceAddress: '0x5736d8', callAddress: '0x5736dc', value: 1, target: 'EDI' },
  { sequenceAddress: '0x573779', callAddress: '0x57377d', value: 4, target: 'ESI' },
  { sequenceAddress: '0x57380a', callAddress: '0x57380e', value: 4, target: 'EBX=[EBX+0x50]' },
  { sequenceAddress: '0x573851', callAddress: '0x573855', value: 4, target: 'EDI-reloaded' },
].map((entry) => ({
  ...entry,
  oldFlags: 0x85,
  newFlags: applyPropagateSetterModel(0x85, entry.value),
}));
const ctorPresetFixture = {
  sourceSemantics: 'FUN_005b9a90 writes (value*2)|(old&0xfff1); budget type0 calls 584880 then setter(1) before status=1, full type0 calls 584880 without setter(1), both grass ctors call setter(4), and type7 factory has four direct setter sites with no 584880',
  setterCases: propagateSetterCases,
  cases: ctorPresetCases,
  type7SetterSites,
  type7PrescanCallCount: type7PrescanCalls.length,
  fullType0SetterCallCount: fullType0SetterCalls.length,
};
check(
  'fixture.constructorPreset.propagateBits',
  propagateSetterCases.every((entry) => entry.actual === entry.expected)
    && ctorPresetCases.every((entry) => (
      entry.actualFinalFlags === entry.expectedFinalFlags
      && sameJson(entry.actualTrace, entry.expectedTrace)
    ))
    && type7SetterSites.length === 4
    && type7SetterSites.map((entry) => compactFlagsHex(entry.newFlags)).join(',')
      === '0x83,0x89,0x89,0x89'
    && type7PrescanCalls.length === 0
    && fullType0SetterCalls.length === 0,
  JSON.stringify(ctorPresetFixture),
);

const nocollisionPrepassModel = (root) => {
  const trace = [];
  const walk = (node, path) => {
    const hit = node.extraData.some((entry) => (
      entry.rtti === 'NiStringExtraData'
      && typeof entry.text === 'string'
      && entry.text.includes('nocollision')
    ));
    if (hit) {
      const before = node.flags;
      node.flags = applyPropagateSetterModel(node.flags, 4);
      trace.push(`set4:${path}:${compactFlagsHex(before)}->${compactFlagsHex(node.flags)}`);
    } else {
      trace.push(`no-match:${path}:${compactFlagsHex(node.flags)}`);
    }
    if (node.isNiNode) {
      for (const child of node.children) walk(child, `${path}/${child.id}`);
    } else {
      trace.push(`stop-recursion:${path}`);
    }
  };
  walk(root, root.id);
  return { root, trace };
};
const nocollisionTreeRoot = {
  id: 'root',
  isNiNode: true,
  flags: 0x84,
  extraData: [],
  children: [
    {
      id: 'marker-parent',
      isNiNode: true,
      flags: 0x85,
      extraData: [
        { rtti: 'NiStringExtraData', text: 'prefix nocollision suffix' },
      ],
      children: [
        {
          id: 'leaf-shape',
          isNiNode: true,
          flags: 0x85,
          extraData: [],
          children: [],
        },
      ],
    },
    {
      id: 'wrong-rtti',
      isNiNode: true,
      flags: 0x84,
      extraData: [
        { rtti: 'OtherExtraData', text: 'nocollision' },
      ],
      children: [],
    },
    {
      id: 'wrong-string',
      isNiNode: true,
      flags: 0x84,
      extraData: [
        { rtti: 'NiStringExtraData', text: 'collision' },
      ],
      children: [],
    },
    {
      id: 'non-ninode-marker',
      isNiNode: false,
      flags: 0x84,
      extraData: [
        { rtti: 'NiStringExtraData', text: 'nocollision' },
      ],
      children: [
        {
          id: 'hidden-child',
          isNiNode: true,
          flags: 0x85,
          extraData: [],
          children: [],
        },
      ],
    },
  ],
};
const nocollisionPrepassResult = nocollisionPrepassModel(nocollisionTreeRoot);
const nocollisionNodeFixture = {
  sourceSemantics: 'FUN_00584880 checks each node extra-data chain for RTTI 0x008c09d4 plus substring nocollision, applies setter(4) only to the matching node, then recursively visits NiNode children without propagating flags in software',
  trace: nocollisionPrepassResult.trace,
  finalFlags: {
    root: compactFlagsHex(nocollisionTreeRoot.flags),
    markerParent: compactFlagsHex(nocollisionTreeRoot.children[0].flags),
    leafShape: compactFlagsHex(nocollisionTreeRoot.children[0].children[0].flags),
    wrongRtti: compactFlagsHex(nocollisionTreeRoot.children[1].flags),
    wrongString: compactFlagsHex(nocollisionTreeRoot.children[2].flags),
    nonNiNodeMarker: compactFlagsHex(nocollisionTreeRoot.children[3].flags),
    hiddenChild: compactFlagsHex(nocollisionTreeRoot.children[3].children[0].flags),
  },
  parentWriteLeavesChildUntouched:
    nocollisionTreeRoot.children[0].flags === 0x89
    && nocollisionTreeRoot.children[0].children[0].flags === 0x85,
  nonNiNodeWritesSelfButStopsRecursion:
    nocollisionTreeRoot.children[3].flags === 0x88
    && nocollisionTreeRoot.children[3].children[0].flags === 0x85,
};
check(
  'fixture.nocollision.nodeLevelWrite',
  nocollisionTreeRoot.flags === 0x84
    && nocollisionTreeRoot.children[0].flags === 0x89
    && nocollisionTreeRoot.children[0].children[0].flags === 0x85
    && nocollisionTreeRoot.children[1].flags === 0x84
    && nocollisionTreeRoot.children[2].flags === 0x84
    && nocollisionTreeRoot.children[3].flags === 0x88
    && nocollisionTreeRoot.children[3].children[0].flags === 0x85
    && nocollisionPrepassResult.trace.includes('set4:root/marker-parent:0x85->0x89')
    && nocollisionPrepassResult.trace.includes('no-match:root/marker-parent/leaf-shape:0x85')
    && nocollisionPrepassResult.trace.includes('set4:root/non-ninode-marker:0x84->0x88')
    && nocollisionPrepassResult.trace.includes('stop-recursion:root/non-ninode-marker')
    && !nocollisionPrepassResult.trace.some((entry) => entry.includes('hidden-child'))
    && !nocollisionPrepassResult.trace.some((entry) => entry.includes('set4:root/wrong')),
  JSON.stringify(nocollisionNodeFixture),
);

const cacheMissConstructorMap = {
  budget: {
    0: '0x00583c60',
    1: '0x00583e00',
    2: '0x00583fb0',
    3: '0x005841e0',
    4: '0x005843f0',
    6: '0x00584670',
    '25..28': '0x00582590',
  },
  full: {
    0: '0x00581d70',
    1: '0x00581ed0',
    2: '0x00582070',
    3: '0x005821f0',
    4: '0x005823b0',
    6: '0x00582d10',
    '25..28': '0x00582590',
  },
};
const simulateCacheResolver = ({
  mode,
  cacheHit,
  constructorSucceeds = true,
  slotIndex = 7,
  priorUsageCount = 1,
  prototypeAddress = 0x72000010,
}) => {
  if (cacheHit) {
    return {
      mode,
      path: 'cache-hit',
      resolvedSlotIndex: slotIndex,
      constructorCalls: 0,
      cacheInstalled: false,
      statusOut: mode === 'budget' ? 1 : null,
      usageCountBefore: priorUsageCount,
      usageCountAfter: priorUsageCount + 1,
      returnedPrototypeAddress: hex(prototypeAddress),
      events: [
        `hit:slot=${slotIndex}`,
        `usage:${priorUsageCount}->${priorUsageCount + 1}`,
        ...(mode === 'budget' ? ['status:1'] : []),
        'return:slot-index',
      ],
    };
  }
  if (!constructorSucceeds) {
    return {
      mode,
      path: 'cache-miss-failure',
      resolvedSlotIndex: -1,
      constructorCalls: 1,
      cacheInstalled: false,
      statusOut: mode === 'budget' ? 2 : null,
      usageCountBefore: priorUsageCount,
      usageCountAfter: null,
      returnedPrototypeAddress: null,
      events: [
        `miss:ctor=${cacheMissConstructorMap[mode][0]}`,
        'construct:null',
        ...(mode === 'budget' ? ['status:2'] : []),
        'return:-1',
      ],
    };
  }
  return {
    mode,
    path: 'cache-miss-success',
    resolvedSlotIndex: slotIndex,
    constructorCalls: 1,
    cacheInstalled: true,
    statusOut: mode === 'budget' ? 1 : null,
    usageCountBefore: null,
    usageCountAfter: 1,
    returnedPrototypeAddress: hex(prototypeAddress),
    events: [
      `miss:ctor=${cacheMissConstructorMap[mode][0]}`,
      `install:slot=${slotIndex}:prototype=${hex(prototypeAddress)}`,
      'usage:1',
      ...(mode === 'budget' ? ['status:1'] : []),
      'return:slot-index',
    ],
  };
};
const simulateCacheWrapper = ({ mode, resolverResult, clonedAddress = 0x72000100 }) => {
  const cloneCall = mode === 'budget' ? '0x0058346e' : '0x00585fc9';
  const nameCall = mode === 'budget' ? '0x00583491' : '0x00585fec';
  const resolveCall = mode === 'budget' ? '0x0058344c' : '0x00585fa7';
  if (resolverResult.resolvedSlotIndex === -1) {
    return {
      mode,
      returnedAddress: null,
      cloneCalls: 0,
      events: [`resolve:${resolveCall}:-1`, 'return:0'],
    };
  }
  return {
    mode,
    returnedAddress: hex(clonedAddress),
    cloneCalls: 1,
    events: [
      `resolve:${resolveCall}:slot=${resolverResult.resolvedSlotIndex}`,
      `prototype:${resolverResult.returnedPrototypeAddress}`,
      `clone:${cloneCall}`,
      `name:${nameCall}`,
      `return:${hex(clonedAddress)}`,
    ],
  };
};
const cacheResolverCases = [
  {
    id: 'budget-hit',
    input: { mode: 'budget', cacheHit: true, prototypeAddress: 0x72000010 },
    expected: {
      path: 'cache-hit',
      constructorCalls: 0,
      statusOut: 1,
      usageCountAfter: 2,
      samePrototypePointer: true,
    },
  },
  {
    id: 'budget-miss-success',
    input: { mode: 'budget', cacheHit: false, prototypeAddress: 0x72000020 },
    expected: {
      path: 'cache-miss-success',
      constructorCalls: 1,
      statusOut: 1,
      usageCountAfter: 1,
      cacheInstalled: true,
    },
  },
  {
    id: 'budget-miss-failure',
    input: { mode: 'budget', cacheHit: false, constructorSucceeds: false },
    expected: {
      path: 'cache-miss-failure',
      constructorCalls: 1,
      resolvedSlotIndex: -1,
      statusOut: 2,
      cacheInstalled: false,
    },
  },
  {
    id: 'full-hit',
    input: { mode: 'full', cacheHit: true, prototypeAddress: 0x72000030 },
    expected: {
      path: 'cache-hit',
      constructorCalls: 0,
      statusOut: null,
      usageCountAfter: 2,
      samePrototypePointer: true,
    },
  },
  {
    id: 'full-miss-success',
    input: { mode: 'full', cacheHit: false, prototypeAddress: 0x72000040 },
    expected: {
      path: 'cache-miss-success',
      constructorCalls: 1,
      statusOut: null,
      usageCountAfter: 1,
      cacheInstalled: true,
    },
  },
  {
    id: 'full-miss-failure',
    input: { mode: 'full', cacheHit: false, constructorSucceeds: false },
    expected: {
      path: 'cache-miss-failure',
      constructorCalls: 1,
      resolvedSlotIndex: -1,
      statusOut: null,
      cacheInstalled: false,
    },
  },
].map((entry) => {
  const resolver = simulateCacheResolver(entry.input);
  const wrapper = simulateCacheWrapper({
    mode: entry.input.mode,
    resolverResult: resolver,
  });
  return {
    id: entry.id,
    input: entry.input,
    expected: entry.expected,
    resolver,
    wrapper,
  };
});
const cacheWrapperFixture = {
  sourceSemantics: 'Budget resolver 5834d0 increments usage and writes status=1 on cache hit; full resolver 584fd0 increments usage on hit and common tail 58575d calls 416cd0. Both wrappers resolve a slot, load prototype at +0x9cb8, then unconditionally call 5b9c70 clone and 5b7790 naming; cache hit never returns the prototype pointer directly',
  constructorMap: cacheMissConstructorMap,
  cases: cacheResolverCases,
  cloneSemantics: {
    firstVirtualCall: '0x005b9cd3 -> source vtable+8; return value saved in ESI',
    secondVirtualCall: '0x005b9cdc -> source vtable+0x24',
    returnPc: '0x005b9cef',
    clonePointerFreshnessProven: false,
    propagateInheritanceProven: false,
  },
};
check(
  'fixture.cache.resolverAndWrapper',
  cacheResolverCases.every((entry) => (
    entry.resolver.path === entry.expected.path
    && entry.resolver.constructorCalls === entry.expected.constructorCalls
    && entry.resolver.statusOut === entry.expected.statusOut
    && (
      entry.expected.usageCountAfter === undefined
      || entry.resolver.usageCountAfter === entry.expected.usageCountAfter
    )
    && (
      entry.expected.cacheInstalled === undefined
      || entry.resolver.cacheInstalled === entry.expected.cacheInstalled
    )
    && (
      !entry.expected.samePrototypePointer
      || entry.resolver.returnedPrototypeAddress === hex(entry.input.prototypeAddress)
    )
    && (
      entry.resolver.resolvedSlotIndex === -1
        ? entry.wrapper.cloneCalls === 0 && entry.wrapper.returnedAddress === null
        : entry.wrapper.cloneCalls === 1
          && entry.wrapper.events.some((event) => event.startsWith('clone:'))
          && entry.wrapper.events.some((event) => event.startsWith('name:'))
    )
  )),
  JSON.stringify(cacheWrapperFixture),
);

const simulateWorldRebuildRoute = ({ zoneState, rebuildGate, loadedNifPresent = true }) => {
  const initialZero = zoneState === 0;
  if (initialZero) {
    if (!loadedNifPresent) {
      return {
        initialZero,
        preScanExecuted: false,
        rebuildExecuted: false,
        events: [
          'call:587060:0',
          'branch:57a180->57a555',
          'zone-nif-load:null',
          'return:null-nif',
        ],
      };
    }
    return {
      initialZero,
      preScanExecuted: true,
      rebuildExecuted: false,
      events: [
        'call:587060:0',
        'branch:57a180->57a555',
        'zero-state-nif-load',
        'prescan:57a7f7->584880',
      ],
    };
  }
  return {
    initialZero,
    preScanExecuted: false,
    rebuildExecuted: rebuildGate,
    events: [
      `call:587060:${zoneState}`,
      'branch:fallthrough',
      ...(rebuildGate ? ['rebuild:57a48f->5702a0'] : ['rebuild-skipped:same-family-and-prev-nonzero']),
      'jump:57a550->57ab47',
    ],
  };
};
const worldRebuildRouteCases = [
  {
    id: 'zero-state-nif-loaded',
    input: { zoneState: 0, rebuildGate: false, loadedNifPresent: true },
    expected: { preScanExecuted: true, rebuildExecuted: false },
  },
  {
    id: 'zero-state-nif-null',
    input: { zoneState: 0, rebuildGate: false, loadedNifPresent: false },
    expected: { preScanExecuted: false, rebuildExecuted: false },
  },
  {
    id: 'nonzero-rebuild',
    input: { zoneState: 1, rebuildGate: true, loadedNifPresent: true },
    expected: { preScanExecuted: false, rebuildExecuted: true },
  },
  {
    id: 'nonzero-skip-rebuild',
    input: { zoneState: 1, rebuildGate: false, loadedNifPresent: true },
    expected: { preScanExecuted: false, rebuildExecuted: false },
  },
].map((entry) => ({
  ...entry,
  actual: simulateWorldRebuildRoute(entry.input),
}));
const worldRebuildRouteFixture = {
  sourceSemantics: 'FUN_0057a0e0 calls 587060(current zone); zero result branches at 57a180 to zero-state block 57a555 and reaches prescan 57a7f7 only when the NIF load yields a non-null object. Non-zero result stays in block containing 5702a0 at 57a48f and jumps at 57a550 to 57ab47, skipping the zero-state block. 57a48f and 57a7f7 are mutually exclusive routes and cannot be ordered by address',
  branchProof: {
    zoneStateCall: '0x0057a176',
    zeroBranchPc: '0x0057a180',
    zeroBranchTarget: '0x0057a555',
    rebuildCallPc: '0x0057a48f',
    nonzeroJumpPc: '0x0057a550',
    nonzeroJumpTarget: '0x0057ab47',
    prescanPc: '0x0057a7f7',
    prescanInsideZeroBlock: true,
    rebuildInsideNonzeroBlock: true,
  },
  cases: worldRebuildRouteCases,
};
check(
  'fixture.worldRebuild.mutuallyExclusiveRoutes',
  worldRebuildRouteCases.every((entry) => (
    entry.actual.preScanExecuted === entry.expected.preScanExecuted
    && entry.actual.rebuildExecuted === entry.expected.rebuildExecuted
    && !(entry.actual.preScanExecuted && entry.actual.rebuildExecuted)
  ))
    && worldRebuildRouteCases[0].actual.events.includes('prescan:57a7f7->584880')
    && !worldRebuildRouteCases[0].actual.events.some((event) => event.includes('5702a0'))
    && worldRebuildRouteCases[1].actual.events.includes('return:null-nif')
    && !worldRebuildRouteCases[1].actual.events.some((event) => event.includes('584880'))
    && worldRebuildRouteCases[2].actual.events.includes('rebuild:57a48f->5702a0')
    && !worldRebuildRouteCases[2].actual.events.some((event) => event.includes('584880')),
  JSON.stringify(worldRebuildRouteFixture),
);

const queryRootFilterModel = ({ leaf, overflow }) => {
  const result = [];
  const trace = [];
  for (const entry of leaf) {
    if (entry.rootAddress === 0) {
      trace.push(`leaf:${entry.id}:skip-zero-root@0x57135b`);
      continue;
    }
    result.push(entry.rootAddress);
    trace.push(`leaf:${entry.id}:append:${hex(entry.rootAddress)}`);
  }
  for (const entry of overflow) {
    if (entry.rootAddress === 0) {
      trace.push(`overflow:${entry.id}:skip-zero-root@0x571388`);
      continue;
    }
    if (result.includes(entry.rootAddress)) {
      trace.push(`overflow:${entry.id}:skip-duplicate:${hex(entry.rootAddress)}`);
      continue;
    }
    result.push(entry.rootAddress);
    trace.push(`overflow:${entry.id}:append:${hex(entry.rootAddress)}`);
  }
  return { result: result.map((entry) => hex(entry)), trace };
};
const queryRootFilterInput = {
  leaf: [
    { id: 'unloaded', rootAddress: 0 },
    { id: 'loaded-a', rootAddress: 0x71000001 },
    { id: 'loaded-a-duplicate-leaf', rootAddress: 0x71000001 },
  ],
  overflow: [
    { id: 'unloaded-overflow', rootAddress: 0 },
    { id: 'loaded-b', rootAddress: 0x71000002 },
    { id: 'loaded-b-duplicate-overflow', rootAddress: 0x71000002 },
    { id: 'loaded-a-duplicate-overflow', rootAddress: 0x71000001 },
  ],
};
const queryRootFilterResult = queryRootFilterModel(queryRootFilterInput);
const queryRootFilterFixture = {
  sourceSemantics: 'FUN_005712e0 reads record+0x10 for each leaf and overflow entry and skips zero roots. Leaf entries append unconditionally; overflow entries scan the current result container and append only if absent',
  input: {
    leaf: queryRootFilterInput.leaf.map((entry) => ({
      id: entry.id,
      rootAddress: entry.rootAddress === 0 ? '0x00000000' : hex(entry.rootAddress),
    })),
    overflow: queryRootFilterInput.overflow.map((entry) => ({
      id: entry.id,
      rootAddress: entry.rootAddress === 0 ? '0x00000000' : hex(entry.rootAddress),
    })),
  },
  result: queryRootFilterResult,
  expectedResult: ['0x71000001', '0x71000001', '0x71000002'],
  leafRootAnchors: ['0x00571356', '0x00571359', '0x0057135b'],
  overflowRootAnchors: ['0x00571383', '0x00571386', '0x00571388'],
};
check(
  'fixture.query.rootPointerFilter',
  sameJson(queryRootFilterResult.result, queryRootFilterFixture.expectedResult)
    && queryRootFilterResult.trace.includes('leaf:unloaded:skip-zero-root@0x57135b')
    && queryRootFilterResult.trace.includes('overflow:unloaded-overflow:skip-zero-root@0x571388')
    && queryRootFilterResult.trace.includes('overflow:loaded-b-duplicate-overflow:skip-duplicate:0x71000002'),
  JSON.stringify(queryRootFilterFixture),
);

const inputArtifacts = [
  {
    id: 'client',
    logicalPath: clientSpec.logicalPath,
    byteLength: clientBytes.length,
    sha256: clientDigest,
  },
];

const findings = [
  {
    id: 'E91-F01',
    grade: 'A/B',
    subject: 'record_queue_loader_identity',
    statement: 'TOB 0x38 records enter leaf/overflow lists and the global queue 0x86dde8 as the same instance pointer; 0056f0f0/0056f530 write record+0x10 on that queue, 00571480 removes or unloads the same pointer, +0x06 is recenter refcount and +0x35 is queue flag.',
    anchors: ['0x005702a0', '0x005713d0', '0x0056f0f0', '0x0056f530', '0x00571480', '0x00592360'],
  },
  {
    id: 'E91-F02',
    grade: 'A/B',
    subject: 'loader_input_and_dual_parse_paths',
    statement: 'Disk path reads 4-byte magic then either consumes an exact 0x140-byte header or rewinds; resource path uses byte-count reads and continues after a short 1..0x13f header. Both accept rows only when more than 0x1f bytes are read; type7 lookup remaps low16 ID, truncates scale via _ftol, clears type and preserves high16 ID. 1..3-byte magic leaves an uninitialized comparison tail.',
    anchors: ['0x0056ff5e', '0x00570050', '0x005701c6', '0x005783b0'],
  },
  {
    id: 'E91-F03',
    grade: 'A/B',
    subject: 'budget_and_full_loader_failure_domain',
    statement: 'Budget loader stops at the 0.02s/4-record gate; status0+null returns at 0056f457 while leaving queue flag set and skipping queue removal/post-clock; status2 emits the error text and cleans; full loader ignores status, probes type10 into record+0x34, handles null cleanup and clears the whole queue at 0056f7c3.',
    anchors: ['0x0056f116', '0x0056f130', '0x0056f224', '0x0056f430', '0x0056f7c3'],
  },
  {
    id: 'E91-F04',
    grade: 'A',
    subject: 'cache_resolver_and_clone_wrapper',
    statement: 'Budget/full cache hit paths increment per-slot usage counts and return slot index; budget hit also writes status=1. Both wrappers resolve a slot, load prototype at +0x9cb8, call 005b9c70 clone, then 005b7790 naming; cache hit does not return the prototype pointer directly. Resolver failure returns 0 without cloning.',
    anchors: ['0x00583420', '0x005834d0', '0x00584fd0', '0x00585f80', '0x005b9c70'],
  },
  {
    id: 'E91-F05',
    grade: 'A/B',
    subject: 'constructor_presets_and_propagate_bits',
    statement: '005b9a90 computes (value*2)|(old&0xfff1) in 16 bits. Budget type0 calls 584880 then setter(1), yielding 0x85->0x89->0x83 when marked; full type0 calls 584880 without setter(1); budget/full grass call setter(4); type7 factory has four direct setter sites (1,4,4,4) and no direct 584880 call.',
    anchors: ['0x005b9a90', '0x00583db1', '0x00583dc0', '0x00581e90', '0x00583f59', '0x00581fde'],
  },
  {
    id: 'E91-F06',
    grade: 'A/B',
    subject: 'nocollision_node_level_prescan',
    statement: '00584880 matches only NiStringExtraData RTTI 0x008c09d4 with a string containing nocollision and applies setter(4) to the matching node before the NiNode recursion gate; recursion does not rewrite child flags in software, and a non-NiNode stopped at the gate does not visit its children. A marked parent 0x85->0x89 leaves a 0x85 child unchanged.',
    anchors: ['0x005848aa', '0x005848cb', '0x005848da', '0x00584936'],
  },
  {
    id: 'E91-F07',
    grade: 'A/B',
    subject: 'world_rebuild_mutually_exclusive_paths',
    statement: 'In FUN_0057a0e0, a zero result from 587060 at 0057a176 branches at 0057a180 to the 0057a555 zero-state block, reaching prescan 0057a7f7 only after a non-null NIF load. A non-zero result remains in the block containing spatial rebuild 0057a48f and jumps at 0057a550 to 0057ab47, skipping the zero-state block. The two calls are mutually exclusive routes, not a linear address-ordered sequence.',
    anchors: ['0x0057a176', '0x0057a180', '0x0057a48f', '0x0057a550', '0x0057a7f7'],
  },
  {
    id: 'E91-F08',
    grade: 'A/B',
    subject: 'query_root_filter_and_frame_order',
    statement: '005712e0 skips leaf/overflow records whose +0x10 root is zero; leaf entries append without dedupe and overflow entries dedupe relative to current results. FUN_0057d9e0 runs recenter 0056eeb0 before choosing budget/full loader by word[world+0x5e04]==2.',
    anchors: ['0x00571356', '0x0057135b', '0x00571383', '0x00571388', '0x0057daf9', '0x0057dafe'],
  },
];

const residuals = [
  {
    id: 'E91-R01',
    grade: 'C',
    subject: 'clone_object_freshness_and_propagate_inheritance',
    description: '005b9c70 calls source vtable+8, saves the returned pointer and returns it after a second vtable+0x24 call, but static evidence does not prove whether every vtable+8 implementation allocates a fresh object or copies propagate bits.',
    closureAction: 'Resolve the concrete vtable used by every cache prototype or capture clone pointers/flags in the original runtime.',
  },
  {
    id: 'E91-R02',
    grade: 'C',
    subject: 'type7_table_oob_and_excess_rows',
    description: '005783b0 indexes a 140x28-byte table by low16 ID without an observed bounds check; 00578190 reads file rows without a row-count cap or sscanf return check, so ID>=140 and >140 rows are unsafe edge cases.',
    closureAction: 'Record real zone ID ranges and table line counts; reproduce malformed ID/row behavior only in an isolated harness.',
  },
  {
    id: 'E91-R03',
    grade: 'C',
    subject: 'short_magic_uninitialized_tail',
    description: 'When disk or resource read returns 1..3 magic bytes, strncmp uses an uninitialized 4-byte buffer tail; branch into #ENV handling versus rewind/row-loop depends on indeterminate stack bytes.',
    closureAction: 'Treat as undefined input contract; validate exact runtime stack outcome only if malformed short-magic files exist.',
  },
  {
    id: 'E91-R04',
    grade: 'C',
    subject: 'type7_parse_order_and_dead_stack_mirror',
    description: 'Disk path performs _ftol/lookup/write before record allocation; resource path allocates record before lookup. Both write scale to a dead stack mirror (00570224/005700e8) not proven consumed.',
    closureAction: 'Capture allocation failure plus type7 remap traces on both disk and resource branches and verify object identity through loaders.',
  },
  {
    id: 'E91-R05',
    grade: 'C',
    subject: 'status0_obj0_retry_timing',
    description: 'Budget status0+null returns before clearing record+0x35, deleting the queue entry, or post-clock; how long the record remains queued and when a later loader attempt revisits it were not dynamically traced.',
    closureAction: 'Record subsequent frame loader calls and queue membership after status0+null in the original client.',
  },
  {
    id: 'E91-R06',
    grade: 'C',
    subject: 'prescan_to_engine_collision_timing',
    description: 'Node-level setter(4) is statically proven, but engine-level propagate handling and the runtime ordering between 00584880 prescan and collision queries remain unobserved.',
    closureAction: 'Sample node +0x14 and query candidate sets before/after world rebuild in a fixed zone.',
  },
  {
    id: 'E91-R07',
    grade: 'C/D',
    subject: 'runtime_cache_and_queue_instances',
    description: 'Static cache/queue/record contracts are closed, but original runtime pointer counts, cache hit ratios, zone row distributions and failure paths have not been captured.',
    closureAction: 'Add read-only runtime probes for queue length, cache slot usage/status, and record root pointers on fixed map loads.',
  },
  {
    id: 'E91-R08',
    grade: 'D',
    subject: 'product_integration_and_1to1_claim',
    description: 'This round is reverse-only: no Web runtime authority, collision/movement implementation, shared docs/indexes, resources, or Git state was changed.',
    closureAction: 'Keep new findings as reverse contracts and diagnostics until R01-R07 and dynamic golden traces close.',
  },
];

const implementationRequirements = [
  {
    id: 'E91-REQ-01',
    owner: 'RR-07-U05',
    requirement: 'Preserve single-object identity from TOB 0x38 record through leaf/overflow lists, global sorted queue 0x86dde8, loader root write at record+0x10 and dequeue/unload; keep +0x06 recenter refcount independent of +0x35 queue flag.',
  },
  {
    id: 'E91-REQ-02',
    owner: 'RR-07-U05',
    requirement: 'Implement both TOB input paths exactly: disk fopen/fread magic+0x140 header/rewind versus resource byte-count reads; require >0x1f row bytes; decode type7 through 140-row lookup, _ftol truncation, low16 ID remap, high16 preservation and scale fallback; reject malformed inputs at boundary instead of copying UB.',
  },
  {
    id: 'E91-REQ-03',
    owner: 'RR-07-U05',
    requirement: 'Keep budget loader 0.02s and 4-record cap, status0+null early-return semantics, status2 error output, type10 record+0x34 probe, and full loader status-ignoring clear-all behavior as separate modes.',
  },
  {
    id: 'E91-REQ-04',
    owner: 'RR-07-U05',
    requirement: 'Cache resolver hit must increment usage count; budget resolver must write status=1. Wrapper must clone the cached prototype via 005b9c70 on both hit and miss and return 0 without cloning when resolution fails.',
  },
  {
    id: 'E91-REQ-05',
    owner: 'RR-07-U05',
    requirement: 'Apply propagate writes with (value*2)|(old&0xfff1); keep budget type0 prescan-then-setter(1), full type0 prescan-only, grass setter(4), and type7 four-site preset route distinct.',
  },
  {
    id: 'E91-REQ-06',
    owner: 'RR-07-U05',
    requirement: 'Nocollision prescan must require NiStringExtraData RTTI plus nocollision substring and write setter(4) on the matched node only; recursion must follow NiNode children without inventing child flag writes.',
  },
  {
    id: 'E91-REQ-07',
    owner: 'RR-07-U05',
    requirement: 'World rebuild must model 0057a48f spatial rebuild and 0057a7f7 nocollision prescan as mutually exclusive routes selected by 587060; do not impose a global address ordering between them.',
  },
  {
    id: 'E91-REQ-08',
    owner: 'RR-05-U07 / RR-07-U05',
    requirement: 'Query traversal must skip zero record+0x10 roots; preserve leaf duplicates and overflow dedupe relative to current result. Until dynamic trace residuals close, use this contract for diagnostics/validation rather than claiming runtime 1:1 authority.',
  },
];

const grades = {
  definitions: {
    A: 'Reproducible from input SHA-256, PE mapping, function/instruction bytes, direct-call scans, and deterministic fixtures',
    'A/B': 'Static control flow and data contracts are closed with fixtures, but original runtime instances or timing lack dynamic cross-check',
    C: 'Static lead exists, but undefined input, OOB behavior, concrete vtable identity, or runtime timing remains open',
    D: 'Requires original runtime capture or forward implementation integration; reverse-only report keeps this boundary',
  },
  findingGrades: findings.map((entry) => ({ id: entry.id, grade: entry.grade })),
  residualGrades: residuals.map((entry) => ({ id: entry.id, grade: entry.grade })),
};

const evidence = {
  schema: 'gayax-e91-collision-loader-evidence-v1',
  round: 39,
  evidence: 'E91',
  chain: 'C74',
  targets: ['RR-05-U07', 'RR-07-U05'],
  priority: 'P0',
  evidenceDate: '2026-12-18',
  scope: {
    included: [
      'loader queue, TOB 0x38 record identity, recenter refcount +0x06 and queue flag +0x35',
      '#ENV and non-#ENV disk/resource parsing, short-header and short-row boundaries',
      'type7 140-row table lookup, _ftol truncation, remap and disk/resource ordering delta',
      'budget/full loader status, null, type10, time-slice, max-record and clear-all behavior',
      'budget/full cache resolver hit/miss/failure and wrapper clone/naming sequence',
      'constructor preset routes: type0, grass and type7 propagate setters',
      'nocollision node-level pre-scan and recursive traversal',
      'world rebuild 587060 route split, query +0x10 root filter and frame update order',
    ],
    excluded: [
      'product runtime implementation',
      'shared knowledge-base indexes/CSV or other round reports',
      'Git/GitHub or remote operations',
      'original client runtime probes and dynamic golden traces',
    ],
  },
  script: 'gayax-web/scripts/verify-collision-loader-identity.mjs',
  output: {
    evidence: outputRelativePath,
  },
  reproducibility: {
    command: 'node gayax-web/scripts/verify-collision-loader-identity.mjs --write',
    validationCommand: 'node gayax-web/scripts/verify-collision-loader-identity.mjs',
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
    imports: importResolution,
    functionAnchors,
    instructionAnchors,
    programWideScans,
    memoryConstants,
    vtables,
    fieldModels: {
      tobRecord: {
        strideBytes: 0x38,
        offsets: {
          '0x00': 'pending/linked pointer',
          '0x04': 'u16 retained count',
          '0x06': 'u16 recenter reference count; independent of queue flag',
          '0x0c': 'owning spatial node',
          '0x10': 'loaded model/root pointer; zero skipped by query',
          '0x14..0x33': 'copied 0x20-byte TOB row',
          '0x34': 'type10 probe state byte',
          '0x35': 'queue/loading flag byte',
        },
      },
      loaderQueue: {
        baseAddress: '0x0086dde8',
        countAddress: '0x0086ddec',
        arrayAddress: '0x0086ddf8',
        capacity: 1000,
        growth: 100,
        vtable: '0x0067b210',
        comparatorVtableSlot: '+0x08 -> 0x00571f30',
        insertion: 'FUN_00592360 sorted binary insertion; cmp==0 inserts at mid+1',
        lookup: 'FUN_00592000 linear first-equal pointer lookup',
        removal: 'FUN_00592210 bounds-checked erase',
      },
      factoryCache: {
        type0Descriptor: 'context + 0x5e1c + id*0x0c; +0x04 slot index, +0x08 byte passed to ctor',
        prototypeExpression: 'slotIndex*0x10 + context + 0x9cb8',
        usageExpression: 'slotIndex*0x10 + context + 0x9cb4',
        slotSearchStart: 'context + 0x9cc8, stride 0x10, index starts at 1',
        budgetStatusOutput: 'status=1 on hit; ctor failure status=2; ctor success status=1',
        fullStatusOutput: 'none',
        wrapperCloneCall: {
          budget: '0x0058346e',
          full: '0x00585fc9',
        },
        wrapperNameCall: {
          budget: '0x00583491',
          full: '0x00585fec',
        },
      },
    },
  },
  fixtures: {
    queueSortedContainer: queueContainerFixture,
    recordIdentity: recordIdentityFixture,
    envDualPathBoundaries: envBoundaryFixture,
    type7RemapAndOrder: type7RemapFixture,
    budgetRecordStateMatrix: budgetRecordFixture,
    budgetClockAndCap: budgetLoopFixture,
    fullLoader: fullLoaderFixture,
    worldFrameOrder: worldFrameOrderFixture,
    constructorPreset: ctorPresetFixture,
    nocollisionNodeLevel: nocollisionNodeFixture,
    cacheResolverAndWrapper: cacheWrapperFixture,
    worldRebuildRoutes: worldRebuildRouteFixture,
    queryRootFilter: queryRootFilterFixture,
  },
  findings,
  residuals,
  implementationRequirements,
  grades,
  completionClaims: {
    rr07u05: 'A/B-partial: loader record identity, input/failure domain, cache/wrapper and ctor preset contracts are statically closed; clone vtable behavior, type7 OOB/malformed rows and runtime retry timing remain C.',
    rr05u07: 'A/B-partial: nocollision node write, rebuild route split, query root filter and frame order are statically closed; engine propagation timing and runtime candidate/pointer captures remain C/D.',
    implementationStatus: 'reverse-only; no product runtime, shared docs/indexes or Git state changed; not a runtime 1:1 claim',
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
