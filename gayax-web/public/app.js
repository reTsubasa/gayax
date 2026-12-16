const $ = (selector) => document.querySelector(selector);

const storageKey = 'gayax-web-session-v1';
const state = {
  token: localStorage.getItem(storageKey),
  user: null,
  worlds: [],
  clientTerrainZones: [],
  clientTerrainSamples: {},
  clientMap: null,
  grassAtlasProfile: 'ge_grass',
  selectedWorldId: null,
  characters: [],
  ws: null,
  wsSeq: 0,
  inputSeq: 0,
  gameActive: false,
  intentionalClose: false,
  world: null,
  terrainImage: null,
  terrainKey: null,
  selfId: null,
  playerInfo: null,
  players: new Map(),
  mobs: new Map(),
  keys: new Set(),
  lastMoveVector: '0,0',
  pingTimer: null,
  pingSentAt: 0,
  animationFrame: null,
  lastFrameAt: 0,
  lastPlayerSignature: '',
  pointer: { x: 0, y: 0, active: false },
  hoveredMobId: null,
  reference: null,
  referenceTab: 'maps',
  referenceRequestId: 0,
  referenceQueries: {
    monsters: '',
    skills: '',
    equipment: '',
  },
  referenceEquipmentCategory: 'weapon',
  characterInit: null,
  characterInitError: null,
  characterAssets: null,
  characterAssetsError: null,
  appearanceAssets: null,
  appearanceAssetsError: null,
  characterInitTab: 'roster',
  characterInitRaceId: 1,
  characterInitClassId: 1,
  characterInitGenderId: 1,
  characterInitResourceRace: 'all',
  characterInitResourceClass: 'all',
  characterInitItemQuery: '',
  characterInitFactionFilter: 'nonzero',
  characterInitSpellQuery: '',
  characterInitSpellClass: '__all__',
  characterBuildRaceId: 1,
  characterBuildClassId: 1,
  characterBuildGenderId: 1,
  characterStarterVillageId: null,
  characterStatAllocation: {
    STR: 0,
    DEX: 0,
    VIT: 0,
    MET: 0,
    CHA: 0,
  },
  modalBusy: false,
};

const views = {
  auth: $('#authView'),
  lobby: $('#lobbyView'),
  game: $('#gameView'),
};

let toastTimer = null;

function showToast(message, duration = 2800) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), duration);
}

function setBusy(button, busy, busyText = '处理中…') {
  if (!button.dataset.label) {
    button.dataset.label = button.textContent;
  }
  button.disabled = busy;
  button.textContent = busy ? busyText : button.dataset.label;
}

function showView(name) {
  for (const [key, element] of Object.entries(views)) {
    element.hidden = key !== name;
  }
  document.body.dataset.view = name;
}

async function api(path, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };
  if (state.token && options.auth !== false) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const response = await fetch(path, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error?.message || `请求失败 (${response.status})`);
    error.code = data?.error?.code;
    error.status = response.status;
    throw error;
  }
  return data;
}

function clearSession() {
  state.token = null;
  state.user = null;
  localStorage.removeItem(storageKey);
}

function switchAuthTab(mode) {
  const login = mode === 'login';
  $('#loginTab').classList.toggle('is-active', login);
  $('#registerTab').classList.toggle('is-active', !login);
  $('#loginTab').setAttribute('aria-selected', String(login));
  $('#registerTab').setAttribute('aria-selected', String(!login));
  $('#loginForm').hidden = !login;
  $('#registerForm').hidden = login;
}

$('#loginTab').addEventListener('click', () => switchAuthTab('login'));
$('#registerTab').addEventListener('click', () => switchAuthTab('register'));

$('#loginForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  setBusy(button, true, '正在登录…');
  try {
    const result = await api('/api/login', {
      method: 'POST',
      auth: false,
      body: {
        username: $('#loginUsername').value,
        password: $('#loginPassword').value,
      },
    });
    await completeAuthentication(result);
    $('#loginPassword').value = '';
  } catch (error) {
    showToast(error.message);
  } finally {
    setBusy(button, false);
  }
});

$('#registerForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  setBusy(button, true, '正在创建…');
  try {
    const result = await api('/api/register', {
      method: 'POST',
      auth: false,
      body: {
        username: $('#registerUsername').value,
        displayName: $('#registerDisplayName').value,
        password: $('#registerPassword').value,
      },
    });
    await completeAuthentication(result);
    $('#registerPassword').value = '';
  } catch (error) {
    showToast(error.message);
  } finally {
    setBusy(button, false);
  }
});

async function completeAuthentication(result) {
  state.token = result.token;
  state.user = result.user;
  localStorage.setItem(storageKey, result.token);
  await enterLobby();
}

$('#logoutButton').addEventListener('click', async () => {
  try {
    await api('/api/logout', { method: 'POST' });
  } catch {
    // Local logout should still complete if the session is already expired.
  }
  clearSession();
  state.worlds = [];
  state.clientTerrainZones = [];
  state.clientMap = null;
  state.characters = [];
  state.characterInit = null;
  state.characterInitError = null;
  state.appearanceAssets = null;
  state.appearanceAssetsError = null;
  state.characterBuildRaceId = 1;
  state.characterBuildClassId = 1;
  state.characterBuildGenderId = 1;
  state.characterStarterVillageId = null;
  resetCharacterStatAllocation();
  showView('auth');
  switchAuthTab('login');
});

async function enterLobby() {
  showView('lobby');
  $('#accountName').textContent = state.user.displayName || state.user.username;
  $('#lobbyStatus').textContent = '正在同步世界目录…';
  try {
    const [
      worldsResult,
      charactersResult,
      clientTerrainResult,
      clientMapResult,
      referenceResult,
      characterInitResult,
      characterAssetsResult,
      appearanceAssetsResult,
    ] = await Promise.all([
      api('/api/worlds'),
      api('/api/characters'),
      api('/api/client-terrain'),
      api('/api/client-map'),
      api('/api/reference'),
      api('/api/character-init').catch((error) => ({ __error: error })),
      api('/api/character-assets/manifest').catch((error) => ({ __error: error })),
      api('/api/appearance-assets/manifest').catch((error) => ({ __error: error })),
    ]);
    state.worlds = worldsResult.worlds;
    state.characters = charactersResult.characters;
    state.clientTerrainZones = clientTerrainResult.zones;
    state.clientTerrainSamples = clientTerrainResult.samples || {};
    state.clientMap = clientMapResult;
    state.reference = referenceResult;
    state.characterInit = characterInitResult?.__error ? null : characterInitResult;
    state.characterInitError = characterInitResult?.__error || null;
    state.characterAssets = characterAssetsResult?.__error
      ? null
      : characterAssetsResult;
    state.characterAssetsError = characterAssetsResult?.__error || null;
    state.appearanceAssets = appearanceAssetsResult?.__error
      ? null
      : appearanceAssetsResult;
    state.appearanceAssetsError = appearanceAssetsResult?.__error || null;
    if (state.characterInit?.reference?.races?.length) {
      if (!state.characterInit.reference.races.some((race) => race.id === state.characterInitRaceId)) {
        state.characterInitRaceId = state.characterInit.reference.races[0].id;
      }
      if (!state.characterInit.reference.classes.some((item) => item.id === state.characterInitClassId)) {
        state.characterInitClassId = state.characterInit.reference.classes[0].id;
      }
      if (!state.characterInit.reference.genders.some((item) => item.id === state.characterInitGenderId)) {
        state.characterInitGenderId = state.characterInit.reference.genders[0].id;
      }
    }
    if (!state.worlds.some((world) => world.id === state.selectedWorldId)) {
      state.selectedWorldId = state.worlds[0]?.id ?? null;
    }
    $('#lobbyStatus').textContent = '服务目录在线';
    renderWorlds();
    renderClientMap();
    renderClientTerrain();
    renderReference();
    renderNpcEconomyArchive();
    renderCharacterInit();
    renderCharacterAssets();
    renderAppearanceAssets();
    renderCharacters();
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      showView('auth');
      return;
    }
    $('#lobbyStatus').textContent = '目录同步失败';
    showToast(error.message);
  }
}

function renderWorlds() {
  const list = $('#worldList');
  list.replaceChildren();
  for (const world of state.worlds) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'world-card';
    if (world.id === state.selectedWorldId) {
      button.classList.add('is-selected');
    }
    button.style.setProperty('--world-sky', world.theme.sky);
    button.style.setProperty('--world-accent', world.theme.accent);

    const title = document.createElement('h3');
    title.textContent = world.name;
    const description = document.createElement('p');
    description.textContent = world.tagline;
    const meta = document.createElement('div');
    meta.className = 'world-meta';
    const online = document.createElement('span');
    online.textContent = `${world.online} 人在线`;
    const capacity = document.createElement('span');
    capacity.textContent = `容量 ${world.capacity}`;
    const protocol = document.createElement('span');
    protocol.textContent = 'WebSocket · 权威模拟';
    meta.append(online, capacity, protocol);
    if (world.clientTerrain?.status === 'aligned') {
      const alignment = document.createElement('span');
      alignment.textContent = '原版客户端地形已对齐';
      meta.append(alignment);
    }
    if (world.clientMap?.basePng) {
      const mapAsset = document.createElement('span');
      mapAsset.textContent = '原版 base 底图';
      meta.append(mapAsset);
    } else if (world.clientMap?.tob) {
      const tob = document.createElement('span');
      tob.textContent = `原版 .tob ${world.clientMap.tob.recordCount} 条`;
      meta.append(tob);
    }
    button.append(title, description, meta);
    button.addEventListener('click', () => {
      state.selectedWorldId = world.id;
      renderWorlds();
      renderCharacters();
    });
    list.append(button);
  }
}

function formatClientMapNumber(value) {
  return Number(value).toLocaleString('zh-CN', {
    maximumFractionDigits: 3,
  });
}

function formatClientMapBytes(value) {
  return `${formatClientMapNumber(value)} B`;
}

function renderClientMap() {
  const root = $('#clientMapShowcase');
  root.replaceChildren();
  if (!state.clientMap) {
    const loading = createReferenceElement(
      'p',
      'reference-loading',
      '原版地图资源暂不可用。',
    );
    root.append(loading);
    return;
  }

  const { maps, summary, tobZones } = state.clientMap;
  const grid = createReferenceElement('div', 'client-map-grid');
  const zoneMap = maps.find((map) => map.id === '410') || maps[0];

  if (zoneMap) {
    const card = createReferenceElement('article', 'client-map-card');
    const figure = createReferenceElement('figure', 'client-map-figure');
    const image = document.createElement('img');
    image.src = zoneMap.basePng.assetUrl;
    image.alt = `Zone ${zoneMap.id} ${zoneMap.name || ''} 原版 base${zoneMap.id}.png 底图`;
    image.loading = 'lazy';
    const caption = document.createElement('figcaption');
    caption.textContent =
      `${zoneMap.basePng.file.path} · 原始底图，未叠点、未合成 decal/lg`;
    figure.append(image, caption);

    const details = createReferenceElement('div', 'client-map-details');
    details.append(
      createReferenceElement('p', 'eyebrow', `CLIENT MAP · ZONE ${zoneMap.id}`),
      createReferenceElement(
        'h3',
        '',
        `${zoneMap.name || `Zone ${zoneMap.id}`} · 原版 base 底图`,
      ),
      createReferenceElement(
        'p',
        '',
        `从 Resource/Zone/map_png.grs 资源层直接解码的 `
          + `${zoneMap.basePng.header.width}×${zoneMap.basePng.header.height} `
          + `${zoneMap.basePng.header.bitDepth}-bit RGB PNG；另有同源 DXT1 DDS。`,
      ),
    );

    const metrics = createReferenceElement('dl', 'client-terrain-metrics');
    const tobTypes = Object.entries(zoneMap.tob?.typeCounts || {})
      .map(([type, count]) => `type ${type} ×${count}`)
      .join(' · ');
    const rows = [
      [
        'PNG 字节 / 来源',
        `${formatClientMapBytes(zoneMap.basePng.file.bytes)} · ${zoneMap.basePng.entryName}`,
      ],
      [
        'PNG SHA-256',
        `${zoneMap.basePng.file.sha256.slice(0, 24)}…`,
      ],
      [
        'DDS 形态',
        `${zoneMap.baseDds.header.width}×${zoneMap.baseDds.header.height} · `
          + `${zoneMap.baseDds.header.fourCC} · ${zoneMap.baseDds.header.mipMapCount} mips`,
      ],
      [
        'DDS SHA-256',
        `${zoneMap.baseDds.file.sha256.slice(0, 24)}…`,
      ],
      [
        'Zone .tob 记录',
        `${zoneMap.tob?.recordCount ?? 0} 条 · ${tobTypes || '无'}`,
      ],
      [
        '可用贴图层',
        `decal ${zoneMap.ddsLayers?.decalAvailable ? '有' : '无'} · `
          + `lg ${zoneMap.ddsLayers?.lightingAvailable ? '有' : '无'}`,
      ],
      [
        '像素映射',
        '未验证 · 暂不叠加 .tob / t / lay',
      ],
      [
        '已知布局记录',
        `${zoneMap.tob?.knownLayoutRecordCount ?? 0} 条；`
          + `${zoneMap.tob?.unresolvedLayoutRecordCount ?? 0} 条仅保留原始字节`,
      ],
    ];
    for (const [label, value] of rows) {
      const wrapper = document.createElement('div');
      wrapper.append(
        createReferenceElement('dt', '', label),
        createReferenceElement('dd', '', value),
      );
      metrics.append(wrapper);
    }
    metrics.querySelectorAll('dd')[1].title = zoneMap.basePng.file.sha256;
    metrics.querySelectorAll('dd')[3].title = zoneMap.baseDds.file.sha256;

    const link = createReferenceElement('a', 'client-map-link', '打开原版 base410.png');
    link.href = zoneMap.basePng.assetUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    const note = createReferenceElement(
      'small',
      'client-map-boundary',
      `${zoneMap.presentation.note} 因此页面只展示原始底图；`
        + '不把 .tob 坐标强行投成图像像素。',
    );
    details.append(metrics, link, note);

    if (zoneMap.tob?.records?.length) {
      const recordsDetails = createReferenceElement('details', 'client-map-records');
      recordsDetails.append(createReferenceElement(
        'summary',
        '',
        `查看 Zone 410 的 ${zoneMap.tob.records.length} 条 .tob 记录`,
      ));
      const scroller = createReferenceElement('div', 'client-map-table-scroll');
      const table = createReferenceElement('table', 'reference-class-table');
      table.innerHTML =
        '<thead><tr><th>#</th><th>type</th><th>id</th><th>flags</th>'
        + '<th>clientWorldX</th><th>clientWorldY</th><th>elevation</th>'
        + '<th>变换 / 原始字节</th></tr></thead>';
      const body = document.createElement('tbody');
      for (const record of zoneMap.tob.records) {
        const row = document.createElement('tr');
        const known = record.fields !== null;
        const transform = known
          ? `${formatClientMapNumber(record.fields.transformA)} / `
            + `${formatClientMapNumber(record.fields.transformB)} / `
            + `${formatClientMapNumber(record.fields.boundExtent)}`
          : `raw ${record.rawHex.slice(0, 16)}…`;
        const rawCell = createReferenceElement('td', '', transform);
        rawCell.title = known
          ? `transformA / transformB / boundExtent；raw=${record.rawHex}`
          : `语义未定；raw=${record.rawHex}`;
        if (!known) rawCell.classList.add('is-unresolved');
        row.append(
          createReferenceElement('td', '', record.index),
          createReferenceElement('td', '', record.type),
          createReferenceElement('td', '', record.id),
          createReferenceElement('td', '', record.flags),
          createReferenceElement(
            'td',
            '',
            known ? formatClientMapNumber(record.fields.clientWorldX) : '—',
          ),
          createReferenceElement(
            'td',
            '',
            known ? formatClientMapNumber(record.fields.clientWorldY) : '—',
          ),
          createReferenceElement(
            'td',
            '',
            known ? formatClientMapNumber(record.fields.elevation) : '—',
          ),
          rawCell,
        );
        body.append(row);
      }
      table.append(body);
      scroller.append(table);
      recordsDetails.append(scroller);
      details.append(recordsDetails);
    }
    card.append(figure, details);
    grid.append(card);
  }

  const coverage = createReferenceElement('article', 'client-map-coverage');
  coverage.append(
    createReferenceElement('h3', '', `.tob 全量解码与可玩 Zone 覆盖`),
    createReferenceElement(
      'p',
      '',
      `${summary.tobEntries} 个文件 · ${formatClientMapNumber(summary.tobRecords)} 条 `
        + `32 字节记录 · ${formatClientMapNumber(summary.tobDecodedBytes)} 字节；`
        + `17 个可玩 Zone 中 ${summary.playableTobZoneCount} 个有 .tob、`
        + `${summary.playableMissingTobZoneIds.length} 个缺失。`,
    ),
  );
  const typeChips = createReferenceElement('div', 'reference-chip-row');
  const unknownTypes = new Set(state.clientMap.format?.tobUnknownTypes || []);
  for (const [type, count] of Object.entries(summary.tobTypeCounts)) {
    const suffix = unknownTypes.has(Number(type)) ? ' · 语义未定' : '';
    typeChips.append(createReferenceElement(
      'span',
      unknownTypes.has(Number(type))
        ? 'reference-chip is-unresolved'
        : 'reference-chip',
      `type ${type} ×${formatClientMapNumber(count)}${suffix}`,
    ));
  }
  coverage.append(typeChips);

  const scroller = createReferenceElement('div', 'client-map-table-scroll');
  const table = createReferenceElement('table', 'reference-class-table');
  table.innerHTML =
    '<thead><tr><th>Zone</th><th>名称</th><th>.tob</th><th>记录</th>'
    + '<th>类型分布</th><th>底图</th></tr></thead>';
  const body = document.createElement('tbody');
  for (const zone of tobZones.filter((entry) => entry.playable)) {
    const map = maps.find((candidate) => candidate.id === zone.zoneId);
    const typeText = Object.entries(zone.typeCounts)
      .map(([type, count]) => `${type}:${count}`)
      .join(' · ');
    const row = document.createElement('tr');
    row.append(
      createReferenceElement('td', '', zone.zoneId),
      createReferenceElement('td', '', zone.name || '—'),
      createReferenceElement('td', '', zone.entryName),
      createReferenceElement('td', '', formatClientMapNumber(zone.recordCount)),
      createReferenceElement('td', '', typeText),
      createReferenceElement(
        'td',
        '',
        map ? `base${map.id}.png（原始展示）` : '无',
      ),
    );
    body.append(row);
  }
  table.append(body);
  scroller.append(table);
  coverage.append(
    scroller,
    createReferenceElement(
      'small',
      'client-map-boundary',
      `可玩 Zone 缺失 .tob：${summary.playableMissingTobZoneIds.join('、')}。`
        + ' type 0–7 按已恢复的 32 字节对象布局解析；type 10/100 只保留头字段与原始字节。',
    ),
  );
  grid.append(coverage);
  root.append(grid);
}

function renderClientTerrain() {
  const list = $('#clientTerrainList');
  list.replaceChildren();
  for (const zone of state.clientTerrainZones) {
    const card = document.createElement('article');
    card.className = 'client-terrain-card';

    const previews = document.createElement('div');
    previews.className = 'client-terrain-previews';
    const previewEntries = [
      ['高度 h', zone.preview, `Zone ${zone.id} 原版高度区块派生预览`],
      ['位字段 t', zone.derivedPreviews?.t, `Zone ${zone.id} t 位字段位图`],
      ['布尔层 lay', zone.derivedPreviews?.layer, `Zone ${zone.id} lay 四通道派生视图`],
    ];
    for (const [labelText, previewData, alt] of previewEntries) {
      if (!previewData) continue;
      const figure = document.createElement('figure');
      const preview = document.createElement('img');
      preview.className = 'client-terrain-preview';
      preview.src = previewData.dataUrl;
      preview.alt = alt;
      const caption = document.createElement('figcaption');
      caption.textContent = labelText;
      figure.append(preview, caption);
      previews.append(figure);
    }

    const details = document.createElement('div');
    details.className = 'client-terrain-details';
    const eyebrow = document.createElement('p');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = `CLIENT ZONE ${zone.id}`;
    const title = document.createElement('h3');
    const layerNames = ['h', ...(zone.wStats ? ['w'] : []), 't', 'lay'].join('/');
    title.textContent = `原版 ${layerNames} 区块`;
    const summary = document.createElement('p');
    summary.textContent = [
      `${zone.chunkGrid.width}×${zone.chunkGrid.height} 区块`,
      `${zone.tiles.width}×${zone.tiles.height} 格`,
      `${zone.vertices.width}×${zone.vertices.height} 高度顶点`,
      ...(zone.grass
        ? [`${zone.grass.presentBlocks}/${zone.grass.totalBlocks} grass 区块`]
        : []),
    ].join(' · ');
    const metrics = document.createElement('dl');
    metrics.className = 'client-terrain-metrics';
    const alignment = zone.worldAlignment;
    const rows = [
      ['高度原值', `${zone.heightStats.minRaw}–${zone.heightStats.maxRaw}`],
      ['高度接缝', `${zone.vertices.seamOverlaps} 点一致`],
      ...(zone.wStats
        ? [['w 辅助高度', `${zone.wStats.minHeight}–${zone.wStats.maxHeight}`]]
        : []),
      ['t bit7 / bit6', `${zone.tStats.bit7Count} / ${zone.tStats.bit6Count}`],
      ['lay 置位通道', `${zone.layerStats.activeChannelValues} 项`],
      ['lay 忽略高四位', `${zone.layerStats.highNibbleIgnoredCount} 字节`],
      ['区块格宽', `${zone.tileWorldSize} 世界单位`],
      ...(alignment
        ? [
            [
              '可玩世界对齐',
              `Zone ${alignment.playableZoneId} · ${alignment.coordinateMapping.scale}× 坐标尺度`,
            ],
            [
              '对齐高度顶点',
              `${alignment.heightComparison.exactCount} 相同 · 平均差 `
                + `${alignment.heightComparison.meanAbsoluteDifference.toFixed(3)} · 最大差 `
                + `${alignment.heightComparison.maxAbsoluteDifference}`,
            ],
            [
              't bit7 覆盖',
              `${alignment.tMaskComparison.intersectionCount}/`
                + `${alignment.tMaskComparison.serverForbiddenCount} 服务端禁格`,
            ],
          ]
        : []),
      ...(zone.grass
        ? [[
            'grass 区块 / 记录',
            `${zone.grass.presentBlocks}/${zone.grass.totalBlocks} · `
              + `${zone.grass.stats.records}`,
          ]]
        : []),
    ];
    for (const [label, value] of rows) {
      const term = document.createElement('dt');
      term.textContent = label;
      const description = document.createElement('dd');
      description.textContent = value;
      metrics.append(term, description);
    }
    const note = document.createElement('small');
    const notes = ['均为真实字段的派生视图；t/lay 不映射为未确认的材质或模型。'];
    if (alignment) {
      notes.push('高度与 t bit7 对照已接入可玩世界；碰撞继续使用服务端 tinfo，客户端 bit7 不直接阻挡。');
    }
    note.textContent = notes.join(' ');
    details.append(eyebrow, title, summary, metrics, note);
    card.append(previews, details);
    list.append(card);
  }
  const samples = Object.values(state.clientTerrainSamples);
  for (const sample of samples) {
    const card = document.createElement('article');
    card.className = 'client-terrain-card';
    const previews = document.createElement('div');
    previews.className = 'client-terrain-previews is-single';
    const preview = document.createElement('img');
    preview.className = 'client-terrain-preview';
    preview.src = sample.preview.dataUrl;
    preview.alt = `Zone ${sample.zoneId} ${sample.kind} 派生视图`;
    previews.append(preview);

    const details = document.createElement('div');
    details.className = 'client-terrain-details';
    const eyebrow = document.createElement('p');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = `CLIENT ZONE ${sample.zoneId} · ${sample.kind.toUpperCase()}`;
    const title = document.createElement('h3');
    const summary = document.createElement('p');
    const metrics = document.createElement('dl');
    metrics.className = 'client-terrain-metrics';
    let rows;
    let noteText;
    let atlasViewer = null;
    if (sample.kind === 'grass') {
      title.textContent = 'grass 稀疏放置记录';
      summary.textContent =
        `${sample.chunkGrid.width}×${sample.chunkGrid.height} 区块 · `
        + `每块 ${sample.gridSize}×${sample.gridSize} 字节 · `
        + `格宽 ${sample.cellWorldSize} 世界单位`;
      const codes = sample.stats.codeCounts
        .map((count, code) => ({ code, count }))
        .filter((entry) => entry.count > 0);
      const totalBlocks = sample.totalBlocks
        ?? sample.chunkGrid.width * sample.chunkGrid.height;
      const blockSummary = sample.presentBlocks === undefined
        ? `${totalBlocks}`
        : `${sample.presentBlocks} / ${totalBlocks}`;
      rows = [
        ['有效记录', `${sample.stats.records}`],
        ['code 种类', `${codes.length} / ${sample.stats.codeCounts.length}`],
        ['区块', blockSummary],
        ['来源', `Zone ${sample.zoneId}.grs`],
      ];
      noteText = '仅按已确认的字节条件与 78.125 网格公式生成坐标，不给 code 猜植物名称。';
      if (sample.atlas) {
        noteText += ' 图集只展示原配置 profile，实际客户端选择条件尚未恢复。';
        atlasViewer = createGrassAtlasViewer(sample.atlas);
      }
    } else {
      title.textContent = 'f 辅助表面存在区块';
      summary.textContent =
        `${sample.presentBlocks} / ${sample.totalBlocks} 个区块存在 f 数据 · `
        + `${sample.blockVertices}×${sample.blockVertices} uint16 顶点`;
      rows = [
        ['存在区块', `${sample.presentBlocks} / ${sample.totalBlocks}`],
        ['非零采样', `${sample.stats.nonZeroSamples}`],
        ['零值采样', `${sample.stats.zeroSamples}`],
        ['非零原值', `${sample.stats.minNonZeroRaw}–${sample.stats.maxNonZeroRaw}`],
      ];
      noteText = '仅有存在标志的区块读取 f；缺失或查询得 -10000 时回退 w。';
    }
    for (const [label, value] of rows) {
      const term = document.createElement('dt');
      term.textContent = label;
      const description = document.createElement('dd');
      description.textContent = value;
      metrics.append(term, description);
    }
    const note = document.createElement('small');
    note.textContent = noteText;
    details.append(eyebrow, title, summary, metrics, note);
    if (atlasViewer) details.append(atlasViewer);
    card.append(previews, details);
    list.append(card);
  }
}

function createGrassAtlasViewer(atlas) {
  const viewer = document.createElement('section');
  viewer.className = 'grass-atlas-viewer';
  const heading = document.createElement('p');
  heading.className = 'grass-atlas-heading';
  heading.textContent = 'grass.code 对应的原版图集区域';
  const tabs = document.createElement('div');
  tabs.className = 'grass-atlas-tabs';
  tabs.setAttribute('role', 'tablist');
  const selected = atlas.profiles.find(
    (profile) => profile.key === state.grassAtlasProfile,
  ) || atlas.profiles[0];
  for (const profile of atlas.profiles) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'grass-atlas-tab';
    button.textContent = profile.key;
    button.setAttribute('role', 'tab');
    const active = profile.key === selected.key;
    button.setAttribute('aria-selected', String(active));
    if (active) button.classList.add('is-active');
    button.addEventListener('click', () => {
      state.grassAtlasProfile = profile.key;
      renderClientTerrain();
    });
    tabs.append(button);
  }

  const grid = document.createElement('div');
  grid.className = 'grass-atlas-crops';
  for (let code = 0; code < 20; code += 1) {
    const regionIndex = Math.min(code, selected.regions.length - 1);
    const region = selected.regions[regionIndex];
    const { bounds, flags } = region;
    const scale = Math.min(72 / bounds.width, 72 / bounds.height);
    const figure = document.createElement('figure');
    figure.title =
      `${selected.sheetName} · code ${code} → region ${regionIndex} · `
      + `(${bounds.minX},${bounds.minY})–(${bounds.maxX},${bounds.maxY}) · `
      + `flags ${flags.join(', ')}`;
    const crop = document.createElement('div');
    crop.className = 'grass-atlas-crop';
    crop.style.width = `${Math.ceil(bounds.width * scale)}px`;
    crop.style.height = `${Math.ceil(bounds.height * scale)}px`;
    const image = document.createElement('img');
    image.src = selected.asset.url;
    image.alt = `${selected.sheetName} code ${region.code}`;
    image.style.width = `${selected.width * scale}px`;
    image.style.height = `${selected.height * scale}px`;
    image.style.left = `${-bounds.minX * scale}px`;
    image.style.top = `${-bounds.minY * scale}px`;
    crop.append(image);
    const caption = document.createElement('figcaption');
    caption.textContent = regionIndex === code
      ? `#${String(code).padStart(2, '0')}`
      : `#${String(code).padStart(2, '0')} → ${regionIndex}`;
    figure.append(crop, caption);
    grid.append(figure);
  }
  viewer.append(heading, tabs, grid);
  return viewer;
}

const REFERENCE_TABS = [
  ['maps', '地图'],
  ['monsters', '怪物'],
  ['characters', '职业与种族'],
  ['skills', '技能'],
  ['equipment', '装备'],
  ['progression', '经验与成长'],
];

const ZONE_ARCHIVE_STATUS_SPECS = [
  {
    status: 'playable',
    label: '活跃可玩',
    countKey: 'playable',
  },
  {
    status: 'legacy-split-merged',
    label: '旧版拆分并入',
    countKey: 'legacySplitMerged',
  },
  {
    status: 'server-only-market',
    label: '仅服务端市场',
    countKey: 'serverOnlyMarket',
  },
  {
    status: 'client-name-only',
    label: '客户端名称占位',
    countKey: 'clientNameOnly',
  },
];

function createReferenceElement(tag, className = '', text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

function appendReferenceMetrics(container, pairs) {
  const list = createReferenceElement('dl');
  for (const [label, value] of pairs) {
    const row = createReferenceElement('div');
    row.append(
      createReferenceElement('dt', '', label),
      createReferenceElement('dd', '', String(value ?? '—')),
    );
    list.append(row);
  }
  container.append(list);
}

function appendReferenceHeading(panel, title, description) {
  const heading = createReferenceElement('h3', 'reference-panel-heading', title);
  if (description) {
    heading.append(createReferenceElement('small', '', description));
  }
  panel.append(heading);
}

function referenceLevelText(level) {
  if (!level) return '等级未知';
  if (level.min === level.max) return `Lv.${level.min}`;
  return `Lv.${level.min}–${level.max}`;
}

function referenceRange(range, fallback = '—') {
  if (!range) return fallback;
  return `${range.min ?? '—'}–${range.max ?? '—'}`;
}

function renderReference() {
  const overview = $('#referenceOverview');
  const tabs = $('#referenceTabs');
  const panel = $('#referencePanel');
  overview.replaceChildren();
  tabs.replaceChildren();
  if (!state.reference) {
    overview.append(createReferenceElement(
      'p',
      'reference-loading',
      '原版系统资料暂不可用。',
    ));
    panel.replaceChildren();
    return;
  }

  const { summary } = state.reference;
  const archiveCounts = summary.maps.zoneArchiveCounts ?? {};
  const cards = [
    [
      '地图',
      `${summary.maps.playableZones} 个可进入 Zone`,
      `${summary.maps.withServerTerrain} 个真实地形 · ${summary.maps.withClientBaseMap} 个原版底图 · ${summary.maps.withClientTob} 个 .tob`,
      `${summary.maps.zones} 条客户端 Zone：${archiveCounts.playable} 活跃可玩、${archiveCounts.legacySplitMerged} 旧版拆分并入现代大区、${archiveCounts.serverOnlyMarket} 仅服务端市场、${archiveCounts.clientNameOnly} 名称占位；${summary.maps.withServerTerrain} 区服务端 height/tinfo、Zone 410 客户端对齐与原始 base 底图、${summary.maps.withClientTob} 区 .tob 已解码，边界不伪造。`,
    ],
    [
      '怪物',
      `${summary.monsters.definitions} 条 Mob 定义`,
      `${summary.monsters.spawnGroups} 个刷点 · ${summary.monsters.npcLinks} 条关联 · ${summary.monsters.patrolPaths} 条巡逻路径`,
      `当前按原版规则生成 ${summary.maps.materializedMobs} 个初始实体：${summary.maps.weightedNpcGroups} 个普通组按累计权重单选，${summary.maps.linkMobGroups} 个 LinkMob 组全量生成 ${summary.maps.linkMobEntities} 名成员；其中 ${summary.monsters.materializedWithNpcRoles} 个带原表职能。真实外观模型、血量、玩家战斗、掉落与整组重生已接入；原版 PatrolNode 真实巡逻、基础主动仇恨追击以及 E39 的 MET 范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 求援已接入运行时，逃跑/职业施法、怪物技能与动态阻挡尚未恢复。`,
    ],
    [
      '职业与种族',
      `${summary.characters.skillClassColumns.length} 个职业列`,
      `${summary.characters.mobRaceValues.length} 个 Mob 种族枚举 · ${summary.characters.mobClassValues.length} 个职业枚举`,
      '八职业与八种族名称/外观列表、CharBaseStatus 初始五维、默认资源、装备/技能/阵营关系与三国新手村投影已接入；原始证据边界与原版精确升级公式仍分别标注。',
    ],
    [
      '技能',
      `${summary.skills.definitions} 条 Skill 定义`,
      `${summary.skills.nameEntries} 条技能名称文本`,
      '原表学习等级与上限已接入学习、技能点消耗和持久化；仅 23 个显式主动映射可施放，伤害/治疗、MP、冷却与射程标为 web-replica-temporary；被动、系谱与未确认效果不猜测伤害。',
    ],
    [
      '装备',
      `${summary.equipment.definitions} 条 Item 定义`,
      `${summary.equipment.equipable} 条带装备槽位`,
      '真实槽位/等级/种族/职业限制、装备/卸下、属性叠加、击杀掉落与 NPC 买卖已接入；耐久、强化、附魔、消耗品和原版成交倍率仍待恢复。',
    ],
    [
      '经验与成长',
      `${summary.progression.levelTableRows.hp} 级 HP/MP/SP · ${summary.progression.levelTableRows.expGuideline} 级经验指引`,
      `${Object.keys(summary.progression.growthTableRows).length} 张成长表 · 3 张 SQL 经验定义表 · ${summary.progression.audit.characterSchema.tableCount} 张 CharDev DDL`,
      '真实经验门槛、HP/MP/SP 成长与升级重算已接入；击杀经验与满资源恢复为临时规则，升级不新增技能点，战功/技能经验及原版精确升级函数仍待恢复。',
    ],
  ];
  for (const [title, primary, secondary, note] of cards) {
    const card = createReferenceElement('article', 'reference-overview-card');
    card.append(
      createReferenceElement('strong', '', title),
      createReferenceElement('span', '', primary),
      createReferenceElement('small', '', `${secondary}。${note}`),
    );
    overview.append(card);
  }

  for (const [key, label] of REFERENCE_TABS) {
    const button = createReferenceElement('button', 'reference-tab', label);
    button.type = 'button';
    button.setAttribute('role', 'tab');
    const active = key === state.referenceTab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
    button.addEventListener('click', () => {
      state.referenceTab = key;
      renderReference();
    });
    tabs.append(button);
  }
  renderReferencePanel();
}

function renderReferencePanel() {
  const panel = $('#referencePanel');
  const requestId = state.referenceRequestId + 1;
  state.referenceRequestId = requestId;
  panel.replaceChildren();
  if (!state.reference) return;

  switch (state.referenceTab) {
    case 'monsters':
      renderReferenceMonsters(panel, requestId);
      break;
    case 'characters':
      renderReferenceCharacters(panel);
      break;
    case 'skills':
      renderReferenceSkills(panel, requestId);
      break;
    case 'equipment':
      renderReferenceEquipment(panel, requestId);
      break;
    case 'progression':
      renderReferenceProgression(panel);
      break;
    default:
      renderReferenceMaps(panel);
  }
}

function formatZoneArchiveNumber(value) {
  return Number(value ?? 0).toLocaleString('zh-CN');
}

function appendZoneArchiveTag(container, text, tone = 'present') {
  container.append(
    createReferenceElement('span', `zone-resource-tag is-${tone}`, text),
    ' ',
  );
}

function renderZoneArchiveSection(panel) {
  const archive = state.reference.zoneArchive ?? [];
  const archiveSummary = state.reference.zoneArchiveSummary ?? {};
  const mapSummary = state.reference.summary.maps;
  const counts = archiveSummary.counts ?? mapSummary.zoneArchiveCounts ?? {};
  const resources = archiveSummary.resources ?? mapSummary.zoneArchiveResources ?? {};
  const total = counts.total ?? archive.length;
  const section = createReferenceElement('section', 'zone-archive-section');
  appendReferenceHeading(
    section,
    `全部 ${total} 个客户端 Zone 档案`,
    '逐条对照客户端 Zone 清单、服务端 ZoneData、底图包与已导底图、TOB、客户端与服务端地形、原始 Portal 及当前导入刷点；包内存在、已解包与 Web 已接入分开标注。',
  );

  const statusSummary = createReferenceElement('div', 'zone-archive-summary');
  for (const spec of ZONE_ARCHIVE_STATUS_SPECS) {
    const item = createReferenceElement('div', 'zone-archive-summary-item');
    item.dataset.status = spec.status;
    item.append(
      createReferenceElement('strong', '', String(counts[spec.countKey] ?? 0)),
      createReferenceElement('span', '', spec.label),
    );
    statusSummary.append(item);
  }
  section.append(statusSummary);

  section.append(createReferenceElement(
    'p',
    'zone-archive-explainer',
    `${counts.playable ?? 0} 个活跃可玩；${counts.legacySplitMerged ?? 0} 个旧版拆分地图按服务端边界并入现代大区（100–104→199、200–204→299、300–304→399、400–409→499、500–503→599）；${counts.serverOnlyMarket ?? 0} 个 420 仅服务端自由市场；${counts.clientNameOnly ?? 0} 个 1/107 仅客户端名称占位。旧版行的“当前刷点 0”仅表示未进入当前可玩世界导入范围，不代表原版无刷点。`,
  ));

  const overview = createReferenceElement(
    'article',
    'reference-card zone-archive-overview',
  );
  overview.append(
    createReferenceElement('h3', '', '资源覆盖与导入边界'),
    createReferenceElement(
      'p',
      '',
      '“底图包 / TOB / 客户端地形”表示 GRS 包内存在或已解包；当前只有 Zone 410 的 base410.png 与客户端地形已完成服务端对齐并接入可玩世界，Zone 100 客户端地形已解包但尚未对齐。',
    ),
  );
  appendReferenceMetrics(overview, [
    [
      'ZoneData / 服务端地形',
      `${resources.serverZoneData ?? 0} / ${resources.serverTerrainImported ?? 0}`,
    ],
    [
      '底图包 / 已导底图',
      `${resources.clientBaseMapInPackage ?? 0} / ${resources.clientBaseMapImported ?? 0}（base410.png）`,
    ],
    [
      'TOB 解码',
      `${resources.clientTobDecoded ?? 0} 区 · ${formatZoneArchiveNumber(resources.clientTobRecords)} 条`,
    ],
    [
      '客户端地形（解包 / 对齐）',
      `${resources.clientTerrainArchive ?? 0} / ${resources.clientTerrainAligned ?? 0}`,
    ],
    [
      '原始 Portal',
      `${resources.originalPortalRows ?? 0} 条 · ${resources.zonesWithOriginalPortals ?? 0} 区`,
    ],
    [
      '当前导入刷点',
      `${formatZoneArchiveNumber(resources.importedSpawnGroups)} 组 · ${resources.zonesWithImportedSpawnGroups ?? 0} 区`,
    ],
  ]);
  section.append(overview);

  const tableWrap = createReferenceElement('div', 'zone-archive-table-wrap');
  tableWrap.tabIndex = 0;
  tableWrap.setAttribute('aria-label', `${total} 个客户端 Zone 档案表（可横向滚动）`);
  const table = createReferenceElement('table', 'zone-archive-table');
  table.setAttribute('aria-label', `全部 ${total} 个客户端 Zone 档案`);
  const thead = createReferenceElement('thead');
  const headerRow = createReferenceElement('tr');
  for (const [label, className] of [
    ['Zone', ''],
    ['名称', ''],
    ['状态', ''],
    ['现代归属', ''],
    ['客户端资源', ''],
    ['服务端数据', ''],
    ['Portal', 'zone-archive-number'],
    ['当前刷点', 'zone-archive-number'],
    ['说明', ''],
  ]) {
    const headerCell = createReferenceElement('th', className, label);
    headerCell.scope = 'col';
    headerRow.append(headerCell);
  }
  thead.append(headerRow);

  const tbody = createReferenceElement('tbody');
  for (const entry of archive) {
    const row = createReferenceElement('tr', 'zone-archive-row');
    row.dataset.zoneId = entry.id;
    row.dataset.zoneStatus = entry.status;
    if (entry.activeZoneId) row.dataset.activeZoneId = entry.activeZoneId;

    const idCell = createReferenceElement('td', 'zone-archive-id', `Zone ${entry.id}`);
    const nameCell = createReferenceElement('td', 'zone-archive-name');
    nameCell.append(
      createReferenceElement('span', '', entry.name),
      createReferenceElement(
        'small',
        '',
        `${entry.clientDimensions.width}×${entry.clientDimensions.height}`,
      ),
    );
    const statusCell = createReferenceElement('td', 'zone-archive-status-cell');
    const statusPill = createReferenceElement(
      'span',
      'zone-archive-status',
      entry.statusLabel,
    );
    statusPill.dataset.status = entry.status;
    statusCell.append(statusPill);

    const ownerCell = createReferenceElement('td', 'zone-archive-owner');
    if (entry.activeZoneId) {
      ownerCell.append(
        createReferenceElement(
          'span',
          '',
          `${entry.activeZoneId} ${entry.activeZoneName ?? ''}`.trim(),
        ),
      );
      if (entry.activeZoneId !== entry.id) {
        ownerCell.append(createReferenceElement(
          'small',
          '',
          entry.status === 'server-only-market' ? '自由城关联' : '并入大区',
        ));
      }
    } else {
      ownerCell.textContent = '—';
    }

    const clientCell = createReferenceElement('td', 'zone-archive-client');
    const clientTags = createReferenceElement('div', 'zone-archive-cell-tags');
    const coverage = entry.resourceCoverage;
    if (coverage.clientBaseMapInPackage) {
      appendZoneArchiveTag(clientTags, '底图包');
    }
    if (coverage.clientBaseMapImported) {
      appendZoneArchiveTag(clientTags, `base${entry.id}.png 已导`, 'active');
    }
    if (coverage.clientTobDecoded) {
      appendZoneArchiveTag(
        clientTags,
        `TOB ${formatZoneArchiveNumber(coverage.clientTobRecords)} 条`,
      );
    }
    if (coverage.clientTerrainArchive) {
      appendZoneArchiveTag(
        clientTags,
        coverage.clientTerrainAligned ? '客户端地形已对齐' : '客户端地形未对齐',
        coverage.clientTerrainAligned ? 'active' : 'neutral',
      );
    }
    if (!clientTags.childElementCount) {
      appendZoneArchiveTag(clientTags, '无底图 / TOB / 地形', 'missing');
    }
    clientCell.append(clientTags);

    const serverCell = createReferenceElement('td', 'zone-archive-server');
    const serverTags = createReferenceElement('div', 'zone-archive-cell-tags');
    if (coverage.serverZoneData) {
      appendZoneArchiveTag(serverTags, 'ZoneData');
      appendZoneArchiveTag(
        serverTags,
        coverage.serverTerrainImported ? '服务端地形已导入' : '地形未导入',
        coverage.serverTerrainImported ? 'active' : 'neutral',
      );
    } else {
      appendZoneArchiveTag(serverTags, '无 ZoneData', 'missing');
    }
    serverCell.append(serverTags);

    const portalCell = createReferenceElement(
      'td',
      'zone-archive-number zone-archive-portal',
      formatZoneArchiveNumber(entry.portalCount),
    );
    portalCell.dataset.value = String(entry.portalCount);
    const spawnCell = createReferenceElement(
      'td',
      'zone-archive-number zone-archive-spawns',
      formatZoneArchiveNumber(coverage.importedSpawnGroups),
    );
    spawnCell.dataset.value = String(coverage.importedSpawnGroups);

    const reasonCell = createReferenceElement('td', 'zone-archive-reason');
    reasonCell.append(
      createReferenceElement('span', '', entry.reason),
      createReferenceElement('small', '', entry.mappingBasis),
    );

    row.append(
      idCell,
      nameCell,
      statusCell,
      ownerCell,
      clientCell,
      serverCell,
      portalCell,
      spawnCell,
      reasonCell,
    );
    tbody.append(row);
  }
  table.append(thead, tbody);
  tableWrap.append(table);
  section.append(createReferenceElement(
    'p',
    'zone-archive-scroll-hint',
    '窄屏可在表格区域内左右滑动查看完整列，表头保持固定。',
  ));
  section.append(tableWrap);
  panel.append(section);
}

function renderReferenceMaps(panel) {
  const network = state.reference.travel;
  const mapSummary = state.reference.summary.maps;
  appendReferenceHeading(
    panel,
    `可进入地图与全大陆传送网络（${mapSummary.playableZones}/${mapSummary.zones} Zone）`,
    '原版 NewWorld.ZoningPoint 恢复 17 条双向边，Zone 499↔410 由组合区子区映射解释；票券条件已归档，Web 运行时当前临时放行且不扣除票券。',
  );
  const networkCard = createReferenceElement('article', 'reference-card reference-travel-overview');
  networkCard.append(
    createReferenceElement('h3', '', '17 张可玩地图已全部互通'),
    createReferenceElement(
      'p',
      '',
      `${network.stats.nodes} 个可玩节点 · ${network.stats.edges} 条相邻路线 · 每张地图均生成相邻实体传送门，三国新手村到任意节点最多 4 跳。`,
    ),
  );
  appendReferenceMetrics(networkCard, [
    ['有向实体门', mapSummary.directionGateCount],
    ['有锚点节点', `${mapSummary.travelAnchorNodes}（含三国投影锚点）`],
    ['原始 Portal 行', `${mapSummary.portalCountInPlayableZones}（仅当前可玩 Zone）`],
    [
      '路线证据',
      `ZoningPoint ${mapSummary.zoningPointEdges} · 组合区 ${mapSummary.combinedZoneMappingEdges} · Web 临时 ${mapSummary.webDerivedEdges}`,
    ],
    [
      '票券条件',
      `${mapSummary.ticketRequiredEdges} 条边 / ${mapSummary.ticketRequiredDirections} 个方向（暂未强制扣除）`,
    ],
    ['三国新手村', network.starterVillages.map((village) => (
      `${village.countryName}·${village.villageName} → Zone ${village.zoneId}`
    )).join('；')],
  ]);
  panel.append(networkCard);
  const grid = createReferenceElement('div', 'reference-grid');
  for (const map of state.reference.maps) {
    const card = createReferenceElement('article', 'reference-card');
    const header = createReferenceElement('header');
    header.append(
      createReferenceElement('h3', '', `${map.name} · Zone ${map.id}`),
      createReferenceElement('span', '', `${map.dimensions.width}×${map.dimensions.height}`),
    );
    card.append(header);
    card.append(createReferenceElement(
      'p',
      '',
      `出生 (${map.spawn.x}, ${map.spawn.y}) · ${map.directionGateCount} 个相邻实体门 · 原始 Portal 表 ${map.originalPortalCount} 条 · ${map.spawnGroups} 个刷点组 · ${map.patrolPaths} 条巡逻路径`,
    ));
    const neighbors = map.travelNeighbors ?? [];
    const zoningPointNeighborEdges = neighbors.filter(
      (neighbor) => neighbor.directZoningPoint,
    ).length;
    const combinedZoneNeighborEdges = neighbors.filter(
      (neighbor) => neighbor.combinedZoneMapping,
    ).length;
    const derivedNeighborEdges = neighbors.filter(
      (neighbor) => neighbor.webDerived,
    ).length;
    const ticketNeighbors = neighbors.filter(
      (neighbor) => neighbor.ticketRequired,
    );
    const metrics = [
      [
        '可玩传送网络',
        neighbors.length > 0
          ? neighbors.map((neighbor) => `${neighbor.zoneId} ${neighbor.name}`).join('、')
          : '无',
      ],
      [
        '实体门与证据',
        `${map.directionGateCount} 个（锚点 ${map.exactAnchorGateCount}）· ZoningPoint ${zoningPointNeighborEdges} / 组合区 ${combinedZoneNeighborEdges} / Web 临时 ${derivedNeighborEdges}`,
      ],
      ...(ticketNeighbors.length > 0
        ? [[
            '票券入口',
            ticketNeighbors.map(
              (neighbor) => `${neighbor.zoneId} 需物品 ${neighbor.ticket?.needItemId}${neighbor.ticket?.item?.localizedName ? ` ${neighbor.ticket.item.localizedName}` : ''}（暂未强制扣除）`,
            ).join('；'),
          ]]
        : []),
      [
        '三国新手村',
        map.travelNode?.starterVillage
          ? `${map.travelNode.countryName} · ${map.travelNode.villageName} · CreateLocID ${map.starterCreateLocationId ?? '—'}`
          : '—',
      ],
      [
        '服务端地形',
        map.terrain
          ? `${map.terrain.width}×${map.terrain.height} · 禁格 ${map.terrain.forbiddenCount}`
          : '未导入',
      ],
      ['客户端对齐', map.clientTerrain ? '已对齐' : '无对应数据'],
      [
        '客户端底图',
        map.clientMap?.basePng
          ? `${map.clientMap.basePng.header.width}×${map.clientMap.basePng.header.height} · ${map.clientMap.basePng.entryName}`
          : '无',
      ],
      [
        '客户端 .tob',
        map.clientMap?.tob
          ? `${map.clientMap.tob.entryName} · ${map.clientMap.tob.recordCount} 条`
          : '无',
      ],
      ['NPC 关联', map.npcLinks],
      [
        '初始实体（含服务 NPC）',
        `${map.materializedMobs}（${map.materializedNpcRoleEntities}）`,
      ],
      [
        '刷点策略',
        `加权 ${map.weightedNpcGroups} 组 + LinkMob ${map.linkMobGroups} 组（${map.linkMobEntities} 成员）`,
      ],
      [
        '真实巡逻',
        `${map.patrolPaths} 路径 · ${map.patrolNodes} 节点 · ${map.groupsWithPatrolPath} 刷点组`,
      ],
    ];
    appendReferenceMetrics(card, metrics);
    grid.append(card);
  }
  panel.append(grid);
  panel.append(createReferenceElement(
    'p',
    'reference-note',
    '传送网络覆盖当前 17 张活跃地图；另有 29 条旧版拆分 Zone、1 条仅服务端自由市场 Zone（420）和 2 条客户端名称占位（1、107），详见下方 49 项档案。Zone 410 只展示原始 base410.png，未与 decal/lg 或 .tob 做像素叠图。',
  ));
  renderZoneArchiveSection(panel);
}

function renderReferenceMonsters(panel, requestId) {
  const { summary } = state.reference;
  appendReferenceHeading(
    panel,
    '真实 Mob 定义与刷点引用',
    '名称、等级、资源、攻击、掉落和定位类型来自 Mob 表；刷点按加权单选或 LinkMob 全量生成。真实外观模型、玩家战斗、掉落、整组重生以及原版 PatrolNode 真实巡逻与基础主动仇恨追击已接入；E39 的 MET 范围缩放、10 点初始仇恨、60 tick 衰减与 LinkMob 求援已接入运行时，逃跑/职业施法、怪物技能与动态阻挡尚未恢复。',
  );
  const chips = createReferenceElement('div', 'reference-chip-row');
  chips.append(
    createReferenceElement(
      'span',
      'reference-chip',
      `PatrolNode ${summary.patrol.counts.paths} 路径 / ${summary.patrol.counts.rows} 节点`,
    ),
    createReferenceElement(
      'span',
      'reference-chip',
      `巡逻刷点 ${summary.patrol.references.matchedSpawnGroups} / ${summary.patrol.references.spawnGroupReferences} 命中`,
    ),
    createReferenceElement(
      'span',
      'reference-chip',
      `未匹配路径 ${summary.patrol.references.unmatchedPathKeys.length}`,
    ),
  );
  for (const [type, count] of Object.entries(summary.monsters.types)) {
    chips.append(createReferenceElement('span', 'reference-chip', `${type} ${count}`));
  }
  for (const [type, count] of Object.entries(summary.monsters.positionTypes)) {
    chips.append(createReferenceElement(
      'span',
      'reference-chip',
      `position_type ${type} ${count}`,
    ));
  }
  panel.append(chips);

  const form = createReferenceElement('form', 'reference-toolbar');
  const input = createReferenceElement('input');
  input.type = 'search';
  input.maxLength = 80;
  input.placeholder = '搜索怪物名称、ID、类型或种族';
  input.value = state.referenceQueries.monsters;
  const submit = createReferenceElement('button', 'reference-tab is-active', '筛选怪物');
  submit.type = 'submit';
  form.append(input, submit);
  const results = createReferenceElement('div', 'reference-grid');
  results.append(createReferenceElement('p', 'reference-loading', '正在读取真实 Mob 定义…'));
  const footer = createReferenceElement('div');
  panel.append(form, results, footer);

  const load = async (query) => {
    state.referenceQueries.monsters = query;
    footer.replaceChildren();
    results.replaceChildren(createReferenceElement('p', 'reference-loading', '正在读取真实 Mob 定义…'));
    try {
      const response = await api(
        `/api/mobs?query=${encodeURIComponent(query)}&limit=12`,
      );
      if (state.referenceRequestId !== requestId) return;
      results.replaceChildren();
      if (response.items.length === 0) {
        results.append(createReferenceElement('p', 'reference-loading', '没有匹配的 Mob。'));
        return;
      }
      for (const mob of response.items) {
        const card = createReferenceElement('article', 'reference-card');
        const header = createReferenceElement('header');
        header.append(
          createReferenceElement('h3', '', mob.name || `Mob #${mob.id}`),
          createReferenceElement('span', '', `#${mob.id} · ${referenceLevelText(mob.level)}`),
        );
        card.append(header);
        card.append(createReferenceElement(
          'p',
          '',
          `${mob.type ?? '类型未标'} · 种族 ${mob.race ?? '未标'} · 职业 ${mob.class ?? '未标'} · ${mob.positionType ?? '定位未知'}`,
        ));
        appendReferenceMetrics(card, [
          ['基础 HP', mob.baseHp ?? '—'],
          ['手攻', referenceRange(mob.handDamage)],
          ['模型 ID', mob.model ?? '—'],
          ['掉落槽', mob.dropCount],
          ['关联刷点组', mob.spawnGroups],
          ['可生成候选组', mob.materializedGroups],
        ]);
        results.append(card);
      }
      const note = createReferenceElement(
        'p',
        'reference-note',
        `显示 ${response.items.length} / ${response.total} 条匹配结果；当前按名称、ID、类型和种族检索。`,
      );
      footer.append(note);
    } catch (error) {
      if (state.referenceRequestId !== requestId) return;
      results.replaceChildren(createReferenceElement('p', 'reference-loading', error.message));
    }
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    load(input.value.trim());
  });
  load(state.referenceQueries.monsters);
}

function renderReferenceCharacters(panel) {
  const { characters } = state.reference.summary;
  appendReferenceHeading(
    panel,
    '职业与种族的已确认资料',
    'Mob.race / Mob.class 前 8 项、Skill 职业列、strdef 名称与 lookcode 编号可按顺序互证；CharBaseStatus、建角初始资源、默认配置与三国新手村投影已接入。',
  );
  const grid = createReferenceElement('div', 'reference-grid');

  const classCatalogCard = createReferenceElement('article', 'reference-card');
  classCatalogCard.append(createReferenceElement('h3', '', '八职业名称与外观块'));
  classCatalogCard.append(createReferenceElement(
    'p',
    '',
    '内部键来自 Mob.class；中文名取自 strdef.txt，lookcode 标题保留原用词差异。外观记录数为源码中真实数据行数。',
  ));
  const classCatalogTable = createReferenceElement('table', 'reference-class-table');
  classCatalogTable.innerHTML = '<thead><tr><th>#</th><th>内部键</th><th>strdef 名称</th><th>lookcode 名称</th><th>外观记录</th></tr></thead>';
  const classCatalogBody = document.createElement('tbody');
  for (const entry of characters.classCatalog) {
    const row = document.createElement('tr');
    row.append(
      createReferenceElement('td', '', entry.index),
      createReferenceElement('td', '', entry.key),
      createReferenceElement('td', '', entry.name),
      createReferenceElement('td', '', entry.lookcodeName ?? '—'),
      createReferenceElement('td', '', entry.appearanceRecordCount),
    );
    classCatalogBody.append(row);
  }
  classCatalogTable.append(classCatalogBody);
  classCatalogCard.append(classCatalogTable);
  grid.append(classCatalogCard);

  const classesCard = createReferenceElement('article', 'reference-card');
  classesCard.append(createReferenceElement('h3', '', '八职业 × 技能学习门槛'));
  classesCard.append(createReferenceElement(
    'p',
    '',
    '仅统计 max_skill_level > 0 的开放技能；原始 101/0 不可学哨兵仍保留在技能明细中，但不计入此范围。',
  ));
  const classTable = createReferenceElement('table', 'reference-class-table');
  classTable.innerHTML = '<thead><tr><th>职业键</th><th>开放技能</th><th>开放技能 min 范围</th><th>最高技能等级</th></tr></thead>';
  const classBody = document.createElement('tbody');
  for (const [className, info] of Object.entries(characters.skillClassSummary)) {
    const row = document.createElement('tr');
    row.append(
      createReferenceElement('td', '', className),
      createReferenceElement('td', '', info.offered),
      createReferenceElement('td', '', info.minLearnLevelRange.join('–')),
      createReferenceElement('td', '', info.maxSkillLevel),
    );
    classBody.append(row);
  }
  classTable.append(classBody);
  classesCard.append(classTable);
  grid.append(classesCard);

  const racesCard = createReferenceElement('article', 'reference-card');
  racesCard.append(createReferenceElement('h3', '', '八种族名称、外观块与性别'));
  racesCard.append(createReferenceElement(
    'p',
    '',
    `Mob.race 前 8 项与 strdef 名称、lookcode RM/RW/RB 编号对应；性别文本：${characters.genderNames.join(' / ')}。`,
  ));
  const raceCatalogTable = createReferenceElement('table', 'reference-class-table');
  raceCatalogTable.innerHTML = '<thead><tr><th>#</th><th>内部键</th><th>strdef 名称</th><th>lookcode 名称</th><th>外观记录</th></tr></thead>';
  const raceCatalogBody = document.createElement('tbody');
  for (const entry of characters.raceCatalog) {
    const row = document.createElement('tr');
    row.append(
      createReferenceElement('td', '', entry.index),
      createReferenceElement('td', '', entry.key),
      createReferenceElement('td', '', entry.name),
      createReferenceElement('td', '', entry.lookcodeNames.join(' / ')),
      createReferenceElement('td', '', entry.appearanceRecordCount),
    );
    raceCatalogBody.append(row);
  }
  raceCatalogTable.append(raceCatalogBody);
  racesCard.append(raceCatalogTable);
  const rawEnums = createReferenceElement('details');
  rawEnums.append(createReferenceElement('summary', '', '查看 Mob.race 与 Item.race 全部原始枚举'));
  const mobRaceLabel = createReferenceElement('p', '', `Mob.race（${characters.mobRaceValues.length} 项）`);
  const raceChips = createReferenceElement('div', 'reference-chip-row');
  for (const race of characters.mobRaceValues) {
    raceChips.append(createReferenceElement('span', 'reference-chip', race));
  }
  const itemRaceLabel = createReferenceElement('p', '', `Item.race（${characters.itemRaceValues.length} 项）`);
  const itemRaceChips = createReferenceElement('div', 'reference-chip-row');
  for (const race of characters.itemRaceValues) {
    itemRaceChips.append(createReferenceElement('span', 'reference-chip', race));
  }
  rawEnums.append(mobRaceLabel, raceChips, itemRaceLabel, itemRaceChips);
  racesCard.append(rawEnums);
  grid.append(racesCard);

  const descriptionsCard = createReferenceElement('article', 'reference-card');
  descriptionsCard.append(createReferenceElement('h3', '', '原文描述顺序与冲突'));
  descriptionsCard.append(createReferenceElement(
    'p',
    '',
    'strdef.txt 的旧内部标识顺序与表枚举不同，因此描述按原文件顺序逐项保留，不按上方编号强行配对。',
  ));
  for (const [label, entries] of [
    ['种族描述（原标顺序）', characters.sourceDescriptionOrder.races],
    ['职业描述（原标顺序）', characters.sourceDescriptionOrder.classes],
  ]) {
    const details = createReferenceElement('details');
    details.append(createReferenceElement('summary', '', label));
    const table = createReferenceElement('table', 'reference-class-table');
    table.innerHTML = '<thead><tr><th>原标识</th><th>原文描述</th></tr></thead>';
    const body = document.createElement('tbody');
    for (const entry of entries) {
      const row = document.createElement('tr');
      row.append(
        createReferenceElement('td', '', entry.identifier),
        createReferenceElement('td', 'reference-description-cell', entry.description),
      );
      body.append(row);
    }
    table.append(body);
    details.append(table);
    descriptionsCard.append(details);
  }
  grid.append(descriptionsCard);

  const evidenceCard = createReferenceElement('article', 'reference-card');
  evidenceCard.append(createReferenceElement('h3', '', '建角证据与当前接入'));
  evidenceCard.append(createReferenceElement(
    'p',
    '',
    'CharBaseStatus 八行、64 组种族×职业初始资源、默认物品/技能/法术书/快捷栏、阵营关系与 CreateLocID 1/3/5 三国新手村投影均已归档并接入建角事务。CharDev.sql 只有旧版 DDL 且与 zoned 字段有漂移，只作为版本差异证据，不直接当迁移脚本。',
  ));
  appendReferenceMetrics(evidenceCard, [
    ['Skill 职业列', characters.skillClassColumns.join(', ')],
    ['Mob.class 枚举', characters.mobClassValues.join(', ')],
    ['CharBaseStatus 行数据', `${characters.characterInitialization.races} / 8 个种族`],
    ['初始资源组合', characters.characterInitialization.resources],
    ['角色初始化状态', characters.characterCreationDataStatus],
  ]);
  grid.append(evidenceCard);
  panel.append(grid);
}

function renderReferenceSkills(panel, requestId) {
  const { skills } = state.reference.summary;
  appendReferenceHeading(
    panel,
    'Skill.frm/MYD 八职业定义',
    '65 条定义与 594 条名称文本已合并；职业与等级门槛已接入学习，仅显式映射的主动技能可施放，其余技能返回证据分类且禁止猜测伤害。',
  );
  const chips = createReferenceElement('div', 'reference-chip-row');
  chips.append(createReferenceElement('span', 'reference-chip', `定义 ${skills.definitions}`));
  chips.append(createReferenceElement('span', 'reference-chip', `名称 ${skills.nameEntries}`));
  for (const className of skills.classColumns) {
    chips.append(createReferenceElement('span', 'reference-chip', className));
  }
  panel.append(chips);

  const form = createReferenceElement('form', 'reference-toolbar');
  const input = createReferenceElement('input');
  input.type = 'search';
  input.maxLength = 80;
  input.placeholder = '搜索技能名称、SkillID 或名称 ID';
  input.value = state.referenceQueries.skills;
  const submit = createReferenceElement('button', 'reference-tab is-active', '筛选技能');
  submit.type = 'submit';
  form.append(input, submit);
  const results = createReferenceElement('div', 'reference-grid');
  results.append(createReferenceElement('p', 'reference-loading', '正在读取真实 Skill 定义…'));
  const footer = createReferenceElement('div');
  panel.append(form, results, footer);

  const load = async (query) => {
    state.referenceQueries.skills = query;
    footer.replaceChildren();
    results.replaceChildren(createReferenceElement('p', 'reference-loading', '正在读取真实 Skill 定义…'));
    try {
      const response = await api(
        `/api/skills?query=${encodeURIComponent(query)}&limit=12`,
      );
      if (state.referenceRequestId !== requestId) return;
      results.replaceChildren();
      if (response.items.length === 0) {
        results.append(createReferenceElement('p', 'reference-loading', '没有匹配的技能。'));
        return;
      }
      for (const skill of response.items) {
        const card = createReferenceElement('article', 'reference-card');
        const header = createReferenceElement('header');
        header.append(
          createReferenceElement('h3', '', skill.name || `Skill #${skill.id}`),
          createReferenceElement('span', '', `#${skill.id} · 图标 ${skill.iconId}`),
        );
        card.append(header);
        const offered = Object.values(skill.classes).filter(
          (entry) => entry.maxSkillLevel > 0,
        ).length;
        card.append(createReferenceElement(
          'p',
          '',
          `名称 ID ${skill.nameId} · classMask ${skill.classMask} → ${skill.classLabels.join(', ')} · ${offered} 个职业列有非零等级上限`,
        ));
        const runtime = skill.runtime;
        if (runtime) {
          const runtimeLabel = runtime.category === 'active'
            ? '主动 · Web 临时效果映射，可施放'
            : runtime.category === 'passive'
              ? '被动技巧 · 仅学习记录，属性公式未猜测'
              : runtime.category === 'skill-family'
                ? '技能系谱 · 仅学习记录，不可直接施放'
                : runtime.category === 'system-only'
                  ? '系统专用 · 不向玩家开放'
                  : '原版效果待确认 · 不可施放';
          card.append(createReferenceElement(
            'p',
            'reference-note',
            `${runtimeLabel} · 证据 ${runtime.evidenceLevel} · ${runtime.evidenceNote}`,
          ));
        }
        const details = createReferenceElement('details');
        const summary = createReferenceElement('summary', '', '查看八职业学习等级与上限');
        const table = createReferenceElement('table', 'reference-class-table');
        table.innerHTML = '<thead><tr><th>职业</th><th>学习等级</th><th>上限</th></tr></thead>';
        const body = document.createElement('tbody');
        for (const [className, info] of Object.entries(skill.classes)) {
          const row = document.createElement('tr');
          const levelCell = createReferenceElement('td', '', info.minLearnLevel);
          if (info.sourceDescription && info.sourceDescription !== '0') {
            levelCell.title = info.sourceDescription;
          }
          row.append(
            createReferenceElement('td', '', className),
            levelCell,
            createReferenceElement('td', '', info.maxSkillLevel),
          );
          body.append(row);
        }
        table.append(body);
        details.append(summary, table);
        card.append(details);
        results.append(card);
      }
      footer.append(createReferenceElement(
        'p',
        'reference-note',
        `显示 ${response.items.length} / ${response.total} 条匹配结果；非零学习等级与上限均来自原表；当前只有 23 个显式主动技能有 web-replica-temporary 效果映射，未闭合技能不会回退为伤害。`,
      ));
    } catch (error) {
      if (state.referenceRequestId !== requestId) return;
      results.replaceChildren(createReferenceElement('p', 'reference-loading', error.message));
    }
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    load(input.value.trim());
  });
  load(state.referenceQueries.skills);
}

function renderReferenceEquipment(panel, requestId) {
  const { equipment } = state.reference.summary;
  appendReferenceHeading(
    panel,
    'Item 装备与物品目录',
    `共 ${equipment.definitions} 条定义，其中 ${equipment.equipable} 条带非零装备槽位掩码；不把外观字段猜作战力。`,
  );
  const chips = createReferenceElement('div', 'reference-chip-row');
  for (const [category, count] of Object.entries(equipment.categories)) {
    chips.append(createReferenceElement('span', 'reference-chip', `${category} ${count}`));
  }
  panel.append(chips);

  const form = createReferenceElement('form', 'reference-toolbar');
  const category = createReferenceElement('select');
  const allCategories = [['', '全部分类'], ...Object.keys(equipment.categories).map((key) => [key, key])];
  for (const [value, label] of allCategories) {
    const option = createReferenceElement('option', '', label);
    option.value = value;
    option.selected = value === state.referenceEquipmentCategory;
    category.append(option);
  }
  const input = createReferenceElement('input');
  input.type = 'search';
  input.maxLength = 80;
  input.placeholder = '搜索名称、ID、分类或武器类型';
  input.value = state.referenceQueries.equipment;
  const submit = createReferenceElement('button', 'reference-tab is-active', '筛选装备');
  submit.type = 'submit';
  form.append(category, input, submit);
  const results = createReferenceElement('div', 'reference-grid');
  results.append(createReferenceElement('p', 'reference-loading', '正在读取真实 Item 定义…'));
  const footer = createReferenceElement('div');
  panel.append(form, results, footer);

  const load = async () => {
    state.referenceQueries.equipment = input.value.trim();
    state.referenceEquipmentCategory = category.value;
    footer.replaceChildren();
    results.replaceChildren(createReferenceElement('p', 'reference-loading', '正在读取真实 Item 定义…'));
    try {
      const response = await api(
        `/api/items?category=${encodeURIComponent(category.value)}&query=${encodeURIComponent(state.referenceQueries.equipment)}&limit=12`,
      );
      if (state.referenceRequestId !== requestId) return;
      results.replaceChildren();
      if (response.items.length === 0) {
        results.append(createReferenceElement('p', 'reference-loading', '没有匹配的物品。'));
        return;
      }
      for (const item of response.items) {
        const card = createReferenceElement('article', 'reference-card');
        const header = createReferenceElement('header');
        header.append(
          createReferenceElement('h3', '', item.name || `Item #${item.id}`),
          createReferenceElement('span', '', `#${item.id} · ${item.category ?? '未分类'}`),
        );
        card.append(header);
        card.append(createReferenceElement(
          'p',
          '',
          `装备槽位：${item.equipmentSlots.length ? item.equipmentSlots.join(' / ') : '无'} · 武器类型 ${item.weaponType ?? '—'} · 攻击类型 ${item.attackType ?? '—'}`,
        ));
        const hasDamage = item.weaponDamage
          && (item.weaponDamage.min !== 0 || item.weaponDamage.max !== 0);
        appendReferenceMetrics(card, [
          ['需求等级', item.compatibleLevel],
          ['武器伤害', hasDamage ? referenceRange(item.weaponDamage) : '—'],
          ['护甲 AC', item.armorAc ?? 0],
          ['价格', item.cost ?? 0],
          ['重量', item.weight ?? 0],
          ['模型 / 图标', `${item.model ?? '—'} / ${item.icon ?? '—'}`],
        ]);
        results.append(card);
      }
      footer.append(createReferenceElement(
        'p',
        'reference-note',
        `显示 ${response.items.length} / ${response.total} 条匹配结果；装备/卸下与属性叠加已接入；耐久、强化、附魔、消耗品及原版交易倍率尚未恢复，当前 NPC 成交为临时规则。`,
      ));
    } catch (error) {
      if (state.referenceRequestId !== requestId) return;
      results.replaceChildren(createReferenceElement('p', 'reference-loading', error.message));
    }
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    load();
  });
  category.addEventListener('change', load);
  load();
}

function renderReferenceProgression(panel) {
  const { progression } = state.reference;
  appendReferenceHeading(
    panel,
    '成长矩阵与经验原表',
    '保留原始列名（包括 hp/mp/sp 表中的 warkock 拼写）与数值差异；真实门槛驱动的升级已接入，临时击杀经验/奖励规则与未恢复的原版函数分开标注。',
  );
  const grid = createReferenceElement('div', 'reference-progression-grid');
  const audit = progression.audit;
  const auditCard = createReferenceElement('article', 'reference-progression');
  auditCard.append(createReferenceElement('h3', '', '源表完整性与差异核验'));
  auditCard.append(createReferenceElement(
    'small',
    '',
    '全部统计直接从已导入的文本表与 CharDev SQL 行计算；差异保留展示，不擅自修正。',
  ));
  appendReferenceMetrics(auditCard, [
    [
      'exp_guideline 200 行',
      `1–100 完整 ${audit.expGuideline.completeRows} 行 · 101–200 空值 ${audit.expGuideline.nullValueRows} 行`,
    ],
    [
      'level_def 对经验指引',
      `${audit.levelDef.pointMatchesAgainstGuideline}/${audit.levelDef.rows} 一致；差异等级 ${audit.levelDef.pointMismatchLevels.join(', ') || '无'}`,
    ],
    [
      'level_def 累计',
      `${audit.levelDef.sumMatches}/${audit.levelDef.rows} 严格等于前级累计`,
    ],
    [
      'warlevel_def 累计',
      `点值 ${audit.warlevelDef.pointMatchesAgainstWarExp}/${audit.warlevelDef.comparedPointRows} 一致；累计 ${audit.warlevelDef.sumMismatches}/${audit.warlevelDef.rows} 行不一致 · 最大绝对差 ${audit.warlevelDef.maxAbsoluteSumDelta}`,
    ],
    [
      'skill_def 累计',
      `点值 ${audit.skillDef.pointMatchesAgainstSkillExp}/${audit.skillDef.comparedPointRows} 一致；累计 ${audit.skillDef.sumMatches}/${audit.skillDef.rows} 严格吻合`,
    ],
    [
      'skill_exp 饱和区',
      `L${audit.skillExp.saturatedFromLevel}–1000 共 ${audit.skillExp.saturatedRows} 行 = ${audit.skillExp.saturatedValue}`,
    ],
    [
      'CharDev.sql',
      `${audit.characterSchema.tableCount} 表 · ${audit.characterSchema.insertCount} 行 INSERT；CharBaseStatus 由独立源表归档 ${state.reference.summary.characters.characterInitialization.races} 个种族`,
    ],
  ]);
  grid.append(auditCard);
  const tables = [
    ['hp', progression.levelTables.hp],
    ['mp', progression.levelTables.mp],
    ['sp', progression.levelTables.sp],
    ['expGuideline', progression.levelTables.expGuideline],
    ['hpRegen', progression.growthTables.hpRegen],
    ['mpRegen', progression.growthTables.mpRegen],
    ['spRegen', progression.growthTables.spRegen],
    ['warExp', progression.growthTables.warExp],
    ['skillExp', progression.growthTables.skillExp],
    ['skillPoint', progression.growthTables.skillPoint],
    ['level_def · SQL', progression.legacyTables.levelDef],
    ['warlevel_def · SQL', progression.legacyTables.warlevelDef],
    ['skill_def · SQL', progression.legacyTables.skillDef],
  ];
  for (const [name, table] of tables) {
    const card = createReferenceElement('article', 'reference-progression');
    card.append(createReferenceElement('h3', '', `${name} · ${table.rows} 行`));
    card.append(createReferenceElement('small', '', `列：${table.columns.join(', ')}`));
    const samples = createReferenceElement('div', 'reference-progression-samples');
    for (const sample of table.samples) {
      samples.append(createReferenceElement(
        'code',
        '',
        Object.entries(sample).map(([key, value]) => `${key}=${value}`).join(' · '),
      ));
    }
    card.append(samples);
    grid.append(card);
  }
  panel.append(grid);
  panel.append(createReferenceElement(
    'p',
    'reference-note',
    '经验指引完整保留 1–200 级：1–100 有值，101–200 为 null；战功、技能经验与技能点表分别保留 200 / 1000 / 30 行。真实经验门槛、HP/MP/SP 成长与升级重算已接入；击杀经验与满资源恢复属于 web-replica-temporary，升级不新增技能点，战功/技能经验及原版精确升级函数仍未恢复。',
  ));
}

function createNpcEconomyTable(headers, rows) {
  const scroller = createReferenceElement('div', 'npc-economy-table-wrap');
  const table = createReferenceElement('table', 'npc-economy-table');
  const head = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const header of headers) {
    headRow.append(createReferenceElement('th', '', header));
  }
  head.append(headRow);
  table.append(head);
  const body = document.createElement('tbody');
  for (const row of rows) {
    const tr = document.createElement('tr');
    for (const cell of row) {
      tr.append(createReferenceElement('td', '', String(cell ?? '—')));
    }
    body.append(tr);
  }
  table.append(body);
  scroller.append(table);
  return scroller;
}

function renderNpcEconomyArchive() {
  const overview = $('#npcEconomyOverview');
  const panel = $('#npcEconomyPanel');
  const status = $('#npcEconomyStatus');
  if (!overview || !panel || !status) return;
  overview.replaceChildren();
  panel.replaceChildren();
  const archive = state.reference?.npcArchive;
  if (!archive) {
    status.textContent = 'NPC 归档暂不可用';
    overview.append(createReferenceElement(
      'p',
      'reference-loading',
      '服务端尚未返回 NPC、商店与任务证据归档。',
    ));
    return;
  }

  const { summary, questEvidence } = archive;
  status.textContent =
    `证据归档 · ${summary.npcSayDefinitions} 组台词 · ${summary.goodsRows.toLocaleString('zh-CN')} 条 Goods`;
  const cards = [
    [
      '原版 NPC 行为台词',
      `${summary.npcSayDefinitions} 组 · ${summary.npcSaySourceEntries} 条源文本`,
      `正概率槽位 ${summary.npcSayResolvedPositiveSlots} / ${summary.npcSayReferencedPositiveSlots} 已解析；缺失行 ${summary.npcSayMissingPositiveLineIds.join(', ') || '无'}。`,
    ],
    [
      'NPC 职责与任务锚点',
      `${summary.roleEntities} 个带职责刷点实体`,
      `${summary.multiRoleEntities} 个多职责实体；QuesterID 1–10 共 ${summary.questerEntities} 个，均在 Zone 199；Merchant 21 共 ${summary.merchant21Entities} 个实体。`,
    ],
    [
      'Goods 商店货架',
      `${summary.goodsRows.toLocaleString('zh-CN')} 条 · ${summary.merchantIds} 个 MerchantID`,
      `Merchant 21 有 ${summary.merchant21Rows} 项；名称、分类与 Item.cost 均来自真实导入数据。`,
    ],
    [
      '任务结构与临时规则边界',
      `临时任务 ${summary.temporaryQuestCount} 条`,
      `缺少 Merchant / NewQuest / NewQuestStep 数据行，QuestProviderID=1 为 ${summary.questProviderIdOneCount}；临时任务明标 web-replica-temporary。`,
    ],
  ];
  for (const [title, primary, detail] of cards) {
    const card = createReferenceElement('article', 'reference-overview-card');
    card.append(
      createReferenceElement('strong', '', title),
      createReferenceElement('span', '', primary),
      createReferenceElement('small', '', detail),
    );
    overview.append(card);
  }

  const grid = createReferenceElement('div', 'npc-economy-grid');

  const rolesBlock = createReferenceElement('article', 'npc-economy-block');
  rolesBlock.dataset.npcBlock = 'roles';
  rolesBlock.append(
    createReferenceElement(
      'h3',
      'reference-panel-heading',
      'NPC 职责分布 · 当前可玩区实际刷点实体',
    ),
    createReferenceElement(
      'p',
      'reference-note',
      `SpawnGroup/NPCSpawn 原始职责字段映射到 ${summary.roleEntities} 个带职责实体；其中 ${summary.multiRoleEntities} 个实体同时承担多个职责，因此各职责计数之和大于实体数。`,
    ),
  );
  rolesBlock.append(createNpcEconomyTable(
    ['职责', '原始字段', '实际刷点实体', '不同 Mob'],
    archive.roleStats.map((entry) => [
      entry.label,
      entry.key,
      entry.materializedEntities,
      entry.mobDefinitions,
    ]),
  ));
  const questerDetails = createReferenceElement('details', 'npc-economy-details');
  questerDetails.append(createReferenceElement(
    'summary',
    '',
    `查看 QuesterID 1–10 的 ${archive.questers.length} 个原版任务 NPC`,
  ));
  questerDetails.append(createNpcEconomyTable(
    ['QuesterID', 'Mob', '名称', 'Zone', '同时具备的其他职责'],
    archive.questers.map((entry) => [
      entry.questerId,
      `#${entry.mobId}`,
      entry.name,
      entry.zoneId,
      Object.entries(entry.roles)
        .filter(([key]) => key !== 'questerId')
        .map(([key, value]) => `${key}=${value}`)
        .join(' / ') || '—',
    ]),
  ));
  rolesBlock.append(questerDetails);
  grid.append(rolesBlock);

  const goodsBlock = createReferenceElement('article', 'npc-economy-block');
  goodsBlock.dataset.npcBlock = 'goods';
  goodsBlock.append(
    createReferenceElement(
      'h3',
      'reference-panel-heading',
      `Merchant 21 · 原版 Goods 货架（${summary.merchant21Rows} 项）`,
    ),
    createReferenceElement(
      'p',
      'reference-note',
      `全量 Goods 覆盖 ${summary.merchantIds} 个 MerchantID；Merchant 21 由可玩区 ${summary.merchant21Entities} 个刷点 NPC 持有，Zone 199 的伊昆同时带 QuesterID 1。`,
    ),
  );
  goodsBlock.append(createNpcEconomyTable(
    ['GoodsID', 'ItemID', '物品', '分类', 'Item.cost', 'flag', 'num'],
    archive.merchant21Catalog.map((entry) => [
      entry.goodsId,
      entry.itemId,
      entry.name,
      entry.category ?? '—',
      entry.cost ?? '—',
      entry.flag,
      entry.quantity,
    ]),
  ));
  const goodsDetails = createReferenceElement('details', 'npc-economy-details');
  goodsDetails.append(createReferenceElement(
    'summary',
    '',
    '查看货架数量前 12 的 MerchantID 与持有 Merchant 21 的 NPC',
  ));
  goodsDetails.append(createNpcEconomyTable(
    ['MerchantID', 'Goods 条数'],
    archive.goodsMerchants.slice(0, 12).map((entry) => [
      entry.merchantId,
      entry.goodsCount,
    ]),
  ));
  goodsDetails.append(createNpcEconomyTable(
    ['Zone', 'NPC', 'Mob', '全部职责'],
    archive.merchant21Npcs.map((entry) => [
      entry.zoneId,
      entry.name,
      `#${entry.mobId}`,
      Object.entries(entry.roles).map(([key, value]) => `${key}=${value}`).join(' / '),
    ]),
  ));
  goodsBlock.append(goodsDetails);
  grid.append(goodsBlock);

  const sayBlock = createReferenceElement('article', 'npc-economy-block');
  sayBlock.dataset.npcBlock = 'npc-say';
  sayBlock.append(
    createReferenceElement(
      'h3',
      'reference-panel-heading',
      `NPCSay 原文归档 · ${summary.npcSayDefinitions} 组 / ${summary.npcSaySourceEntries} 条`,
    ),
    createReferenceElement(
      'p',
      'reference-note',
      `正概率槽位 ${summary.npcSayResolvedPositiveSlots} / ${summary.npcSayReferencedPositiveSlots} 有中文文本，分布于 ${archive.sayDefinitions.filter((entry) => entry.positiveLineCount > 0).length} 组定义；缺失行 ${summary.npcSayMissingPositiveLineIds.join(', ') || '无'} 无 Mob 引用。这里只归档原文，不模拟原版随机触发时机。`,
    ),
  );
  sayBlock.append(createNpcEconomyTable(
    ['SayID', '原始描述', '有效台词', '正概率原文抽样'],
    archive.sayDefinitions.map((entry) => [
      entry.id,
      entry.description || '—',
      entry.positiveLineCount,
      entry.sampleLines
        .map((line) => `[${line.event} ${line.probability}%] ${line.text}`)
        .join('\n') || '原始定义 · 无正概率文本',
    ]),
  ));
  grid.append(sayBlock);

  const questBlock = createReferenceElement('article', 'npc-economy-block');
  questBlock.dataset.npcBlock = 'quest';
  questBlock.append(
    createReferenceElement(
      'h3',
      'reference-panel-heading',
      'NewQuest / NewQuestStep 证据与临时任务',
    ),
    createReferenceElement(
      'p',
      'reference-note',
      questEvidence.ruleNotes.quests,
    ),
  );
  appendReferenceMetrics(questBlock, [
    ['缺失原始表', questEvidence.missingOriginalTables.join(' / ')],
    ['QuestProviderID=1', questEvidence.questProviderIdOneCount],
    ['交互距离（临时）', questEvidence.interactionRange],
    ['单次购买上限（临时）', questEvidence.maxPurchaseQuantity],
    ['卖出比例（临时）', `${Math.round(questEvidence.sellRate * 100)}%`],
    ['最低卖价（临时）', questEvidence.minimumSellPrice],
    ['任务状态', 'not_started → active → ready → rewarded'],
    ['规则来源', questEvidence.source],
  ]);
  for (const quest of questEvidence.temporaryQuests) {
    const card = createReferenceElement('div', 'npc-economy-quest-card');
    card.append(
      createReferenceElement('strong', '', `${quest.title} · ${quest.id}`),
      createReferenceElement('p', '', quest.summary),
      createReferenceElement(
        'small',
        '',
        `目标：${quest.objective.label} ×${quest.objective.count} · 奖励：${quest.reward.gold} 金币 + ${quest.reward.xp} 经验 · 来源：${quest.source}`,
      ),
      createReferenceElement('small', '', quest.evidenceNote),
    );
    questBlock.append(card);
  }
  const boundaryDetails = createReferenceElement('details', 'npc-economy-details');
  boundaryDetails.append(createReferenceElement(
    'summary',
    '',
    '查看商店成交价与任务数据边界',
  ));
  boundaryDetails.append(createReferenceElement(
    'p',
    '',
    questEvidence.ruleNotes.buying,
  ));
  boundaryDetails.append(createReferenceElement(
    'p',
    '',
    questEvidence.ruleNotes.selling,
  ));
  questBlock.append(boundaryDetails);
  grid.append(questBlock);

  panel.append(grid);
  panel.append(createReferenceElement(
    'p',
    'reference-note',
    '本区只归档原表、原文本与已恢复结构，不伪造 Merchant / NewQuest / NewQuestStep 数据行；当前成交价、买卖限制与三杀任务均明确标记 web-replica-temporary。',
  ));
}

const CHARACTER_INIT_TABS = [
  ['roster', '种族 · 职业 · 建角'],
  ['resources', '初始资源矩阵'],
  ['loadout', '默认装备与技能'],
  ['factions', '阵营关系'],
  ['spells', 'Spell 原始定义'],
  ['tables', '原始表与公式'],
];

const CHARACTER_INIT_LABELS = {
  race: {
    woden: '沃登',
    pelithian: '佩利西安',
    elf: '精灵',
    cyclops: '独眼巨人',
    titan: '泰坦',
    gnome: '侏儒',
    dwarf: '矮人',
    halfling: '半身人',
  },
  class: {
    knight: '骑士',
    warlock: '术士',
    slaughter: '杀戮者',
    mystic: '秘术师',
    templar: '圣殿骑士',
    wizard: '巫师',
    rogue: '盗贼',
    bard: '吟游诗人',
  },
  gender: {
    male: '男',
    female: '女',
    unspecified: '未指定',
  },
  realm: {
    gerenia: '格雷尼亚',
    esfago: '埃斯法戈',
    elrunia: '埃尔鲁尼亚',
  },
};

const CHARACTER_INIT_SLOT_LABELS = [
  'weapon_L',
  'weapon_R',
  'weapon_2hand',
  'weapon_range',
  'weapon_ammo',
  'ear_L',
  'ear_R',
  'neck',
  'chest',
  'wrist_L',
  'wrist_R',
  'finger_L',
  'finger_R',
  'surcoat',
  'waist',
  'legs',
  'armor_head',
  'armor_shoulder',
  'armor_chest',
  'armor_hand',
  'armor_feet',
  'armor_legs',
];

const CHARACTER_INIT_ITEM_SOURCE_LABELS = {
  base: '通用基础',
  class: '职业初始',
  'race-gender-clothing': '种族与性别服装',
};

function characterInitShortLabel(type, key) {
  return CHARACTER_INIT_LABELS[type]?.[key] || String(key ?? '—');
}

function characterInitLabel(type, key) {
  const label = characterInitShortLabel(type, key);
  return label === String(key) ? label : `${label} · ${key}`;
}

function getCharacterInitArchive() {
  const raw = state.characterInit;
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const summary = raw.summary && typeof raw.summary === 'object' ? raw.summary : raw;
  const reference = raw.reference ?? {};
  const characterDefaults = raw.characterDefaults ?? {};
  const computed = raw.computed ?? {};
  const tables = raw.tables ?? {};
  if (!Array.isArray(reference.races) || !Array.isArray(reference.classes)) {
    return null;
  }
  return {
    summary,
    counts: summary.counts ?? {},
    reference,
    characterDefaults,
    computed,
    tables,
    format: raw.format ?? summary.format ?? {},
    evidence: raw.evidence ?? summary.evidence ?? {},
    source: raw.source ?? summary.source ?? '',
  };
}

function selectedCharacterInitContext(data) {
  const races = data.reference.races;
  const classes = data.reference.classes;
  const genders = data.reference.genders;
  const race = races.find((item) => item.id === state.characterInitRaceId) ?? races[0];
  const characterClass = classes.find((item) => item.id === state.characterInitClassId)
    ?? classes[0];
  const gender = genders.find((item) => item.id === state.characterInitGenderId)
    ?? genders[0];
  const resource = data.computed.resourcesByRaceAndClass?.find(
    (item) => item.raceId === race.id && item.classId === characterClass.id,
  ) ?? null;
  const faction = data.computed.factionRelationsByRaceAndClass?.find(
    (item) => item.raceId === race.id && item.classId === characterClass.id,
  ) ?? null;
  return { race, characterClass, gender, resource, faction };
}

function createCharacterInitCard(title, className = '') {
  const card = createReferenceElement(
    'article',
    ['character-init-card', className].filter(Boolean).join(' '),
  );
  if (title) {
    card.append(createReferenceElement('h3', '', title));
  }
  return card;
}

function appendCharacterInitMetrics(container, pairs) {
  const list = createReferenceElement('dl');
  for (const [label, value] of pairs) {
    const row = createReferenceElement('div');
    row.append(
      createReferenceElement('dt', '', label),
      createReferenceElement('dd', '', String(value ?? '—')),
    );
    list.append(row);
  }
  container.append(list);
}

function appendCharacterInitStats(container, stats) {
  const row = createReferenceElement('div', 'character-init-stat-row');
  for (const [label, value] of Object.entries(stats ?? {})) {
    const cell = createReferenceElement('div', 'character-init-stat');
    cell.append(
      createReferenceElement('span', '', label),
      createReferenceElement('strong', '', String(value ?? '—')),
    );
    row.append(cell);
  }
  container.append(row);
}

function createCharacterInitSelect({
  label,
  value,
  options,
  onChange,
  numeric = true,
}) {
  const wrapper = document.createElement('label');
  const text = createReferenceElement('span', '', label);
  const select = document.createElement('select');
  for (const [optionValue, optionLabel] of options) {
    const option = document.createElement('option');
    option.value = String(optionValue);
    option.textContent = optionLabel;
    option.selected = String(optionValue) === String(value);
    select.append(option);
  }
  select.addEventListener('change', () => {
    onChange(numeric ? Number(select.value) : select.value);
  });
  wrapper.append(text, select);
  return wrapper;
}

function createCharacterInitSelectorBar(data, { includeGender = true } = {}) {
  const controls = createReferenceElement('div', 'character-init-controls');
  const { race, characterClass, gender } = selectedCharacterInitContext(data);
  controls.append(
    createCharacterInitSelect({
      label: '种族',
      value: race.id,
      options: data.reference.races.map((item) => [
        item.id,
        characterInitLabel('race', item.key),
      ]),
      onChange: (value) => {
        state.characterInitRaceId = value;
        renderCharacterInitPanel();
      },
    }),
    createCharacterInitSelect({
      label: '职业',
      value: characterClass.id,
      options: data.reference.classes.map((item) => [
        item.id,
        characterInitLabel('class', item.key),
      ]),
      onChange: (value) => {
        state.characterInitClassId = value;
        renderCharacterInitPanel();
      },
    }),
  );
  if (includeGender) {
    controls.append(createCharacterInitSelect({
      label: '性别（影响默认服装）',
      value: gender.id,
      options: data.reference.genders.map((item) => [
        item.id,
        characterInitLabel('gender', item.key),
      ]),
      onChange: (value) => {
        state.characterInitGenderId = value;
        renderCharacterInitPanel();
      },
    }));
  }
  return controls;
}

function characterInitHighestAvailableSlot(rawMask, occupiedSlots) {
  let mask;
  try {
    mask = BigInt(rawMask ?? 0);
  } catch {
    return null;
  }
  if (mask <= 0n) {
    return null;
  }
  const highestBit = mask.toString(2).length - 1;
  for (let bit = highestBit; bit >= 0; bit -= 1) {
    if (((mask >> BigInt(bit)) & 1n) === 1n && !occupiedSlots.has(bit)) {
      return bit;
    }
  }
  return null;
}

function resolveCharacterInitLoadout(data, race, characterClass, gender) {
  const itemsConfig = data.characterDefaults.items ?? {};
  const catalog = itemsConfig.catalog ?? {};
  const byClass = itemsConfig.byClass ?? {};
  const byRaceAndGender = itemsConfig.byRaceAndGender ?? {};
  const clothing = byRaceAndGender[String(race.id)]?.[String(gender.id)] ?? [];
  const occurrences = [
    ...(itemsConfig.base ?? []).map((itemId) => ({ itemId: Number(itemId), source: 'base' })),
    ...(byClass[String(characterClass.id)] ?? []).map((itemId) => ({
      itemId: Number(itemId),
      source: 'class',
    })),
    ...clothing.map((itemId) => ({
      itemId: Number(itemId),
      source: 'race-gender-clothing',
    })),
  ];
  const occupiedSlots = new Set();
  const equipped = {};
  const inventory = [];
  const resolvedItems = occurrences.map(({ itemId, source }, order) => {
    const definition = catalog[String(itemId)] ?? null;
    const rawSlotMask = Number(
      definition?.rawEquipmentSlotMask ?? definition?.equipmentSlotMask ?? 0,
    );
    const slotIndex = characterInitHighestAvailableSlot(rawSlotMask, occupiedSlots);
    const slotName = slotIndex === null
      ? null
      : CHARACTER_INIT_SLOT_LABELS[slotIndex] ?? null;
    if (slotIndex !== null && slotName) {
      occupiedSlots.add(slotIndex);
      equipped[slotName] = itemId;
    } else {
      inventory.push(itemId);
    }
    return {
      order,
      itemId,
      source,
      definition,
      rawEquipmentSlotMask: rawSlotMask,
      slotIndex,
      slotName,
      equipped: slotIndex !== null && Boolean(slotName),
    };
  });
  return { items: resolvedItems, equipped, inventory };
}

function factionRelationEntries(data, faction) {
  const rows = data.tables.factionGroup?.rows ?? [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  return (faction?.relations ?? []).map((value, index) => ({
    index,
    sameNumberGroup: byId.get(index + 1) ?? null,
    value,
  }));
}

function describeFactionBlock(row) {
  if (!row) return '—';
  const blockId = row.blockId ?? row.id;
  const description = row.sourceDescription ?? row.description ?? '无源描述';
  return `#${blockId} · ${description}`;
}

function renderCharacterInit() {
  const overview = $('#characterInitOverview');
  const tabs = $('#characterInitTabs');
  const panel = $('#characterInitPanel');
  const status = $('#characterInitStatus');
  overview.replaceChildren();
  tabs.replaceChildren();
  panel.replaceChildren();
  if (!overview || !tabs || !panel || !status) {
    return;
  }

  const data = getCharacterInitArchive();
  if (!data) {
    status.textContent = state.characterInitError ? '原始表读取失败' : '尚无归档数据';
    overview.append(createReferenceElement(
      'p',
      'reference-loading',
      state.characterInitError
        ? `建角初始化归档暂不可用：${state.characterInitError.message}`
        : '服务端尚未返回建角初始化归档。',
    ));
    return;
  }

  const counts = {
    realms: data.reference.realms?.length ?? 0,
    races: data.reference.races.length,
    classes: data.reference.classes.length,
    genders: data.reference.genders?.length ?? 0,
    createLocations: data.characterDefaults.createLocations?.length ?? 0,
    defaultItemCatalog: Object.keys(data.characterDefaults.items?.catalog ?? {}).length,
    resources: data.computed.resourcesByRaceAndClass?.length ?? 0,
    factionRelations: data.computed.factionRelationsByRaceAndClass?.length ?? 0,
    factionGroups: data.tables.factionGroup?.rows?.length ?? 0,
    spells: data.tables.spell?.rows?.length ?? 0,
    statBonusRows: data.tables.statBonus?.length ?? 0,
    skillBonusRows: data.tables.skillBonus?.length ?? 0,
    ...data.counts,
  };
  status.textContent = `原始归档 · ${counts.races} 种族 × ${counts.classes} 职业`;

  const cards = [
    [
      '种族与职业',
      `${counts.races} 种族 · ${counts.classes} 职业 · ${counts.genders} 性别`,
      `${counts.realms} 个 Realm；CharBaseStatus 与 Race 映射按原始字节归档`,
      `五维、Bonus、factionBlockId、职业默认技能与初始装备规则均可重建。`,
    ],
    [
      '初始资源',
      `${counts.resources} 组 HP / MP / SP`,
      `Lv.1 HP/MP/SP 基值 × stat_bonus 与 skill_bonus 派生`,
      '最终结果向零截断一次；MP 显式使用 skill_bonus[2].limpid_mp_max。',
    ],
    [
      '默认配置',
      `${counts.defaultItemCatalog} 个默认物品定义`,
      `基础 / 职业 / 种族与性别规则；默认技能、法术书、0 基快捷栏`,
      '物品同时保留原始 8/9 位掩码与运行时解码掩码。',
    ],
    [
      '阵营关系',
      `${counts.factionGroups} 条 FactionGroup`,
      `${counts.factionRelations} 组 × 200 维初始关系`,
      '状态 0xfd 行单独纳入；按 base + race + class 求和并截限到 ±32000。',
    ],
    [
      'Spell 原始表',
      `${counts.spells} 条 Spell 定义`,
      `保留 classMask、旧 classLabels、生效方式、消耗与 4 个效果槽`,
      '旧 19 职业集合标签不强行映射到当前八职业。',
    ],
    [
      '原始辅助表',
      `${counts.statBonusRows} 行 stat_bonus · ${counts.skillBonusRows} 行 skill_bonus`,
      `200 级 HP/MP/SP 基值；${counts.createLocations} 条 CreateLocID`,
      'CreateLocID 1/3/5 已投影为图本萨/维奥瓦/兰蒂（Zone 199/299/399）；旧 Zone 101/201/301 尚未独立运行。',
    ],
  ];
  for (const [title, primary, secondary, note] of cards) {
    const card = createReferenceElement('article', 'character-init-overview-card');
    card.append(
      createReferenceElement('strong', '', title),
      createReferenceElement('span', '', primary),
      createReferenceElement('small', '', `${secondary}。${note}`),
    );
    overview.append(card);
  }

  const evidence = createReferenceElement('details', 'character-init-evidence');
  const limitations = data.evidence.limitations ?? [];
  evidence.append(createReferenceElement(
    'summary',
    '',
    `证据边界 · ${data.evidence.status || '已归档'} · ${limitations.length} 项限制`,
  ));
  evidence.append(createReferenceElement(
    'p',
    '',
    `来源：${data.source || '未知'}。中文名称仅为工作台阅读标注，原始 key、数值与描述始终保留。`,
  ));
  if (limitations.length) {
    const list = document.createElement('ul');
    for (const item of limitations) {
      list.append(createReferenceElement('li', '', item));
    }
    evidence.append(list);
  }
  overview.append(evidence);

  if (!CHARACTER_INIT_TABS.some(([key]) => key === state.characterInitTab)) {
    state.characterInitTab = CHARACTER_INIT_TABS[0][0];
  }
  for (const [key, label] of CHARACTER_INIT_TABS) {
    const button = createReferenceElement('button', 'reference-tab', label);
    button.type = 'button';
    button.setAttribute('role', 'tab');
    const active = key === state.characterInitTab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
    button.addEventListener('click', () => {
      state.characterInitTab = key;
      renderCharacterInit();
    });
    tabs.append(button);
  }
  renderCharacterInitPanel();
}

function renderCharacterInitPanel() {
  const panel = $('#characterInitPanel');
  const data = getCharacterInitArchive();
  if (!panel || !data) {
    return;
  }
  panel.replaceChildren();
  switch (state.characterInitTab) {
    case 'resources':
      renderCharacterInitResources(panel, data);
      break;
    case 'loadout':
      renderCharacterInitLoadout(panel, data);
      break;
    case 'factions':
      renderCharacterInitFactions(panel, data);
      break;
    case 'spells':
      renderCharacterInitSpells(panel, data);
      break;
    case 'tables':
      renderCharacterInitTables(panel, data);
      break;
    default:
      renderCharacterInitRoster(panel, data);
  }
}

function renderCharacterInitRoster(panel, data) {
  appendReferenceHeading(
    panel,
    '种族、职业与性别建角组合',
    '切换任一选项即可查看对应五维、初始资源、默认装备与初始化字段；所有数值均直接来自已归档初始表。',
  );
  panel.append(createCharacterInitSelectorBar(data));
  const {
    race,
    characterClass,
    gender,
    resource,
    faction,
  } = selectedCharacterInitContext(data);
  const loadout = resolveCharacterInitLoadout(data, race, characterClass, gender);
  const grid = createReferenceElement('div', 'character-init-summary-grid');

  const raceCard = createCharacterInitCard(
    `${characterInitLabel('race', race.key)} · Realm ${characterInitLabel('realm', race.realmKey)}`,
  );
  appendCharacterInitStats(raceCard, race.stats);
  raceCard.append(createReferenceElement(
    'p',
    '',
    `可分配基础属性余量 bonus = ${race.bonus}；factionBlockId = ${race.factionBlockId}；CharBaseStatus 原物理行 ${race.sourcePhysicalIndex}。`,
  ));
  appendCharacterInitMetrics(raceCard, [
    ['Race ID', race.id],
    ['Realm', `${race.realmId} · ${race.realmKey}`],
    [
      '种族阵营块',
      describeFactionBlock(
        data.reference.factionBlocks?.races?.find((item) => item.raceId === race.id),
      ),
    ],
  ]);
  grid.append(raceCard);

  const classCard = createCharacterInitCard(
    characterInitLabel('class', characterClass.key),
  );
  appendCharacterInitMetrics(classCard, [
    ['Class ID', characterClass.id],
    ['原始 legacyKey', characterClass.legacyKey],
    ['默认 Skill ID', characterClass.defaultSkillId ?? '无'],
    ['法术书第二项', characterClass.spellbookSecondEntry ?? '无'],
    [
      'Lv.1 原基值',
      `HP ${characterClass.levelOneBase.hp} / MP ${characterClass.levelOneBase.mp} / SP ${characterClass.levelOneBase.sp}`,
    ],
    [
      '职业阵营块',
      describeFactionBlock(
        data.reference.factionBlocks?.classes?.find(
          (item) => item.classId === characterClass.id,
        ),
      ),
    ],
  ]);
  classCard.append(createReferenceElement(
    'p',
    '',
    'Lv.1 原基值是成长表在种族系数前的值，不等于最终 HP/MP/SP。',
  ));
  grid.append(classCard);

  const resourceCard = createCharacterInitCard('派生初始资源');
  if (resource) {
    appendCharacterInitStats(resourceCard, resource.values);
    const factors = resource.factors;
    const formula = createReferenceElement('pre', 'character-init-formula');
    formula.textContent = [
      `HP = trunc(${factors.levelBase.hp} × ${factors.hp.vitHpMax} / 100) = ${resource.values.hp}`,
      `MP = trunc(${factors.levelBase.mp} × ${factors.mp.mntMpMax} × ${factors.mp.limpidMpMax} / 10000) = ${resource.values.mp}`,
      `SP = trunc(${factors.levelBase.sp} × ${factors.sp.vitSpMax} / 100) = ${resource.values.sp}`,
    ].join('\n');
    resourceCard.append(formula);
    resourceCard.append(createReferenceElement(
      'p',
      '',
      `VIT=${factors.hp.statId} · MET=${factors.mp.statId} · 舍入=${factors.rounding}。此处为未分配五维自由点前的归档模板值，建角表单会按实际分配重算。`,
    ));
  } else {
    resourceCard.append(createReferenceElement('p', 'character-init-empty', '该组合没有资源模板。'));
  }
  grid.append(resourceCard);

  const loadoutCard = createCharacterInitCard('默认装备与背包');
  loadoutCard.append(createReferenceElement(
    'p',
    '',
    `${characterInitLabel('gender', gender.key)}；按原始槽位掩码从最高可用位分配，当前装备 ${Object.keys(loadout.equipped).length} 件、剩余背包 ${loadout.inventory.length} 件。`,
  ));
  const loadoutList = createReferenceElement('ul', 'character-init-item-list');
  appendCharacterInitItemRows(loadoutList, loadout.items);
  if (loadout.items.length) {
    loadoutCard.append(loadoutList);
  } else {
    loadoutCard.append(createReferenceElement('p', 'character-init-empty', '该组合没有默认物品。'));
  }
  grid.append(loadoutCard);

  const factionCard = createCharacterInitCard('初始阵营关系');
  const raceBlock = data.reference.factionBlocks?.races?.find((item) => item.raceId === race.id);
  const classBlock = data.reference.factionBlocks?.classes?.find(
    (item) => item.classId === characterClass.id,
  );
  appendCharacterInitMetrics(factionCard, [
    ['基础块', describeFactionBlock(data.reference.factionBlocks?.base)],
    ['种族块', describeFactionBlock(raceBlock)],
    ['职业块', describeFactionBlock(classBlock)],
  ]);
  const relations = factionRelationEntries(data, faction);
  const positive = relations.filter((item) => item.value > 0).length;
  const negative = relations.filter((item) => item.value < 0).length;
  factionCard.append(createReferenceElement(
    'p',
    '',
    `200 维关系：${positive} 项正值、${negative} 项负值，其余为 0。结果已按原规则截限到 [-32000, 32000]。`,
  ));
  grid.append(factionCard);

  const detailsCard = createCharacterInitCard(
    '默认技能、法术书、快捷栏与固定字段',
    'is-wide',
  );
  const skillIds = data.characterDefaults.skills?.byClass?.[String(characterClass.id)] ?? [];
  const spellbook = data.characterDefaults.spellbook?.byClass?.[String(characterClass.id)] ?? {
    slots: [],
  };
  const shortcuts = data.characterDefaults.shortcut?.byClass?.[String(characterClass.id)] ?? [];
  const fields = data.characterDefaults.fields ?? {};
  const pills = createReferenceElement('div', 'character-init-pill-row');
  for (const skillId of skillIds) {
    pills.append(createReferenceElement('span', 'character-init-pill is-positive', `Skill #${skillId}`));
  }
  for (const entry of spellbook.slots ?? []) {
    pills.append(createReferenceElement(
      'span',
      'character-init-pill is-accent',
      `法术书槽 ${entry.slot}: ${entry.spellIds.join(', ')}`,
    ));
  }
  shortcuts.forEach((entry, slot) => {
    if (entry) {
      pills.append(createReferenceElement(
        'span',
        'character-init-pill',
        `快捷栏 ${slot}: ${entry}`,
      ));
    }
  });
  if (!pills.childElementCount) {
    pills.append(createReferenceElement('span', 'character-init-pill', '无默认技能/快捷项'));
  }
  detailsCard.append(pills);
  appendCharacterInitMetrics(detailsCard, [
    ['默认字段等级/经验', `${fields.level} / ${fields.exp}`],
    ['技能点/战功', `${fields.skillpoint} / ${fields.warpoint}`],
    ['技能经验阈值', fields.required_skillexp],
    ['战功经验阈值', fields.required_warexp],
    ['FactionGroup', fields.faction_group],
    ['AC / configBitFlags', `${fields.AC} / ${fields.configBitFlags}`],
    ['快捷栏索引', `${data.characterDefaults.shortcut?.indexBase ?? 0} 基，共 ${data.characterDefaults.shortcut?.slotCount ?? shortcuts.length} 槽`],
    ['法术书索引', `${data.characterDefaults.spellbook?.indexBase ?? 1} 基`],
  ]);
  grid.append(detailsCard);
  panel.append(grid);

  const locationsCard = createCharacterInitCard(
    'CreateLocID 原始出生参考',
    'is-wide',
  );
  locationsCard.append(createReferenceElement(
    'p',
    '',
    '以下保留原始服务端 CreateLocID；其中 1/3/5 已按投影公式接入图本萨/维奥瓦/兰蒂三个现代可玩新手村，其余条目仍保留原始旧 Zone。',
  ));
  const playableZones = new Set(state.worlds.map((world) => String(world.id)));
  const table = createReferenceElement('table', 'character-init-table');
  table.innerHTML = '<thead><tr><th>ID</th><th>Zone</th><th>X</th><th>Y</th><th>Z</th><th>Heading</th><th>当前 Web 状态</th></tr></thead>';
  const body = document.createElement('tbody');
  for (const location of data.characterDefaults.createLocations ?? []) {
    const row = document.createElement('tr');
    const starterVillageLabels = {
      1: '北海之国·图本萨 → 投影到 Zone 199',
      3: '辽野之国·维奥瓦 → 投影到 Zone 299',
      5: '日出之国·兰蒂 → 投影到 Zone 399',
    };
    const statusCell = createReferenceElement(
      'td',
      '',
      starterVillageLabels[location.id]
        ?? (playableZones.has(String(location.zoneId)) ? '当前可玩 Zone' : '旧 Zone · 尚未独立运行'),
    );
    for (const value of [
      location.id,
      location.zoneId,
      location.x,
      location.y,
      location.z,
      location.heading,
    ]) {
      row.append(createReferenceElement('td', '', String(value)));
    }
    row.append(statusCell);
    body.append(row);
  }
  table.append(body);
  const scroller = createReferenceElement('div', 'character-init-table-wrap');
  scroller.append(table);
  locationsCard.append(scroller);
  panel.append(locationsCard);
}

function renderCharacterInitResources(panel, data) {
  appendReferenceHeading(
    panel,
    '64 组种族 × 职业初始资源',
    'HP/MP/SP 使用 Lv.1 基值、CharBaseStatus 五维、stat_bonus 与 skill_bonus 派生；这里展示最终向零截断值及关键因子。',
  );
  const filters = createReferenceElement('div', 'character-init-controls');
  filters.append(
    createCharacterInitSelect({
      label: '筛选种族',
      value: state.characterInitResourceRace,
      numeric: false,
      options: [
        ['all', '全部种族'],
        ...data.reference.races.map((race) => [
          String(race.id),
          characterInitLabel('race', race.key),
        ]),
      ],
      onChange: (value) => {
        state.characterInitResourceRace = value;
        renderCharacterInitPanel();
      },
    }),
    createCharacterInitSelect({
      label: '筛选职业',
      value: state.characterInitResourceClass,
      numeric: false,
      options: [
        ['all', '全部职业'],
        ...data.reference.classes.map((characterClass) => [
          String(characterClass.id),
          characterInitLabel('class', characterClass.key),
        ]),
      ],
      onChange: (value) => {
        state.characterInitResourceClass = value;
        renderCharacterInitPanel();
      },
    }),
  );
  panel.append(filters);

  const resources = (data.computed.resourcesByRaceAndClass ?? []).filter((entry) => (
    (state.characterInitResourceRace === 'all'
      || String(entry.raceId) === state.characterInitResourceRace)
    && (state.characterInitResourceClass === 'all'
      || String(entry.classId) === state.characterInitResourceClass)
  ));
  const table = createReferenceElement('table', 'character-init-table');
  table.innerHTML =
    '<thead><tr><th>种族</th><th>职业</th><th>HP</th><th>MP</th><th>SP</th><th>Lv.1 基值 HP / MP / SP</th><th>VIT / MET 因子</th><th>操作</th></tr></thead>';
  const body = document.createElement('tbody');
  for (const entry of resources) {
    const selected = entry.raceId === state.characterInitRaceId
      && entry.classId === state.characterInitClassId;
    const row = createReferenceElement('tr', selected ? 'is-selected' : '');
    const cells = [
      characterInitLabel('race', entry.raceKey),
      characterInitLabel('class', entry.classKey),
      entry.values.hp,
      entry.values.mp,
      entry.values.sp,
      `${entry.factors.levelBase.hp} / ${entry.factors.levelBase.mp} / ${entry.factors.levelBase.sp}`,
      `VIT ${entry.factors.hp.statId} × ${entry.factors.hp.vitHpMax}% · MET ${entry.factors.mp.statId} × ${entry.factors.mp.mntMpMax}% · limpid × ${entry.factors.mp.limpidMpMax}%`,
    ];
    for (const [index, value] of cells.entries()) {
      row.append(createReferenceElement(
        'td',
        index >= 2 && index <= 4 ? 'is-number' : '',
        String(value),
      ));
    }
    const actionCell = document.createElement('td');
    const action = createReferenceElement('button', 'reference-tab is-active', '查看建角');
    action.type = 'button';
    action.addEventListener('click', () => {
      state.characterInitRaceId = entry.raceId;
      state.characterInitClassId = entry.classId;
      state.characterInitTab = 'roster';
      renderCharacterInit();
    });
    actionCell.append(action);
    row.append(actionCell);
    body.append(row);
  }
  table.append(body);
  const scroller = createReferenceElement('div', 'character-init-table-wrap');
  scroller.append(table);
  panel.append(scroller);
  panel.append(createReferenceElement(
    'p',
    'reference-note',
    `当前显示 ${resources.length} / ${data.computed.resourcesByRaceAndClass?.length ?? 0} 组。MP 公式只做一次最终向零截断，不逐步取整。`,
  ));
}

function appendCharacterInitItemRows(list, items) {
  for (const item of items) {
    const row = document.createElement('li');
    const name = item.definition
      ? `#${item.itemId} ${item.definition.name || item.definition.englishName || '未命名'}`
      : `#${item.itemId} 缺少目录定义`;
    const meta = item.equipped
      ? `${item.slotName} · ${CHARACTER_INIT_ITEM_SOURCE_LABELS[item.source] || item.source}`
      : `背包 · ${CHARACTER_INIT_ITEM_SOURCE_LABELS[item.source] || item.source}`;
    row.append(name, createReferenceElement('small', '', meta));
    list.append(row);
  }
}

function renderCharacterInitLoadout(panel, data) {
  appendReferenceHeading(
    panel,
    '默认装备、背包、技能与快捷栏',
    '默认物品按通用基础、职业、种族与性别服装顺序处理；同一物品出现两次时会占用两个可用槽位，否则进入默认背包。',
  );
  panel.append(createCharacterInitSelectorBar(data));
  const { race, characterClass, gender } = selectedCharacterInitContext(data);
  const loadout = resolveCharacterInitLoadout(data, race, characterClass, gender);
  const grid = createReferenceElement('div', 'character-init-split');

  const resolvedCard = createCharacterInitCard('当前组合解析结果');
  resolvedCard.append(createReferenceElement(
    'p',
    '',
    `${characterInitLabel('race', race.key)} · ${characterInitLabel('class', characterClass.key)} · ${characterInitLabel('gender', gender.key)}：装备 ${Object.keys(loadout.equipped).length} 件，背包 ${loadout.inventory.length} 件。`,
  ));
  if (loadout.items.length) {
    const list = createReferenceElement('ul', 'character-init-item-list');
    appendCharacterInitItemRows(list, loadout.items);
    resolvedCard.append(list);
  } else {
    resolvedCard.append(createReferenceElement('p', 'character-init-empty', '该组合没有默认物品。'));
  }
  grid.append(resolvedCard);

  const rulesCard = createCharacterInitCard('默认物品组合规则');
  const itemsConfig = data.characterDefaults.items ?? {};
  const selectedClassIds = itemsConfig.byClass?.[String(characterClass.id)] ?? [];
  const selectedClothing = itemsConfig.byRaceAndGender?.[String(race.id)]?.[
    String(gender.id)
  ] ?? [];
  appendCharacterInitMetrics(rulesCard, [
    ['通用基础物品', (itemsConfig.base ?? []).join(', ') || '无'],
    [`职业 ${characterClass.key} 物品`, selectedClassIds.join(', ') || '无'],
    [`${race.key}/${gender.key} 服装`, selectedClothing.join(', ') || '无'],
    ['已占装备槽', Object.entries(loadout.equipped).map(([slot, id]) => `${slot}=#${id}`).join(' · ') || '无'],
    ['背包物品', loadout.inventory.map((id) => `#${id}`).join(', ') || '无'],
  ]);
  rulesCard.append(createReferenceElement(
    'p',
    '',
    '性别 unspecified 在原规则中没有对应服装条目；这不是数据缺失。',
  ));
  grid.append(rulesCard);

  const skillsCard = createCharacterInitCard('默认技能与法术书');
  const skillIds = data.characterDefaults.skills?.byClass?.[String(characterClass.id)] ?? [];
  const spellbook = data.characterDefaults.spellbook?.byClass?.[String(characterClass.id)] ?? {
    slots: [],
  };
  const pills = createReferenceElement('div', 'character-init-pill-row');
  for (const skillId of skillIds) {
    pills.append(createReferenceElement('span', 'character-init-pill is-positive', `Skill #${skillId}`));
  }
  for (const entry of spellbook.slots ?? []) {
    pills.append(createReferenceElement(
      'span',
      'character-init-pill is-accent',
      `法术书槽 ${entry.slot}: Spell ${entry.spellIds.join(', ')}`,
    ));
  }
  if (!pills.childElementCount) {
    pills.append(createReferenceElement('span', 'character-init-pill', '该职业无默认技能/法术书'));
  }
  skillsCard.append(pills);
  appendCharacterInitMetrics(skillsCard, [
    ['技能 ID', skillIds.join(', ') || '无'],
    ['法术书第一项', data.characterDefaults.spellbook?.firstEntryId ?? 3001],
    ['法术书索引基', data.characterDefaults.spellbook?.indexBase ?? 1],
    ['第二项 ID', characterClass.spellbookSecondEntry ?? '无'],
  ]);
  grid.append(skillsCard);

  const shortcutCard = createCharacterInitCard('默认快捷栏');
  const shortcutConfig = data.characterDefaults.shortcut ?? {};
  const shortcuts = shortcutConfig.byClass?.[String(characterClass.id)] ?? [];
  shortcutCard.append(createReferenceElement(
    'p',
    '',
    `槽位索引从 ${shortcutConfig.indexBase ?? 0} 开始，共 ${shortcutConfig.slotCount ?? shortcuts.length} 槽；0 表示空格。`,
  ));
  const shortcutPills = createReferenceElement('div', 'character-init-pill-row');
  shortcuts.forEach((entry, slot) => {
    shortcutPills.append(createReferenceElement(
      'span',
      entry ? 'character-init-pill is-accent' : 'character-init-pill',
      `${slot}: ${entry || '—'}`,
    ));
  });
  shortcutCard.append(shortcutPills);
  grid.append(shortcutCard);
  panel.append(grid);

  const catalogCard = createCharacterInitCard(
    `默认物品目录 · ${Object.keys(itemsConfig.catalog ?? {}).length} 项`,
    'is-wide',
  );
  const form = createReferenceElement('form', 'reference-toolbar');
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = '按 ID、名称、类别或装备槽搜索';
  input.value = state.characterInitItemQuery;
  const submit = createReferenceElement('button', 'reference-tab is-active', '筛选目录');
  submit.type = 'submit';
  form.append(input, submit);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    state.characterInitItemQuery = input.value.trim();
    renderCharacterInitPanel();
  });
  catalogCard.append(form);
  const query = state.characterInitItemQuery.toLowerCase();
  const catalog = Object.values(itemsConfig.catalog ?? {})
    .filter((entry) => {
      if (!query) return true;
      const haystack = [
        entry.itemId,
        entry.sourceName,
        entry.englishName,
        entry.name,
        entry.category,
        entry.categoryId,
        ...(entry.equipmentSlots ?? []),
      ].join(' ').toLowerCase();
      return haystack.includes(query);
    })
    .sort((left, right) => Number(left.itemId) - Number(right.itemId));
  const table = createReferenceElement('table', 'character-init-table');
  table.innerHTML =
    '<thead><tr><th>Item ID</th><th>名称</th><th>类别</th><th>Class Mask 原始 → 运行时</th><th>Race Mask 原始 → 运行时</th><th>装备槽</th><th>原始槽位掩码</th></tr></thead>';
  const body = document.createElement('tbody');
  for (const item of catalog) {
    const row = document.createElement('tr');
    const values = [
      item.itemId,
      item.name || item.englishName || item.sourceName || '—',
      item.category ?? item.categoryId ?? '—',
      `${item.rawClassMask} → ${item.runtimeClassMask}`,
      `${item.rawRaceMask} → ${item.runtimeRaceMask}`,
      (item.equipmentSlots ?? []).join(' / ') || '—',
      item.rawEquipmentSlotMask,
    ];
    for (const value of values) {
      row.append(createReferenceElement('td', '', String(value)));
    }
    body.append(row);
  }
  table.append(body);
  const scroller = createReferenceElement('div', 'character-init-table-wrap');
  scroller.append(table);
  catalogCard.append(scroller);
  const maskFormat = data.format.maskDecode ?? {};
  catalogCard.append(createReferenceElement(
    'p',
    'reference-note',
    `显示 ${catalog.length} 项。原始 Class=${maskFormat.rawClassAllMask ?? 256} / Race=${maskFormat.rawRaceAllMask ?? 512} 是所有对象的编码，运行时解码到 ${maskFormat.runtimeClassAllMask ?? 255} / ${maskFormat.runtimeRaceAllMask ?? 511} 位掩码。`,
  ));
  panel.append(catalogCard);
}

function renderCharacterInitFactions(panel, data) {
  appendReferenceHeading(
    panel,
    'FactionGroup 与初始立场关系',
    '初始关系取 base(id=1)、种族块(Race+10)与职业块(Class+18)的 200 维数组逐项求和，再截限到 [-32000, 32000]。',
  );
  panel.append(createCharacterInitSelectorBar(data, { includeGender: false }));
  const { race, characterClass, faction } = selectedCharacterInitContext(data);
  const relations = factionRelationEntries(data, faction);
  const positive = relations.filter((entry) => entry.value > 0);
  const negative = relations.filter((entry) => entry.value < 0);
  const zero = relations.filter((entry) => entry.value === 0);
  const raceBlock = data.reference.factionBlocks?.races?.find((item) => item.raceId === race.id);
  const classBlock = data.reference.factionBlocks?.classes?.find(
    (item) => item.classId === characterClass.id,
  );

  const summary = createReferenceElement('div', 'character-init-summary-grid');
  const blocksCard = createCharacterInitCard('参与合成的 3 个原始块');
  appendCharacterInitMetrics(blocksCard, [
    ['base', describeFactionBlock(data.reference.factionBlocks?.base)],
    ['race', describeFactionBlock(raceBlock)],
    ['class', describeFactionBlock(classBlock)],
  ]);
  blocksCard.append(createReferenceElement(
    'p',
    '',
    'FactionGroup 记录状态为 0xfd；其描述顺序与 Race 数字顺序不完全一致，这里不重排原始描述。',
  ));
  summary.append(blocksCard);

  const distributionCard = createCharacterInitCard('关系分布');
  const distribution = createReferenceElement('div', 'character-init-pill-row');
  distribution.append(
    createReferenceElement('span', 'character-init-pill is-positive', `正值 ${positive.length}`),
    createReferenceElement('span', 'character-init-pill is-negative', `负值 ${negative.length}`),
    createReferenceElement('span', 'character-init-pill', `零值 ${zero.length}`),
  );
  distributionCard.append(distribution);
  appendCharacterInitMetrics(distributionCard, [
    ['总维度', relations.length],
    ['原始关系行', data.tables.factionGroup?.rows?.length ?? 0],
    ['物理行数', data.tables.factionGroup?.physicalRowCount ?? '—'],
    ['记录宽度', data.tables.factionGroup?.recordLength ?? '—'],
  ]);
  summary.append(distributionCard);
  panel.append(summary);

  const controls = createReferenceElement('div', 'character-init-controls');
  controls.append(createCharacterInitSelect({
    label: '关系筛选',
    value: state.characterInitFactionFilter,
    numeric: false,
    options: [
      ['nonzero', '仅非零'],
      ['positive', '仅正值'],
      ['negative', '仅负值'],
      ['zero', '仅零值'],
      ['all', '全部 200 维'],
    ],
    onChange: (value) => {
      state.characterInitFactionFilter = value;
      renderCharacterInitPanel();
    },
  }));
  panel.append(controls);
  const filtered = relations.filter((entry) => {
    switch (state.characterInitFactionFilter) {
      case 'positive':
        return entry.value > 0;
      case 'negative':
        return entry.value < 0;
      case 'zero':
        return entry.value === 0;
      case 'all':
        return true;
      default:
        return entry.value !== 0;
    }
  });
  const table = createReferenceElement('table', 'character-init-table');
  table.innerHTML =
    '<thead><tr><th>原始索引</th><th>同号 FactionGroup 记录（仅辅助）</th><th>Align</th><th>原始描述</th><th>关系值</th><th>归类</th></tr></thead>';
  const body = document.createElement('tbody');
  for (const entry of filtered) {
    const row = document.createElement('tr');
    const classification = entry.value > 0 ? '正值' : entry.value < 0 ? '负值' : '零值';
    const cells = [
      entry.index,
      entry.sameNumberGroup ? `#${entry.sameNumberGroup.id}` : '—',
      entry.sameNumberGroup?.align ?? '—',
      entry.sameNumberGroup?.description ?? '无同号有效记录',
      entry.value,
    ];
    for (const [index, value] of cells.entries()) {
      row.append(createReferenceElement(
        'td',
        index >= 2 && index <= 4 ? 'is-number' : '',
        String(value),
      ));
    }
    const categoryCell = document.createElement('td');
    categoryCell.append(createReferenceElement(
      'span',
      [
        'character-init-pill',
        entry.value > 0 ? 'is-positive' : entry.value < 0 ? 'is-negative' : '',
      ].filter(Boolean).join(' '),
      classification,
    ));
    row.append(categoryCell);
    body.append(row);
  }
  table.append(body);
  const scroller = createReferenceElement('div', 'character-init-table-wrap');
  scroller.append(table);
  panel.append(scroller);
  panel.append(createReferenceElement(
    'p',
    'reference-note',
    `当前显示 ${filtered.length} 项。关系槽位按原始 0 基索引展示；“同号记录”仅按 FactionGroup.id = 索引 + 1 辅助标注，不据此推定语义映射。`,
  ));

  const rawDetails = createReferenceElement('details', 'character-init-evidence');
  rawDetails.append(createReferenceElement(
    'summary',
    '',
    `原始 FactionGroup 记录 · ${data.tables.factionGroup?.rows?.length ?? 0} 条`,
  ));
  const rawTable = createReferenceElement('table', 'character-init-table');
  rawTable.innerHTML =
    '<thead><tr><th>ID</th><th>Name</th><th>Align</th><th>原始描述</th><th>非零关系数</th></tr></thead>';
  const rawBody = document.createElement('tbody');
  for (const group of data.tables.factionGroup?.rows ?? []) {
    const row = document.createElement('tr');
    const values = [
      group.id,
      group.name,
      group.align,
      group.description,
      (group.relations ?? []).filter((value) => value !== 0).length,
    ];
    for (const value of values) {
      row.append(createReferenceElement('td', '', String(value)));
    }
    rawBody.append(row);
  }
  rawTable.append(rawBody);
  const rawScroller = createReferenceElement('div', 'character-init-table-wrap');
  rawScroller.append(rawTable);
  rawDetails.append(rawScroller);
  panel.append(rawDetails);
}

function renderCharacterInitSpells(panel, data) {
  appendReferenceHeading(
    panel,
    'Spell 原始定义',
    '36 条记录保留旧 classMask 与 19 项职业集合标签；未恢复的技能/法术名称文本不虚构，原文描述按源字节解码。',
  );
  const spells = data.tables.spell?.rows ?? [];
  const classLabels = Array.from(
    new Set(spells.flatMap((spell) => spell.classLabels ?? [])),
  );
  if (state.characterInitSpellClass !== '__all__'
    && !classLabels.includes(state.characterInitSpellClass)) {
    state.characterInitSpellClass = '__all__';
  }
  const form = createReferenceElement('form', 'reference-toolbar');
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = '搜索 Spell ID、nameId、描述、类型或技能 ID';
  input.value = state.characterInitSpellQuery;
  const select = document.createElement('select');
  const allOption = document.createElement('option');
  allOption.value = '__all__';
  allOption.textContent = '全部旧职业集合标签';
  allOption.selected = state.characterInitSpellClass === '__all__';
  select.append(allOption);
  for (const label of classLabels) {
    const option = document.createElement('option');
    option.value = label;
    option.textContent = `${label} · ${label === 'all' ? '全体' : '旧职业集合'}`;
    option.selected = label === state.characterInitSpellClass;
    select.append(option);
  }
  const submit = createReferenceElement('button', 'reference-tab is-active', '筛选 Spell');
  submit.type = 'submit';
  form.append(input, select, submit);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    state.characterInitSpellQuery = input.value.trim();
    state.characterInitSpellClass = select.value;
    renderCharacterInitPanel();
  });
  panel.append(form);
  const query = state.characterInitSpellQuery.toLowerCase();
  const filtered = spells.filter((spell) => {
    const matchesClass = state.characterInitSpellClass === '__all__'
      || (spell.classLabels ?? []).includes(state.characterInitSpellClass);
    if (!matchesClass) return false;
    if (!query) return true;
    const haystack = [
      spell.spellId,
      spell.nameId,
      spell.skillId,
      spell.applyMethod,
      spell.source,
      spell.description,
      ...(spell.classLabels ?? []),
      ...(spell.typeLabels ?? []),
      ...(spell.targetLabels ?? []),
    ].join(' ').toLowerCase();
    return haystack.includes(query);
  });
  const grid = createReferenceElement('div', 'reference-grid');
  if (!filtered.length) {
    grid.append(createReferenceElement('p', 'reference-loading', '没有匹配的 Spell 记录。'));
  }
  for (const spell of filtered) {
    const card = createReferenceElement('article', 'reference-card');
    const header = document.createElement('header');
    header.append(
      createReferenceElement('h3', '', `Spell #${spell.spellId} · Name ${spell.nameId}`),
      createReferenceElement('span', '', `Circle ${spell.circle} · Lv.${spell.level}`),
    );
    card.append(header);
    const labelPills = createReferenceElement('div', 'character-init-pill-row');
    for (const label of spell.classLabels ?? []) {
      labelPills.append(createReferenceElement('span', 'character-init-pill is-accent', label));
    }
    for (const label of spell.typeLabels ?? []) {
      labelPills.append(createReferenceElement('span', 'character-init-pill', label));
    }
    for (const label of spell.targetLabels ?? []) {
      labelPills.append(createReferenceElement('span', 'character-init-pill', label));
    }
    card.append(labelPills);
    appendCharacterInitMetrics(card, [
      ['classMask', spell.classMask],
      ['Apply', `${spell.applyMethod} (${spell.applyMethodId})`],
      ['Source', `${spell.source} (${spell.sourceId})`],
      ['消耗', `Casting ${spell.castingCost} / VP ${spell.vpCost}`],
      ['Cast / Recasting', `${spell.castingTime} / ${spell.recastingTime}`],
      ['Range / Hate', `${spell.range} / ${spell.hateValue}`],
      ['Motion / VsResist', `${spell.motion} / ${spell.vsResist}`],
      ['Skill ID / Value', `${spell.skillId} / ${spell.skillValue}`],
    ]);
    const effects = (spell.effects ?? []).filter((effect) => (
      effect.effect !== 0
      || effect.base !== 0
      || effect.mod !== 0
      || effect.max !== 0
    ));
    if (effects.length) {
      const effectList = createReferenceElement('div', 'character-init-pill-row');
      for (const effect of effects) {
        effectList.append(createReferenceElement(
          'span',
          'character-init-pill',
          `槽 ${effect.slot}: effect ${effect.effect} · ${effect.base}/${effect.mod}/${effect.max}`,
        ));
      }
      card.append(effectList);
    }
    if (spell.description) {
      const details = createReferenceElement('details');
      details.append(createReferenceElement('summary', '', '原文描述（EUC-KR 解码）'));
      details.append(createReferenceElement(
        'p',
        'character-init-spell-description',
        spell.description,
      ));
      card.append(details);
    }
    grid.append(card);
  }
  panel.append(grid);
  panel.append(createReferenceElement(
    'p',
    'reference-note',
    `当前显示 ${filtered.length} / ${spells.length} 条。classLabels 仅表示源表的旧 19 项职业集合标签，不反推八职业归属或施放效果。`,
  ));
}

function appendCharacterInitSimpleTable(container, headers, rows) {
  const table = createReferenceElement('table', 'character-init-table');
  const head = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const header of headers) {
    headRow.append(createReferenceElement('th', '', header));
  }
  head.append(headRow);
  const body = document.createElement('tbody');
  for (const values of rows) {
    const row = document.createElement('tr');
    for (const value of values) {
      row.append(createReferenceElement('td', '', String(value ?? '—')));
    }
    body.append(row);
  }
  table.append(head, body);
  const scroller = createReferenceElement('div', 'character-init-table-wrap');
  scroller.append(table);
  container.append(scroller);
}

function renderCharacterInitTables(panel, data) {
  appendReferenceHeading(
    panel,
    '原始表、固定字段与恢复公式',
    '所有表名、行数和公式来自归档 manifest 与实现；展示字段原值，不把未知含义补写成业务结论。',
  );
  const grid = createReferenceElement('div', 'character-init-card-grid is-three');
  const sourceCard = createCharacterInitCard('原始表覆盖');
  appendCharacterInitMetrics(sourceCard, [
    ['CharBaseStatus', `${data.tables.charBaseStatus?.rows?.length ?? 0} / ${data.tables.charBaseStatus?.physicalRowCount ?? 0} 有效/物理行`],
    ['FactionGroup', `${data.tables.factionGroup?.rows?.length ?? 0} / ${data.tables.factionGroup?.physicalRowCount ?? 0} 有效/物理行`],
    ['Spell', `${data.tables.spell?.rows?.length ?? 0} / ${data.tables.spell?.physicalRowCount ?? 0} 有效/物理行`],
    ['HP 基值', `${data.tables.levelBases?.hp?.length ?? 0} 级`],
    ['MP 基值', `${data.tables.levelBases?.mp?.length ?? 0} 级`],
    ['SP 基值', `${data.tables.levelBases?.sp?.length ?? 0} 级`],
    ['stat_bonus', `${data.tables.statBonus?.length ?? 0} 行`],
    ['skill_bonus', `${data.tables.skillBonus?.length ?? 0} 行`],
  ]);
  grid.append(sourceCard);

  const fieldsCard = createCharacterInitCard('默认角色字段');
  appendCharacterInitMetrics(fieldsCard, Object.entries(
    data.characterDefaults.fields ?? {},
  ));
  grid.append(fieldsCard);

  const formulaCard = createCharacterInitCard('恢复公式与掩码');
  const formula = data.format.resourceFormula ?? {};
  const mask = data.format.maskDecode ?? {};
  const factionFormula = data.format.factionRelationFormula ?? {};
  const code = createReferenceElement('pre', 'character-init-formula');
  code.textContent = [
    `HP: ${formula.hp ?? '—'}`,
    `MP: ${formula.mp ?? '—'}`,
    `SP: ${formula.sp ?? '—'}`,
    `rounding: ${formula.rounding ?? '—'}`,
    `class/race mask: ${mask.rawClassAllMask ?? '—'}→${mask.runtimeClassAllMask ?? '—'} / ${mask.rawRaceAllMask ?? '—'}→${mask.runtimeRaceAllMask ?? '—'}`,
    `faction blocks: base=${factionFormula.blockIds?.base ?? 1}, race=${factionFormula.blockIds?.race ?? 'Race+10'}, class=${factionFormula.blockIds?.class ?? 'Class+18'}`,
    `faction clamp: [${factionFormula.clamp?.min ?? '—'}, ${factionFormula.clamp?.max ?? '—'}]`,
  ].join('\n');
  formulaCard.append(code);
  grid.append(formulaCard);
  panel.append(grid);

  const { race, characterClass, resource } = selectedCharacterInitContext(data);
  const bonusCard = createCharacterInitCard(
    `当前组合引用的 stat_bonus / skill_bonus`,
    'is-wide',
  );
  const statRows = data.tables.statBonus ?? [];
  const skillBonus = data.tables.skillBonus ?? [];
  const vit = resource?.factors?.hp?.statId;
  const met = resource?.factors?.mp?.statId;
  const skillRow = skillBonus.find((row) => row.skill === (formula.skillBonusRow ?? 2));
  const statLookup = [vit, met]
    .filter((value, index, list) => Number.isFinite(value) && list.indexOf(value) === index)
    .map((statId) => statRows.find((row) => row.stat === statId))
    .filter(Boolean);
  appendCharacterInitSimpleTable(
    bonusCard,
    ['来源行', 'Stat / Skill', 'HP/MP/SP 上限加成', '回复', '其它关键字段'],
    [
      ...statLookup.map((row) => [
        'stat_bonus',
        row.stat,
        `${row.vit_hp_max} / ${row.mnt_mp_max} / ${row.vit_SP_max}`,
        `${row.vit_hp_regen} / ${row.mnt_mp_regen} / ${row.vit_SP_regen}`,
        `melee ${row.str_melee_max_dam} · nuking ${row.nuking}`,
      ]),
      ...(skillRow ? [[
        'skill_bonus',
        skillRow.skill,
        `limpid_mp_max ${skillRow.limpid_mp_max}`,
        `limpid_mp_regen ${skillRow.limpid_mp_regen}`,
        `athlethic_sp_regen ${skillRow.athlethic_sp_regen}`,
      ]] : []),
    ],
  );
  bonusCard.append(createReferenceElement(
    'p',
    'reference-note',
    `当前选择 ${race.key} / ${characterClass.key}，VIT=${vit}、MET=${met}；仅列出本次初始化公式实际引用的行与字段。`,
  ));
  panel.append(bonusCard);

  const levelCard = createCharacterInitCard(
    `Lv.1 职业基值 · 200 级表已归档`,
    'is-wide',
  );
  appendCharacterInitSimpleTable(
    levelCard,
    ['职业', 'Lv.1 HP 基值', 'Lv.1 MP 基值', 'Lv.1 SP 基值'],
    data.reference.classes.map((item) => [
      characterInitLabel('class', item.key),
      data.tables.levelBases?.hp?.[0]?.[item.key] ?? item.levelOneBase.hp,
      data.tables.levelBases?.mp?.[0]?.[item.key] ?? item.levelOneBase.mp,
      data.tables.levelBases?.sp?.[0]?.[item.key] ?? item.levelOneBase.sp,
    ]),
  );
  const sampleLevels = [1, 2, 5, 10, 20, 50, 100, 200];
  const levelRows = sampleLevels.map((level) => {
    const hp = data.tables.levelBases?.hp?.find((row) => row.level === level);
    const mp = data.tables.levelBases?.mp?.find((row) => row.level === level);
    const sp = data.tables.levelBases?.sp?.find((row) => row.level === level);
    return [
      `Lv.${level}`,
      hp?.[characterClass.key] ?? '—',
      mp?.[characterClass.key] ?? '—',
      sp?.[characterClass.key] ?? '—',
    ];
  });
  levelCard.append(createReferenceElement(
    'h4',
    '',
    `${characterClass.key} 抽样等级基值（已接入真实成长表与升级重算）`,
  ));
  appendCharacterInitSimpleTable(
    levelCard,
    ['等级', 'HP 基值', 'MP 基值', 'SP 基值'],
    levelRows,
  );
  panel.append(levelCard);

  const locationCard = createCharacterInitCard(
    'CreateLocID 与当前 Web World 对照',
    'is-wide',
  );
  const playable = new Set(state.worlds.map((world) => String(world.id)));
  const starterVillageLabels = {
    1: '北海之国·图本萨 → Zone 199',
    3: '辽野之国·维奥瓦 → Zone 299',
    5: '日出之国·兰蒂 → Zone 399',
  };
  appendCharacterInitSimpleTable(
    locationCard,
    ['ID', 'Zone', 'X', 'Y', 'Z', 'Heading', '当前 Web 状态'],
    (data.characterDefaults.createLocations ?? []).map((location) => [
      location.id,
      location.zoneId,
      location.x,
      location.y,
      location.z,
      location.heading,
      starterVillageLabels[location.id]
        ?? (playable.has(String(location.zoneId)) ? '当前可玩' : '旧 Zone · 尚未独立运行'),
    ]),
  );
  panel.append(locationCard);
}

function setCharacterSelectOptions(select, options) {
  if (!select) return;
  select.replaceChildren();
  for (const [value, label] of options) {
    const option = document.createElement('option');
    option.value = String(value);
    option.textContent = label;
    select.append(option);
  }
}

function currentCharacterBuildBonus(data = getCharacterInitArchive()) {
  if (!data) return 0;
  const race = data.reference.races.find(
    (item) => item.id === state.characterBuildRaceId,
  );
  return race?.bonus ?? 0;
}

function computeCharacterInitResource(data, race, characterClass, statAllocation) {
  const finalStats = Object.fromEntries(
    Object.entries(race.stats ?? {}).map(([stat, base]) => [
      stat,
      Number(base) + Number(statAllocation?.[stat] ?? 0),
    ]),
  );
  const levelBases = data.tables.levelBases ?? {};
  const hpRow = levelBases.hp?.find((row) => row.level === 1);
  const mpRow = levelBases.mp?.find((row) => row.level === 1);
  const spRow = levelBases.sp?.find((row) => row.level === 1);
  const hpBase = hpRow?.[characterClass.key] ?? hpRow?.[characterClass.legacyKey];
  const mpBase = mpRow?.[characterClass.key] ?? mpRow?.[characterClass.legacyKey];
  const spBase = spRow?.[characterClass.key] ?? spRow?.[characterClass.legacyKey];
  const vit = finalStats.VIT;
  const met = finalStats.MET;
  const vitBonus = data.tables.statBonus?.find((row) => row.stat === vit);
  const metBonus = data.tables.statBonus?.find((row) => row.stat === met);
  const skillBonusRow = data.format.resourceFormula?.skillBonusRow ?? 2;
  const skillBonus = data.tables.skillBonus?.find((row) => row.skill === skillBonusRow);
  if (![hpBase, mpBase, spBase].every(Number.isFinite)
    || !vitBonus
    || !metBonus
    || !skillBonus) {
    return null;
  }
  const hp = Math.trunc(hpBase * vitBonus.vit_hp_max / 100);
  const mp = Math.trunc(
    mpBase * metBonus.mnt_mp_max * skillBonus.limpid_mp_max / 10000,
  );
  const sp = Math.trunc(spBase * vitBonus.vit_SP_max / 100);
  return {
    stats: finalStats,
    values: { hp, mp, sp },
    factors: {
      levelBase: { hp: hpBase, mp: mpBase, sp: spBase },
      hp: { statId: vit, vitHpMax: vitBonus.vit_hp_max },
      mp: {
        statId: met,
        mntMpMax: metBonus.mnt_mp_max,
        limpidMpMax: skillBonus.limpid_mp_max,
      },
      sp: { statId: vit, vitSpMax: vitBonus.vit_SP_max },
    },
  };
}

function resetCharacterStatAllocation() {
  state.characterStatAllocation = {
    STR: 0,
    DEX: 0,
    VIT: 0,
    MET: 0,
    CHA: 0,
  };
}

function getWorkbenchStarterVillages() {
  return state.worlds
    .map((world) => world.starterVillage)
    .filter(Boolean)
    .sort((left, right) => (
      Number(left.createLocationId) - Number(right.createLocationId)
    ));
}

function syncWorkbenchStarterVillage() {
  const starterSelect = $('#characterStarterVillage');
  const data = getCharacterInitArchive();
  const race = data?.reference?.races.find(
    (item) => item.id === state.characterBuildRaceId,
  ) ?? null;
  const starterVillage = race
    ? getWorkbenchStarterVillages().find(
        (item) => item.realmId === race.realmId,
      ) ?? null
    : null;
  state.characterStarterVillageId = starterVillage?.id ?? null;
  if (starterSelect) {
    setCharacterSelectOptions(
      starterSelect,
      starterVillage
        ? [[
            starterVillage.id,
            `${starterVillage.name} · Zone ${starterVillage.zoneId} · CreateLocID ${starterVillage.createLocationId}`,
          ]]
        : [['', '该种族所属国家的新手村映射缺失']],
    );
    starterSelect.disabled = true;
    starterSelect.value = state.characterStarterVillageId ?? '';
  }
  return starterVillage;
}

function syncCharacterCreationForm() {
  const raceSelect = $('#characterRaceSelect');
  const classSelect = $('#characterClassSelect');
  const genderSelect = $('#characterGenderSelect');
  const starterSelect = $('#characterStarterVillage');
  if (!raceSelect || !classSelect || !genderSelect) {
    return;
  }
  const starterVillages = getWorkbenchStarterVillages();
  if (starterSelect) {
    setCharacterSelectOptions(
      starterSelect,
      starterVillages.length
        ? starterVillages.map((village) => [
          village.id,
          `${village.name} · Zone ${village.zoneId} · CreateLocID ${village.createLocationId}`,
        ])
        : [['', '三国新手村暂不可用']],
    );
    starterSelect.disabled = starterVillages.length === 0;
    starterSelect.value = state.characterStarterVillageId ?? '';
  }
  const data = getCharacterInitArchive();
  if (!data) {
    setCharacterSelectOptions(raceSelect, [['', '建角归档未加载']]);
    setCharacterSelectOptions(classSelect, [['', '建角归档未加载']]);
    raceSelect.disabled = true;
    classSelect.disabled = true;
    genderSelect.disabled = true;
    updateCharacterCreationUi();
    return;
  }
  raceSelect.disabled = false;
  classSelect.disabled = false;
  genderSelect.disabled = false;
  if (!data.reference.races.some((item) => item.id === state.characterBuildRaceId)) {
    state.characterBuildRaceId = data.reference.races[0].id;
  }
  if (!data.reference.classes.some((item) => item.id === state.characterBuildClassId)) {
    state.characterBuildClassId = data.reference.classes[0].id;
  }
  if (!data.reference.genders.some((item) => item.id === state.characterBuildGenderId)) {
    state.characterBuildGenderId = data.reference.genders[0].id;
  }
  setCharacterSelectOptions(
    raceSelect,
    data.reference.races.map((race) => [
      race.id,
      characterInitLabel('race', race.key),
    ]),
  );
  setCharacterSelectOptions(
    classSelect,
    data.reference.classes.map((characterClass) => [
      characterClass.id,
      characterInitLabel('class', characterClass.key),
    ]),
  );
  setCharacterSelectOptions(
    genderSelect,
    data.reference.genders.map((gender) => [
      gender.id,
      characterInitLabel('gender', gender.key),
    ]),
  );
  raceSelect.value = String(state.characterBuildRaceId);
  classSelect.value = String(state.characterBuildClassId);
  genderSelect.value = String(state.characterBuildGenderId);
  syncWorkbenchStarterVillage();
  updateCharacterCreationUi();
}

function updateCharacterCreationUi() {
  const button = $('#createCharacterButton');
  const preview = $('#characterBuildPreview');
  const totalLabel = $('#characterStatTotal');
  const targetLabel = $('#characterBonusTarget');
  if (!button || !preview || !totalLabel || !targetLabel) {
    return;
  }
  const data = getCharacterInitArchive();
  if (!data) {
    targetLabel.textContent = '—';
    totalLabel.textContent = '0';
    preview.textContent = '建角初始化归档不可用，暂时无法创建角色。';
    button.disabled = true;
    return;
  }
  const race = data.reference.races.find(
    (item) => item.id === state.characterBuildRaceId,
  ) ?? data.reference.races[0];
  const characterClass = data.reference.classes.find(
    (item) => item.id === state.characterBuildClassId,
  ) ?? data.reference.classes[0];
  const gender = data.reference.genders.find(
    (item) => item.id === state.characterBuildGenderId,
  ) ?? data.reference.genders[0];
  const starterVillage = getWorkbenchStarterVillages().find(
    (item) => item.id === state.characterStarterVillageId,
  ) ?? null;
  const bonus = race.bonus ?? 0;
  const inputs = Array.from(document.querySelectorAll('#characterStatInputs input[data-stat]'));
  let total = 0;
  let valid = true;
  for (const input of inputs) {
    const stat = input.dataset.stat;
    const raw = Number(state.characterStatAllocation[stat] ?? 0);
    const value = Number.isInteger(raw) && raw >= 0 ? raw : 0;
    state.characterStatAllocation[stat] = value;
    input.max = String(bonus);
    input.value = String(value);
    total += value;
    if (!Number.isInteger(value) || value < 0) valid = false;
  }
  targetLabel.textContent = String(bonus);
  totalLabel.textContent = String(total);
  const remaining = bonus - total;
  const resource = computeCharacterInitResource(
    data,
    race,
    characterClass,
    state.characterStatAllocation,
  );
  const loadout = resolveCharacterInitLoadout(data, race, characterClass, gender);
  const adjustedStats = Object.entries(resource?.stats ?? race.stats ?? {})
    .map(([stat, value]) => `${stat} ${value}`)
    .join(' · ');
  const allocationState = remaining === 0
    ? '五维点已分配完毕'
    : remaining > 0
      ? `还需分配 ${remaining} 点`
      : `超出 ${Math.abs(remaining)} 点`;
  preview.textContent = resource
    ? `${characterInitLabel('race', race.key)} · ${characterInitLabel('class', characterClass.key)}：${adjustedStats}。`
      + ` 初始 HP ${resource.values.hp} / MP ${resource.values.mp} / SP ${resource.values.sp}；`
      + `默认装备 ${Object.keys(loadout.equipped).length} 件、背包 ${loadout.inventory.length} 件、技能 ${(data.characterDefaults.skills?.byClass?.[String(characterClass.id)] ?? []).length} 项。`
      + ` ${allocationState}；${starterVillage
        ? `由种族所属国家自动出生在 ${starterVillage.name}（Zone ${starterVillage.zoneId}，CreateLocID ${starterVillage.createLocationId}）。`
        : '该种族所属国家的新手村映射缺失。'}`
    : '该种族与职业组合缺少资源模板。';
  button.disabled = !(
    starterVillage
    && remaining === 0
    && valid
    && !state.modalBusy
    && resource
  );
}

function describeCharacterBuild(character) {
  const data = getCharacterInitArchive();
  const parts = [];
  if (data) {
    const race = data.reference.races.find((item) => item.id === Number(character.raceId));
    const characterClass = data.reference.classes.find(
      (item) => item.id === Number(character.classId),
    );
    const gender = data.reference.genders.find(
      (item) => item.id === Number(character.genderId),
    );
    if (race) parts.push(characterInitShortLabel('race', race.key));
    if (characterClass) parts.push(characterInitShortLabel('class', characterClass.key));
    if (gender) parts.push(characterInitShortLabel('gender', gender.key));
  }
  if (Number.isFinite(character.maxHp) && Number.isFinite(character.hp)) {
    parts.push(`HP ${character.hp}/${character.maxHp}`);
  }
  if (Number.isFinite(character.maxMp) && Number.isFinite(character.mp)) {
    parts.push(`MP ${character.mp}/${character.maxMp}`);
  }
  if (Number.isFinite(character.maxSp) && Number.isFinite(character.sp)) {
    parts.push(`SP ${character.sp}/${character.maxSp}`);
  }
  return parts.join(' · ') || '旧版档案角色（尚未补齐初始字段）';
}

function renderCharacterAssets() {
  const overview = $('#characterAssetsOverview');
  const gallery = $('#characterAssetsGallery');
  const tableBody = $('#characterAssetsTableBody');
  const status = $('#characterAssetsStatus');
  overview.replaceChildren();
  gallery.replaceChildren();
  tableBody.replaceChildren();
  if (!state.characterAssets) {
    status.textContent = 'NIF 归档不可用';
    overview.append(createReferenceElement(
      'article',
      'reference-overview-card',
      state.characterAssetsError?.message || '尚未导入角色与怪物资源。',
    ));
    return;
  }

  const {
    animations = {},
    summary,
    characters = [],
    models = [],
    textures = [],
    evidence = {},
  } = state.characterAssets;
  const animationSource = animations.source ?? {};
  const animationOutput = animations.output ?? {};
  const animationActions = animationOutput.actions ?? {};
  const animationActionSummary = [
    `idle ${animationActions.idle ?? 0}`,
    `move ${animationActions.move ?? 0}`,
    `walk ${animationActions.walk ?? 0}`,
    `attack ${animationActions.attack ?? 0}`,
    `cast ${animationActions.cast ?? 0}`,
    `hit ${animationActions.hit ?? 0}`,
    `death ${animationActions.death ?? 0}`,
  ].join(' / ');
  const missingTextureCount = Array.isArray(summary.missingBaseTextures)
    ? summary.missingBaseTextures.length
    : Number(summary.missingBaseTextures ?? 0);
  status.textContent = `${summary.characters} 角色/怪物 · ${summary.models} 模型包 · ${animationOutput.bundles ?? 0} 动画束`;
  const cards = [
    {
      title: '原版模型覆盖',
      value: `${summary.characters} 个角色与怪物`,
      detail: `${summary.playerCharacters} 个玩家模型（HQ/MQ 共 ${summary.playerModelVariants} 包）与 ${summary.mobModels} 个怪物模型；105/106 可渲染，m1100 源文件没有可渲染纹理网格。`,
    },
    {
      title: '网格与 LOD',
      value: `${summary.convertedTriangles.toLocaleString('zh-CN')} 个三角形`,
      detail: `${summary.lodCount} 个 LOD、${summary.primitives.toLocaleString('zh-CN')} 个材质 primitive、${summary.convertedVertices.toLocaleString('zh-CN')} 个导出顶点。`,
    },
    {
      title: '原版纹理归档',
      value: `${summary.textureFiles} 张可服务 PNG`,
      detail: `${summary.pngEntries} 张原始 PNG + ${summary.derivedPngFromDds} 张 DXT5 DDS 派生 PNG；另归档 ${summary.ddsEntries} 个 DDS，基础纹理缺失 ${missingTextureCount}。`,
    },
    {
      title: 'KF 关键帧解码',
      value: `${animationSource.packages ?? 0} 包 · ${Number(animationSource.entries ?? 0).toLocaleString('zh-CN')} KF`,
      detail: `${Number(animationSource.tracks ?? 0).toLocaleString('zh-CN')} 条轨道、${Number(animationSource.blocks ?? 0).toLocaleString('zh-CN')} 个数据块、${Number(animationSource.rawDecodedBytes ?? 0).toLocaleString('zh-CN')} 原始解码字节；四元数按 WXYZ 读取，TBC/二次切线原样保留。`,
    },
    {
      title: '骨骼蒙皮归档',
      value: `${Number(animationOutput.skinnedPrimitives ?? 0).toLocaleString('zh-CN')} 蒙皮 primitive · ${animationOutput.unskinnedPrimitives ?? 0} 刚性挂件`,
      detail: `${animationOutput.skinnedModels ?? 0} 个蒙皮模型、${animationOutput.lods ?? 0} 个 LOD、${Number(animationOutput.skinnedVertices ?? 0).toLocaleString('zh-CN')} 个蒙皮顶点；${animationOutput.truncatedVertices ?? 0} 个顶点截取最高 4 权重并归一化，源最大影响数 ${animationOutput.maximumInfluences ?? 0}。`,
    },
    {
      title: '核心动作覆盖',
      value: `${summary.animationActions ?? 0} 个动作入口 · ${animationOutput.bundles ?? 0} 束`,
      detail: `${animationActionSummary}；缺失动作保持原数据边界，不伪造原版动画。浏览器运行时在 WebGL2 中采样骨骼调色板。`,
    },
    {
      title: '接入与证据边界',
      value: '真实 UV、PNG 与骨骼动画已进入 WebGL2',
      detail: `坐标 (x,y,z)→(x,z,-y)，UV 不翻转，NIF 独立 threshold 字节为 128；玩家默认使用 adventurer 8 组预设，模型包保留绑定姿态，独立动画束在运行时应用蒙皮与核心 KF 动作。`,
    },
  ];
  for (const card of cards) {
    const element = createReferenceElement('article', 'reference-overview-card');
    const strong = createReferenceElement('strong', '', card.title);
    const value = createReferenceElement('span', '', card.value);
    const detail = createReferenceElement('small', '', card.detail);
    element.append(strong, value, detail);
    overview.append(element);
  }

  const galleryHeading = createReferenceElement(
    'h3',
    'reference-panel-heading',
    '原版贴图抽样',
  );
  galleryHeading.append(createReferenceElement(
    'small',
    '',
    '下列 PNG 均为原客户端逐字节解码产物；点击可打开原尺寸贴图。',
  ));
  const samples = createReferenceElement('div', 'character-assets-samples');
  const sampleNames = ['p0001_00.png', 'p0002_00.png', 'm1001_00.png', 'm1038_00.png'];
  for (const name of sampleNames) {
    const texture = textures.find((item) => item.fileName === name);
    if (!texture) continue;
    const figure = document.createElement('figure');
    const link = document.createElement('a');
    link.href = texture.url;
    link.target = '_blank';
    link.rel = 'noopener';
    const image = document.createElement('img');
    image.src = texture.url;
    image.alt = `${texture.id} 原版角色/怪物贴图`;
    image.loading = 'lazy';
    link.append(image);
    const caption = document.createElement('figcaption');
    caption.textContent =
      `${texture.fileName} · ${texture.width}×${texture.height} · ${formatClientMapBytes(texture.bytes)}`
      + (texture.derivedFromDds ? ' · DDS 派生' : '');
    figure.append(link, caption);
    samples.append(figure);
  }
  gallery.append(galleryHeading, samples);
  const boundary = createReferenceElement(
    'p',
    'reference-note',
    evidence.staticPoseBoundary
      ? `${evidence.staticPoseBoundary}。${animations.imported ? `已接入 ${animationOutput.bundles ?? 0} 个真实动画束与 7 类核心动作。` : ''}玩家默认套装来自 adventurer 部件预设，原始互斥装备 primitive 仍完整保留在模型包中。`
      : '真实模型包保留绑定姿态，独立动画束由 WebGL2 骨骼运行时采样。',
  );
  gallery.append(boundary);

  const orderedCharacters = [...characters].sort((left, right) => (
    Number(left.category !== 'player') - Number(right.category !== 'player')
    || Number.parseInt(left.id.replace(/\D/g, ''), 10)
      - Number.parseInt(right.id.replace(/\D/g, ''), 10)
  ));
  for (const character of orderedCharacters) {
    const model = models.find((item) => item.assetId === character.defaultModelId)
      ?? models.find((item) => item.characterId === character.id);
    if (!model) continue;
    const row = document.createElement('tr');
    const modelCell = createReferenceElement('td');
    const modelLink = createReferenceElement('a', 'character-asset-link', character.id);
    modelLink.href = `/api/character-assets/models/${character.defaultModelId}.json`;
    modelLink.target = '_blank';
    modelLink.rel = 'noopener';
    modelCell.append(modelLink);
    const categoryCell = createReferenceElement(
      'td',
      '',
      character.category === 'player' ? '玩家' : '怪物',
    );
    const variantsCell = createReferenceElement(
      'td',
      '',
      (character.variants || []).join(' / ') || '—',
    );
    const lod = model.lods?.find((item) => item.index === 0) ?? model.lods?.[0];
    const preset = model.presets?.[0];
    const geometryCell = createReferenceElement(
      'td',
      '',
      `${lod?.triangleCount?.toLocaleString('zh-CN') ?? '—'} tri · ${lod?.primitiveCount ?? '—'} prim`
      + (preset?.visibleGroups?.length
        ? ` · 默认 ${preset.visibleGroups.length} 组（${preset.outfitId}）`
        : ''),
    );
    const textureCell = createReferenceElement('td');
    for (const textureId of model.textures || []) {
      const texture = textures.find((item) => item.id === textureId);
      if (!texture) continue;
      const textureLink = createReferenceElement(
        'a',
        'character-asset-link',
        texture.fileName,
      );
      textureLink.href = texture.url;
      textureLink.target = '_blank';
      textureLink.rel = 'noopener';
      textureCell.append(textureLink, document.createTextNode(' '));
    }
    const sourceCell = createReferenceElement(
      'td',
      '',
      `${model.source.entryName} · ${model.source.nifPath.split('/').pop()}`,
    );
    row.append(
      modelCell,
      categoryCell,
      variantsCell,
      geometryCell,
      textureCell,
      sourceCell,
    );
    tableBody.append(row);
  }
}

function appearanceReferenceSetsText(referenceSets = []) {
  const labels = {
    lookcode: 'lookcode',
    defaultEquipment: '建角默认装备',
    allItems: '全部 Item',
  };
  return referenceSets.map((name) => labels[name] ?? name).join(' / ') || '—';
}

function renderAppearanceAssets() {
  const overview = $('#appearanceAssetsOverview');
  const protocolRoot = $('#appearanceAssetsProtocol');
  const gallery = $('#appearanceAssetsGallery');
  const tableBody = $('#appearanceAssetsTableBody');
  const status = $('#appearanceAssetsStatus');
  overview.replaceChildren();
  protocolRoot.replaceChildren();
  gallery.replaceChildren();
  tableBody.replaceChildren();

  if (!state.appearanceAssets) {
    status.textContent = '装备外观归档不可用';
    overview.append(createReferenceElement(
      'article',
      'reference-overview-card',
      state.appearanceAssetsError?.message || '尚未导入装备外观资源。',
    ));
    return;
  }

  const {
    summary = {},
    protocol = {},
    nifs = [],
    textures = [],
    evidence = {},
  } = state.appearanceAssets;
  const unsupportedIds = summary.unsupportedItemNifIds ?? [];
  const ddsDerivedIds = summary.ddsDerivedTextureIds ?? [];
  const missingTextureIds = summary.missingReferences?.allItemsTextures ?? [];
  const webIntegration = protocol.webIntegration ?? {
    status: 'unknown',
    connected: [],
    unresolved: [],
  };
  const connected = webIntegration.connected ?? [];
  const unresolved = webIntegration.unresolved ?? [];
  const colorTables = protocol.colorTables ?? [];
  const basePresetArchive = protocol.baseLookcodePresets ?? {};
  const activeWeaponGroups = protocol.activeWeaponGroups ?? [];
  const visualSlots = protocol.visualSlots ?? [];
  const reservedSlots = protocol.reservedSlotIndices ?? [];
  const reservedSlotRange = reservedSlots.length
    ? `${reservedSlots[0]}–${reservedSlots.at(-1)}`
    : '22–31';
  status.textContent = `${summary.itemNifs ?? 0} NIF / ${summary.textures ?? 0} PNG · 换装部分接入`;

  const cards = [
    {
      title: '原版外观资源闭包',
      value: `${summary.itemNifs ?? 0} NIF / ${summary.textures ?? 0} PNG`,
      detail:
        `${summary.parsedItemNifs ?? 0} 个 NIF 可解析，${summary.unsupportedItemNifs ?? 0} 个原样保留`
        + `（ID ${unsupportedIds.join('、') || '—'}）；回退 DDS 派生 ${summary.ddsDerivedTextures ?? 0} 张`
        + `（ID ${ddsDerivedIds.join('、') || '—'}）；原包缺失纹理 ${summary.unavailableItemTextures ?? 0} 张`
        + `（ID ${missingTextureIds.join('、') || '—'}）。`,
    },
    {
      title: 'E40 lookcode 协议',
      value: `${protocol.wordSlots ?? 0} 线槽 → ${protocol.clientSlots ?? 0} 视觉槽`,
      detail:
        `${protocol.primitivePresetCount ?? 0} 个 primitive 预设、${activeWeaponGroups.length} 组主动武器与`
        + ` ${colorTables.length} 套动态颜色表；lookcode.txt ${basePresetArchive.recordCount ?? 0} 条记录 /`
        + ` ${basePresetArchive.blockCount ?? 0} 块（${basePresetArchive.classRecordCount ?? 0} 职业 +`
        + ` ${basePresetArchive.raceRecordCount ?? 0} 种族性别）已解析，但 runtimeApplied=${basePresetArchive.runtimeApplied ?? false}。`,
    },
    {
      title: '当前 Web 已接入',
      value: `${connected.length} 条外观接线 / 同步链路（含 GPU 乘法近似染色）`,
      detail: connected.map((entry) => entry.label).join('；') || '尚无可确认的 Web 接入项。',
    },
    {
      title: '尚未闭合的边界',
      value: `${unresolved.length} 项显式 unresolved`,
      detail:
        `${unresolved.map((entry) => entry.label).join('；') || '无'}。`
        + `基础服装策略来源标记为 ${webIntegration.basePresetSource ?? 'web-replica-temporary'}。`,
    },
  ];
  for (const card of cards) {
    const element = createReferenceElement('article', 'reference-overview-card');
    element.append(
      createReferenceElement('strong', '', card.title),
      createReferenceElement('span', '', card.value),
      createReferenceElement('small', '', card.detail),
    );
    overview.append(element);
  }

  const protocolGrid = createReferenceElement(
    'div',
    'appearance-assets-protocol-grid',
  );
  const slotBlock = createReferenceElement('article', 'appearance-assets-block');
  slotBlock.dataset.appearanceBlock = 'protocol';
  slotBlock.append(
    createReferenceElement('h3', '', '22 个视觉槽 · 26 个 primitive 预设'),
    createReferenceElement(
      'p',
      'reference-note',
      `客户端按 ${protocol.clientSlots ?? 0} 个 dword 解析；线格式保留 ${protocol.wordSlots ?? 0} 槽，索引 `
      + `${reservedSlotRange} 为保留区。`,
    ),
  );
  const slotChips = createReferenceElement('div', 'appearance-slot-chips');
  for (const slot of visualSlots) {
    slotChips.append(createReferenceElement(
      'span',
      'appearance-slot-chip',
      `${slot.index} ${slot.name} · ${slot.colorTable}`,
    ));
  }
  slotBlock.append(slotChips);
  const weaponList = createReferenceElement('div', 'appearance-weapon-groups');
  for (const group of activeWeaponGroups) {
    weaponList.append(createReferenceElement(
      'span',
      'reference-chip',
      `activeWeapon ${group.activeWeapon} ${group.key} → ${group.slotNames.join(' + ')}`,
    ));
  }
  slotBlock.append(weaponList);
  const presetList = createReferenceElement(
    'p',
    'appearance-preset-list',
    `预设 0–${Math.max(0, (protocol.primitivePresetCount ?? 1) - 1)}：`
      + (protocol.primitivePresets ?? []).map((preset) => (
        `${preset.index}=[${preset.slotIndices.join(',')}]`
      )).join(' · '),
  );
  slotBlock.append(presetList);
  slotBlock.append(createReferenceElement(
    'p',
    'reference-note',
    `基础 lookcode 归档：${basePresetArchive.recordCount ?? 0} 条 / ${basePresetArchive.blockCount ?? 0} 块`
      + `（${basePresetArchive.classRecordCount ?? 0} 条职业 + ${basePresetArchive.raceRecordCount ?? 0} 条种族性别）；`
      + `组合规则 ${basePresetArchive.combinationRule ?? '—'}（${basePresetArchive.compositionConfidence ?? '—'}），`
      + `runtimeApplied=${basePresetArchive.runtimeApplied ?? false}，`
      + `原因 ${basePresetArchive.notAppliedReason ?? '—'}。`,
  ));
  protocolGrid.append(slotBlock);

  const colorBlock = createReferenceElement('article', 'appearance-assets-block');
  colorBlock.dataset.appearanceBlock = 'colors';
  colorBlock.append(
    createReferenceElement('h3', '', '三套原版动态颜色表'),
    createReferenceElement(
      'p',
      'reference-note',
      '非零颜色索引已进入 WebGL 乘法近似染色；原版 replace/multiply/diffuse 精确混合与索引 0 清除语义仍保留为未闭合项。',
    ),
  );
  const colorList = createReferenceElement('div', 'appearance-color-tables');
  for (const table of colorTables) {
    const row = createReferenceElement('div', 'appearance-color-row');
    const swatches = createReferenceElement('div', 'appearance-color-swatches');
    for (const color of table.sampleColors ?? []) {
      const swatch = createReferenceElement('span', 'appearance-color-swatch');
      swatch.style.backgroundColor = /^#[0-9a-f]{6}$/i.test(color)
        ? color
        : 'transparent';
      swatch.title = color;
      swatches.append(swatch);
    }
    row.append(
      createReferenceElement(
        'strong',
        '',
        `${table.name} · ${table.count} 色`,
      ),
      createReferenceElement(
        'small',
        '',
        `视觉槽 ${table.slots.join('、')} · 源 ${table.sourceBase} → 运行时 ${table.runtimeBase}`,
      ),
      swatches,
    );
    colorList.append(row);
  }
  colorBlock.append(colorList);
  protocolGrid.append(colorBlock);

  const boundaryBlock = createReferenceElement('article', 'appearance-assets-block');
  boundaryBlock.dataset.appearanceBlock = 'integration';
  boundaryBlock.append(createReferenceElement(
    'h3',
    '',
    'Web 已接入链路与未闭合边界',
  ));
  const connectedList = createReferenceElement('ul', 'appearance-status-list is-connected');
  for (const entry of connected) {
    const item = createReferenceElement('li');
    item.append(
      createReferenceElement('strong', '', entry.label),
      createReferenceElement('span', '', entry.detail),
    );
    connectedList.append(item);
  }
  const unresolvedList = createReferenceElement('ul', 'appearance-status-list is-unresolved');
  for (const entry of unresolved) {
    const item = createReferenceElement('li');
    item.append(
      createReferenceElement('code', '', entry.code),
      createReferenceElement('strong', '', entry.label),
      createReferenceElement('span', '', entry.detail),
    );
    unresolvedList.append(item);
  }
  boundaryBlock.append(connectedList, unresolvedList);
  protocolGrid.append(boundaryBlock);
  protocolRoot.append(protocolGrid);

  const galleryHeading = createReferenceElement(
    'h3',
    'reference-panel-heading',
    '真实装备贴图与 NIF 样本',
  );
  galleryHeading.append(createReferenceElement(
    'small',
    '',
    '贴图来自 Resource/textures_png.grs，0136 由 DDS 回退派生；NIF 来自 Resource/item.grs。'
      + (evidence.scopeBoundary ? ` ${evidence.scopeBoundary}。` : ''),
  ));
  const samples = createReferenceElement('div', 'appearance-assets-samples');
  for (const textureId of [4, 37, 105, 136]) {
    const texture = textures.find((entry) => Number(entry.id) === textureId);
    if (!texture) continue;
    const figure = document.createElement('figure');
    const link = document.createElement('a');
    link.href = `/api/appearance-assets/textures/${texture.fileName}`;
    link.target = '_blank';
    link.rel = 'noopener';
    const image = document.createElement('img');
    image.src = link.href;
    image.alt = `${texture.fileName} 原版装备外观贴图`;
    link.append(image);
    const caption = createReferenceElement(
      'figcaption',
      '',
      `${texture.fileName} · ${texture.width}×${texture.height} · ${formatClientMapBytes(texture.bytes)}`
        + ` · ${appearanceReferenceSetsText(texture.referenceSets)}`
        + (texture.derivedFromDds ? ' · DDS 派生' : ''),
    );
    figure.append(link, caption);
    samples.append(figure);
  }
  gallery.append(galleryHeading, samples);
  const nifLinks = createReferenceElement('div', 'appearance-assets-nif-links');
  nifLinks.append(createReferenceElement('strong', '', '真实 NIF 样本：'));
  for (const nifId of [108, 116, 130, 138]) {
    const nif = nifs.find((entry) => Number(entry.id) === nifId);
    if (!nif) continue;
    const link = createReferenceElement('a', 'character-asset-link', nif.fileName);
    link.href = `/api/appearance-assets/nifs/${nif.fileName}`;
    link.target = '_blank';
    link.rel = 'noopener';
    nifLinks.append(link);
  }
  gallery.append(nifLinks);

  function referencePriority(referenceSets = []) {
    if (referenceSets.includes('lookcode')) return 0;
    if (referenceSets.includes('defaultEquipment')) return 1;
    return 2;
  }
  const orderedNifs = [...nifs].sort((left, right) => (
    referencePriority(left.referenceSets) - referencePriority(right.referenceSets)
    || Number(left.id) - Number(right.id)
  ));
  const orderedTextures = [...textures].sort((left, right) => (
    referencePriority(left.referenceSets) - referencePriority(right.referenceSets)
    || Number(left.id) - Number(right.id)
  ));

  function appendAppearanceRow({
    id,
    kind,
    fileLabel,
    referenceSets,
    statusText,
    geometryText,
    bytes,
    href,
    source,
  }) {
    const row = document.createElement('tr');
    row.dataset.appearanceKind = kind;
    row.dataset.appearanceId = String(id);
    const assetCell = createReferenceElement('td');
    const assetLink = createReferenceElement('a', 'character-asset-link', fileLabel);
    assetLink.href = href;
    assetLink.target = '_blank';
    assetLink.rel = 'noopener';
    assetCell.append(assetLink);
    const sourceCell = createReferenceElement(
      'td',
      '',
      `${source ?? '—'} · ${fileLabel}`,
    );
    row.append(
      assetCell,
      createReferenceElement('td', '', kind === 'nif' ? '装备 NIF' : '装备 PNG'),
      createReferenceElement('td', '', appearanceReferenceSetsText(referenceSets)),
      createReferenceElement('td', '', statusText),
      createReferenceElement('td', '', geometryText),
      createReferenceElement('td', '', formatClientMapBytes(bytes ?? 0)),
      sourceCell,
    );
    tableBody.append(row);
  }

  for (const nif of orderedNifs) {
    const geometryText = nif.summary
      ? `${nif.summary.shapeCount} shape · ${nif.summary.vertexCount} 顶点 · ${nif.summary.triangleCount} 三角`
      : '原样保留，未伪造解析几何';
    appendAppearanceRow({
      id: nif.id,
      kind: 'nif',
      fileLabel: nif.fileName,
      referenceSets: nif.referenceSets,
      statusText: nif.parseStatus === 'parsed'
        ? '已解析'
        : `原样保留 · ${nif.parseError ?? 'unsupported'}`,
      geometryText,
      bytes: nif.bytes,
      href: `/api/appearance-assets/nifs/${nif.fileName}`,
      source: nif.entryName,
    });
  }
  for (const texture of orderedTextures) {
    appendAppearanceRow({
      id: texture.id,
      kind: 'png',
      fileLabel: texture.fileName,
      referenceSets: texture.referenceSets,
      statusText: texture.derivedFromDds ? 'DDS 派生 PNG' : '原始 PNG',
      geometryText: `${texture.width}×${texture.height}`,
      bytes: texture.bytes,
      href: `/api/appearance-assets/textures/${texture.fileName}`,
      source: texture.entryName,
    });
  }
}

function renderCharacters() {
  syncCharacterCreationForm();
  const world = state.worlds.find((item) => item.id === state.selectedWorldId);
  $('#selectedWorldLabel').textContent = world ? `${world.name} · ${world.online} 人在线` : '';
  const list = $('#characterList');
  list.replaceChildren();
  const characters = state.characters.filter(
    (character) => character.worldId === state.selectedWorldId,
  ).sort((left, right) => (
    Number(isLegacyCharacter(left)) - Number(isLegacyCharacter(right))
    || Number(right.createdAt ?? 0) - Number(left.createdAt ?? 0)
  ));

  if (characters.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-card';
    empty.textContent = '这个 Zone 还没有角色。先在右侧创建一个角色。';
    list.append(empty);
    return;
  }

  for (const character of characters) {
    const legacy = isLegacyCharacter(character);
    const card = document.createElement('article');
    card.className = 'character-card';
    card.classList.toggle('is-legacy', legacy);
    const header = document.createElement('header');
    const avatar = document.createElement('span');
    avatar.className = 'character-avatar';
    avatar.style.setProperty('--character-color', character.color);
    const identity = document.createElement('div');
    const name = document.createElement('h3');
    name.textContent = character.name;
    const build = document.createElement('small');
    build.textContent = legacy
      ? `Lv.${character.level} · 旧版占位档案 · 无原版外观`
      : `Lv.${character.level} · ${describeCharacterBuild(character)}`;
    const location = document.createElement('small');
    location.textContent = `坐标 ${Math.round(character.x)}, ${Math.round(character.y)}`;
    identity.append(name, build, location);
    header.append(avatar, identity);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'enter-button';
    button.textContent = legacy ? '进入旧版档案' : '进入世界';
    button.addEventListener('click', () => enterWorld(character, button));
    card.append(header, button);
    list.append(card);
  }
}

function isLegacyCharacter(character) {
  return character?.creationSource === 'legacy-web-profile'
    || !character?.initialization;
}

$('#characterRaceSelect').addEventListener('change', (event) => {
  state.characterBuildRaceId = Number(event.currentTarget.value);
  resetCharacterStatAllocation();
  syncWorkbenchStarterVillage();
  updateCharacterCreationUi();
});

$('#characterClassSelect').addEventListener('change', (event) => {
  state.characterBuildClassId = Number(event.currentTarget.value);
  updateCharacterCreationUi();
});

$('#characterGenderSelect').addEventListener('change', (event) => {
  state.characterBuildGenderId = Number(event.currentTarget.value);
  updateCharacterCreationUi();
});

$('#characterStatInputs').addEventListener('input', (event) => {
  const input = event.target.closest('input[data-stat]');
  if (!input) return;
  const bonus = currentCharacterBuildBonus();
  const numeric = Number(input.value);
  const value = Number.isFinite(numeric)
    ? Math.max(0, Math.min(bonus, Math.trunc(numeric)))
    : 0;
  state.characterStatAllocation[input.dataset.stat] = value;
  updateCharacterCreationUi();
});

$('#characterStatEvenButton').addEventListener('click', () => {
  const bonus = currentCharacterBuildBonus();
  const stats = ['STR', 'DEX', 'VIT', 'MET', 'CHA'];
  const base = Math.floor(bonus / stats.length);
  let remainder = bonus % stats.length;
  for (const stat of stats) {
    state.characterStatAllocation[stat] = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
  }
  updateCharacterCreationUi();
});

$('#characterStatResetButton').addEventListener('click', () => {
  resetCharacterStatAllocation();
  updateCharacterCreationUi();
});

$('#characterForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const starterVillage = getWorkbenchStarterVillages().find(
    (village) => village.id === state.characterStarterVillageId,
  ) ?? null;
  if (!starterVillage || state.modalBusy) {
    showToast('该种族所属国家的新手村映射暂不可用');
    return;
  }
  const data = getCharacterInitArchive();
  if (!data) {
    showToast('建角初始化归档尚未加载');
    return;
  }
  const race = data.reference.races.find(
    (item) => item.id === state.characterBuildRaceId,
  );
  const characterClass = data.reference.classes.find(
    (item) => item.id === state.characterBuildClassId,
  );
  const gender = data.reference.genders.find(
    (item) => item.id === state.characterBuildGenderId,
  );
  const statAllocation = {
    STR: Number(state.characterStatAllocation.STR),
    DEX: Number(state.characterStatAllocation.DEX),
    VIT: Number(state.characterStatAllocation.VIT),
    MET: Number(state.characterStatAllocation.MET),
    CHA: Number(state.characterStatAllocation.CHA),
  };
  const total = Object.values(statAllocation).reduce((sum, value) => sum + value, 0);
  const validAllocation = race
    && Object.values(statAllocation).every(
      (value) => Number.isInteger(value) && value >= 0,
    )
    && total === race.bonus;
  if (!race || !characterClass || !gender || !validAllocation) {
    showToast(`五维自由点必须恰好分配 ${race?.bonus ?? '—'} 点`);
    updateCharacterCreationUi();
    return;
  }
  const button = event.currentTarget.querySelector('button[type="submit"]');
  const color = event.currentTarget.querySelector('input[name="color"]:checked')?.value;
  state.modalBusy = true;
  setBusy(button, true, '正在创建…');
  try {
    const result = await api('/api/characters', {
      method: 'POST',
      body: {
        starterVillageId: starterVillage.id,
        name: $('#characterName').value,
        color,
        raceId: race.id,
        classId: characterClass.id,
        genderId: gender.id,
        statAllocation,
      },
    });
    state.characters.push(result.character);
    state.selectedWorldId = result.character.worldId;
    $('#characterName').value = '';
    resetCharacterStatAllocation();
    renderWorlds();
    renderCharacters();
    showToast(
      `角色「${result.character.name}」已在 ${starterVillage.name} 创建：${characterInitShortLabel('race', race.key)} / ${characterInitShortLabel('class', characterClass.key)}`,
    );
  } catch (error) {
    showToast(error.message);
  } finally {
    state.modalBusy = false;
    setBusy(button, false);
    updateCharacterCreationUi();
  }
});

async function enterWorld(character, button) {
  setBusy(button, true, '正在兑换票据…');
  try {
    const result = await api('/api/tickets', {
      method: 'POST',
      body: { characterId: character.id },
    });
    connectGameSocket(result.ticket);
  } catch (error) {
    showToast(error.message);
    setBusy(button, false);
  }
}

function websocketUrl() {
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${scheme}://${location.host}/ws`;
}

function sendEnvelope(type, payload = {}) {
  if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
    return false;
  }
  state.wsSeq += 1;
  state.ws.send(JSON.stringify({ v: 1, type, seq: state.wsSeq, payload }));
  return true;
}

function connectGameSocket(ticket) {
  if (state.ws) {
    state.intentionalClose = true;
    state.ws.close(1000);
  }
  state.intentionalClose = false;
  state.wsSeq = 0;
  state.inputSeq = 0;
  state.lastMoveVector = '0,0';
  const socket = new WebSocket(websocketUrl());
  state.ws = socket;

  socket.addEventListener('open', () => {
    sendEnvelope('session.redeem', { ticket });
  });

  socket.addEventListener('message', (event) => {
    if (state.ws !== socket) {
      return;
    }
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    handleSocketMessage(message);
  });

  socket.addEventListener('close', (event) => {
    if (state.ws !== socket) {
      return;
    }
    const wasIntentional = state.intentionalClose;
    cleanupGame();
    if (!wasIntentional && views.game.hidden === false) {
      showToast(event.reason || '与游戏的连接已断开');
    }
    if (views.game.hidden === false || !wasIntentional) {
      enterLobby();
    }
  });

  socket.addEventListener('error', () => {
    // The close handler owns state cleanup and user feedback.
  });
}

function handleSocketMessage(message) {
  if (!message || message.v !== 1) {
    return;
  }
  const payload = message.payload || {};
  switch (message.type) {
    case 'session.ready':
      startGameSession(payload);
      break;
    case 'world.snapshot':
      applyWorldSnapshot(payload);
      break;
    case 'chat.event':
      appendChatMessage(payload, false);
      break;
    case 'pong':
      if (state.pingSentAt) {
        $('#hudPing').textContent = `${Math.max(0, Date.now() - state.pingSentAt)} ms`;
        state.pingSentAt = 0;
      }
      break;
    case 'error':
      showToast(payload.message || '服务器拒绝了该操作');
      break;
    default:
      break;
  }
}

function startGameSession(payload) {
  state.gameActive = true;
  state.selfId = payload.selfId;
  state.playerInfo = payload.player;
  state.world = payload.world;
  state.terrainImage = null;
  state.terrainKey = `${payload.world.id}:${payload.world.terrain?.preview?.dataUrl || ''}`;
  const terrainPreview = payload.world.terrain?.preview;
  if (terrainPreview?.dataUrl) {
    const terrainKey = state.terrainKey;
    const image = new Image();
    image.addEventListener('load', () => {
      if (state.terrainKey === terrainKey) {
        state.terrainImage = image;
      }
    });
    image.src = terrainPreview.dataUrl;
  }
  state.players.clear();
  for (const player of payload.players) {
    state.players.set(player.id, {
      ...player,
      rx: player.x,
      ry: player.y,
    });
  }
  state.mobs.clear();
  const initialMobs = Array.isArray(payload.mobs) ? payload.mobs : [];
  for (const mob of initialMobs) {
    state.mobs.set(mob.id, {
      ...mob,
      rx: mob.x,
      ry: mob.y,
    });
  }
  state.pointer.active = false;
  state.hoveredMobId = null;
  $('#gameCanvas').style.cursor = '';
  state.lastPlayerSignature = '';
  state.keys.clear();
  state.lastMoveVector = '0,0';
  state.lastFrameAt = performance.now();
  $('#hudWorldName').textContent = payload.world.name;
  $('#hudCharacterName').textContent = `${payload.player.name} · Lv.${payload.player.level}`;
  $('#gameCanvas').setAttribute('aria-label', `${payload.world.name}游戏世界`);
  $('#chatMessages').replaceChildren();
  appendChatMessage(
    { name: '世界', text: `你已进入 ${payload.world.name}。世界状态由服务端权威模拟。`, system: true },
    true,
  );
  showView('game');
  updateHud();
  renderPlayerList();
  startGameLoop();

  clearInterval(state.pingTimer);
  state.pingTimer = setInterval(() => {
    state.pingSentAt = Date.now();
    sendEnvelope('ping', { clientTime: state.pingSentAt });
  }, 3000);
  state.pingSentAt = Date.now();
  sendEnvelope('ping', { clientTime: state.pingSentAt });
}

function applyWorldSnapshot(payload) {
  const seen = new Set();
  for (const incoming of payload.players) {
    seen.add(incoming.id);
    const existing = state.players.get(incoming.id);
    if (existing) {
      Object.assign(existing, incoming);
    } else {
      state.players.set(incoming.id, {
        ...incoming,
        rx: incoming.x,
        ry: incoming.y,
      });
    }
  }
  for (const id of state.players.keys()) {
    if (!seen.has(id)) {
      state.players.delete(id);
    }
  }
  const seenMobs = new Set();
  const incomingMobs = Array.isArray(payload.mobs) ? payload.mobs : [];
  for (const incoming of incomingMobs) {
    seenMobs.add(incoming.id);
    const existing = state.mobs.get(incoming.id);
    if (existing) {
      Object.assign(existing, incoming);
    } else {
      state.mobs.set(incoming.id, {
        ...incoming,
        rx: incoming.x,
        ry: incoming.y,
      });
    }
  }
  for (const id of state.mobs.keys()) {
    if (!seenMobs.has(id)) {
      state.mobs.delete(id);
    }
  }
  if (state.hoveredMobId && !state.mobs.has(state.hoveredMobId)) {
    state.hoveredMobId = null;
  }
  updateHud();
  renderPlayerList();
}

function updateHud() {
  const self = state.players.get(state.selfId);
  if (!self) {
    return;
  }
  $('#hudCoords').textContent = `坐标 ${Math.round(self.x)}, ${Math.round(self.y)}`;
  $('#hudOnline').textContent = `${state.players.size} 人同图`;
  $('#hudMobs').textContent = `附近刷点 ${state.mobs.size}`;
  $('#playerCount').textContent = String(state.players.size);
}

function renderPlayerList() {
  const sorted = Array.from(state.players.values()).sort((a, b) => a.id - b.id);
  const signature = sorted.map((player) => `${player.id}:${player.level}`).join('|');
  if (signature === state.lastPlayerSignature) {
    return;
  }
  state.lastPlayerSignature = signature;
  const list = $('#playerList');
  list.replaceChildren();
  for (const player of sorted) {
    const item = document.createElement('li');
    const swatch = document.createElement('span');
    swatch.className = 'player-swatch';
    swatch.style.setProperty('--player-color', player.color);
    const name = document.createElement('span');
    name.textContent = player.id === state.selfId ? `${player.name}（你）` : player.name;
    const level = document.createElement('span');
    level.className = 'player-level';
    level.textContent = `Lv.${player.level}`;
    item.append(swatch, name, level);
    list.append(item);
  }
}

function appendChatMessage(message, system) {
  const container = $('#chatMessages');
  const line = document.createElement('div');
  line.className = 'chat-line';
  if (system || message.system) {
    line.classList.add('is-system');
    line.textContent = message.text;
  } else {
    line.style.setProperty('--chat-color', message.color || '#ffb267');
    const speaker = document.createElement('strong');
    speaker.textContent = `${message.name}：`;
    line.append(speaker, document.createTextNode(message.text));
  }
  container.append(line);
  while (container.children.length > 80) {
    container.firstElementChild.remove();
  }
  container.scrollTop = container.scrollHeight;
}

$('#chatForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = $('#chatInput');
  const text = input.value.trim();
  if (!text || !state.gameActive) {
    return;
  }
  if (sendEnvelope('chat.send', { text })) {
    input.value = '';
  }
});

const keyDirections = new Map([
  ['KeyW', [0, -1]],
  ['ArrowUp', [0, -1]],
  ['KeyS', [0, 1]],
  ['ArrowDown', [0, 1]],
  ['KeyA', [-1, 0]],
  ['ArrowLeft', [-1, 0]],
  ['KeyD', [1, 0]],
  ['ArrowRight', [1, 0]],
]);

function isTypingTarget(target) {
  return target instanceof HTMLElement &&
    (target.matches('input, textarea, select') || target.isContentEditable);
}

function movementVector() {
  let dx = 0;
  let dy = 0;
  for (const code of state.keys) {
    const direction = keyDirections.get(code);
    if (direction) {
      dx += direction[0];
      dy += direction[1];
    }
  }
  if (dx !== 0 && dy !== 0) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
  }
  return [dx, dy];
}

function syncMovementInput() {
  const [dx, dy] = movementVector();
  const signature = `${dx.toFixed(3)},${dy.toFixed(3)}`;
  if (signature === state.lastMoveVector) {
    return;
  }
  state.lastMoveVector = signature;
  state.inputSeq += 1;
  sendEnvelope('input.move', { dx, dy, seq: state.inputSeq });
}

window.addEventListener('keydown', (event) => {
  if (!state.gameActive || isTypingTarget(event.target) || !keyDirections.has(event.code)) {
    return;
  }
  event.preventDefault();
  state.keys.add(event.code);
  syncMovementInput();
});

window.addEventListener('keyup', (event) => {
  if (!keyDirections.has(event.code)) {
    return;
  }
  if (state.gameActive && !isTypingTarget(event.target)) {
    event.preventDefault();
  }
  state.keys.delete(event.code);
  if (state.gameActive) {
    syncMovementInput();
  }
});

function clearMovement() {
  state.keys.clear();
  if (state.gameActive) {
    syncMovementInput();
  }
}

window.addEventListener('blur', clearMovement);
$('#chatInput').addEventListener('focus', clearMovement);

$('#leaveButton').addEventListener('click', () => {
  state.intentionalClose = true;
  if (state.ws) {
    state.ws.close(1000, 'left_world');
  } else {
    cleanupGame();
    enterLobby();
  }
});

function cleanupGame() {
  state.gameActive = false;
  state.ws = null;
  state.world = null;
  state.selfId = null;
  state.playerInfo = null;
  state.players.clear();
  state.mobs.clear();
  state.pointer.active = false;
  state.hoveredMobId = null;
  state.keys.clear();
  state.lastMoveVector = '0,0';
  clearInterval(state.pingTimer);
  state.pingTimer = null;
  if (state.animationFrame) {
    cancelAnimationFrame(state.animationFrame);
    state.animationFrame = null;
  }
  $('#hudPing').textContent = '-- ms';
  $('#hudMobs').textContent = '附近刷点 0';
  $('#gameCanvas').style.cursor = '';
}

function startGameLoop() {
  if (state.animationFrame) {
    cancelAnimationFrame(state.animationFrame);
  }
  const frame = (timestamp) => {
    if (!state.gameActive) {
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (timestamp - state.lastFrameAt) / 1000));
    state.lastFrameAt = timestamp;
    const smoothing = 1 - Math.exp(-dt * 13);
    for (const player of state.players.values()) {
      player.rx += (player.x - player.rx) * smoothing;
      player.ry += (player.y - player.ry) * smoothing;
    }
    for (const mob of state.mobs.values()) {
      mob.rx += (mob.x - mob.rx) * smoothing;
      mob.ry += (mob.y - mob.ry) * smoothing;
    }
    drawGame();
    state.animationFrame = requestAnimationFrame(frame);
  };
  state.animationFrame = requestAnimationFrame(frame);
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawGame() {
  const canvas = $('#gameCanvas');
  const world = state.world;
  const self = state.players.get(state.selfId);
  if (!world || !self) {
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.max(1, Math.floor(rect.width * dpr));
  const pixelHeight = Math.max(1, Math.floor(rect.height * dpr));
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const ctx = canvas.getContext('2d');
  const zoom = rect.width < 720 ? 0.82 : 1;
  const viewWorldWidth = rect.width / zoom;
  const viewWorldHeight = rect.height / zoom;
  const cameraX = Math.max(0, Math.min(world.width - viewWorldWidth, self.rx - viewWorldWidth / 2));
  const cameraY = Math.max(0, Math.min(world.height - viewWorldHeight, self.ry - viewWorldHeight / 2));

  ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -cameraX * dpr * zoom, -cameraY * dpr * zoom);
  const theme = world.theme;
  const skyGradient = ctx.createLinearGradient(0, 0, 0, world.height);
  skyGradient.addColorStop(0, theme.groundAlt);
  skyGradient.addColorStop(1, theme.ground);
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, world.width, world.height);

  if (state.terrainImage && world.terrain) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(state.terrainImage, 0, 0, world.width, world.height);
  }
  drawGroundPattern(ctx, world);
  drawWorldStructure(ctx, world);

  for (const obstacle of world.obstacles) {
    if (obstacle.type === 'building') {
      drawBuilding(ctx, obstacle, theme);
    } else if (obstacle.type === 'rock') {
      drawRock(ctx, obstacle, theme);
    }
  }
  for (const prop of world.props) {
    if (prop.type === 'tree') {
      drawTree(ctx, prop, theme);
    } else if (prop.type === 'lamp') {
      drawLamp(ctx, prop, theme);
    } else if (prop.type === 'well') {
      drawWell(ctx, prop, theme);
    } else if (prop.type === 'stall') {
      drawStall(ctx, prop, theme);
    }
  }

  const players = Array.from(state.players.values());
  const mobs = Array.from(state.mobs.values());
  const hoveredMob = findHoveredMob(mobs, zoom, cameraX, cameraY);
  const nextHoveredMobId = hoveredMob?.id ?? null;
  if (state.hoveredMobId !== nextHoveredMobId) {
    state.hoveredMobId = nextHoveredMobId;
    canvas.style.cursor = hoveredMob ? 'help' : '';
  }
  const view = {
    cameraX,
    cameraY,
    width: viewWorldWidth,
    height: viewWorldHeight,
  };
  const labeledMobIds = layoutMobLabels(ctx, {
    players,
    mobs,
    self,
    hoveredMob,
    view,
  });
  const actors = [
    ...players.map((player) => ({ kind: 'player', actor: player })),
    ...mobs.map((mob) => ({ kind: 'mob', actor: mob })),
  ].sort((left, right) => left.actor.ry - right.actor.ry);
  for (const { kind, actor } of actors) {
    if (kind === 'player') {
      drawPlayer(ctx, actor, actor.id === state.selfId);
    } else {
      drawMob(
        ctx,
        actor,
        actor.id === state.hoveredMobId,
        labeledMobIds.has(actor.id) && actor.id !== state.hoveredMobId,
      );
    }
  }
  if (hoveredMob) {
    drawMobTooltip(ctx, hoveredMob, view);
  }

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = theme.ink;
  ctx.font = '700 42px "Microsoft YaHei", sans-serif';
  ctx.fillText(`GAYAX ZONE ${world.id}`, 28, world.height - 32);
  ctx.restore();
}

function drawGroundPattern(ctx, world) {
  if (state.terrainImage && world.terrain) {
    return;
  }
  const theme = world.theme;
  const step = Math.max(32, Math.min(world.width, world.height) / 20);
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = theme.groundAlt;
  ctx.lineWidth = 1.5;
  for (let x = step; x < world.width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, world.height);
    ctx.stroke();
  }
  for (let y = step; y < world.height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(world.width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWorldStructure(ctx, world) {
  const theme = world.theme;
  const spawn = world.spawn;

  ctx.save();
  ctx.translate(spawn.x, spawn.y);
  ctx.beginPath();
  ctx.ellipse(0, 0, 82, 56, 0, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = theme.pathEdge;
  ctx.globalAlpha = 0.48;
  ctx.setLineDash([10, 12]);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = theme.pathEdge;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, world.width - 4, world.height - 4);
  ctx.restore();

  for (const obstacle of world.obstacles) {
    if (obstacle.type !== 'water') {
      continue;
    }
    const gradient = ctx.createLinearGradient(
      obstacle.x,
      obstacle.y,
      obstacle.x,
      obstacle.y + obstacle.h,
    );
    gradient.addColorStop(0, theme.water);
    gradient.addColorStop(1, '#173f55');
    ctx.fillStyle = gradient;
    ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
    ctx.strokeStyle = theme.waterHi;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 2;
    for (let y = obstacle.y + 16; y < obstacle.y + obstacle.h; y += 22) {
      ctx.beginPath();
      for (let x = obstacle.x; x <= obstacle.x + obstacle.w; x += 18) {
        const wave = Math.sin((x + performance.now() * 0.02) * 0.04) * 3;
        if (x === obstacle.x) {
          ctx.moveTo(x, y + wave);
        } else {
          ctx.lineTo(x, y + wave);
        }
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawBuilding(ctx, obstacle, theme) {
  const { x, y, w, h } = obstacle;
  ctx.save();
  ctx.fillStyle = 'rgba(7, 20, 31, 0.26)';
  ctx.fillRect(x + 14, y + 16, w, h);

  const wall = ctx.createLinearGradient(x, y, x, y + h);
  wall.addColorStop(0, theme.wall);
  wall.addColorStop(1, theme.ink);
  ctx.fillStyle = wall;
  ctx.fillRect(x, y + 45, w, h - 45);

  ctx.fillStyle = theme.roof;
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 54);
  ctx.lineTo(x + 36, y);
  ctx.lineTo(x + w - 36, y);
  ctx.lineTo(x + w + 16, y + 54);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(245,251,255,0.82)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 51);
  ctx.lineTo(x + 38, y + 5);
  ctx.lineTo(x + w - 38, y + 5);
  ctx.lineTo(x + w + 9, y + 51);
  ctx.stroke();

  const width = Math.max(3, Math.floor(w / 72));
  const gap = (w - width * 28) / (width + 1);
  for (let index = 0; index < width; index += 1) {
    const wx = x + gap + index * (28 + gap);
    const wy = y + 82;
    const glow = ctx.createRadialGradient(wx + 11, wy + 15, 1, wx + 11, wy + 15, 42);
    glow.addColorStop(0, 'rgba(255,187,108,0.75)');
    glow.addColorStop(1, 'rgba(255,187,108,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(wx - 30, wy - 25, 82, 82);
    ctx.fillStyle = theme.lamp;
    ctx.fillRect(wx, wy, 22, 28);
    ctx.fillStyle = 'rgba(80,48,28,0.42)';
    ctx.fillRect(wx + 9, wy, 3, 28);
    ctx.fillRect(wx, wy + 12, 22, 3);
  }
  ctx.restore();
}

function drawRock(ctx, obstacle, theme) {
  const { x, y, w, h } = obstacle;
  ctx.save();
  ctx.fillStyle = 'rgba(8,24,34,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 8, y + h - 4, w * 0.52, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  const rock = ctx.createLinearGradient(x, y, x, y + h);
  rock.addColorStop(0, '#7893a0');
  rock.addColorStop(1, theme.roof);
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.1, y + h * 0.78);
  ctx.quadraticCurveTo(x + w * 0.1, y + h * 0.3, x + w * 0.42, y + h * 0.12);
  ctx.quadraticCurveTo(x + w * 0.78, y, x + w * 0.92, y + h * 0.52);
  ctx.lineTo(x + w, y + h * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(248,252,255,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.15, y + h * 0.42);
  ctx.quadraticCurveTo(x + w * 0.42, y + h * 0.1, x + w * 0.75, y + h * 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawTree(ctx, prop, theme) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,24,34,0.2)';
  ctx.beginPath();
  ctx.ellipse(prop.x + 8, prop.y + 25, 34, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a5148';
  ctx.fillRect(prop.x - 6, prop.y - 12, 12, 42);
  const canopy = ctx.createRadialGradient(prop.x - 12, prop.y - 38, 4, prop.x, prop.y - 24, 52);
  canopy.addColorStop(0, theme.tree);
  canopy.addColorStop(1, theme.ink);
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.arc(prop.x, prop.y - 26, 40, 0, Math.PI * 2);
  ctx.arc(prop.x - 28, prop.y - 8, 27, 0, Math.PI * 2);
  ctx.arc(prop.x + 28, prop.y - 8, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248,252,255,0.72)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(prop.x, prop.y - 31, 32, Math.PI * 1.12, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

function drawLamp(ctx, prop, theme) {
  ctx.save();
  const glow = ctx.createRadialGradient(prop.x, prop.y - 38, 3, prop.x, prop.y - 38, 76);
  glow.addColorStop(0, 'rgba(255,180,92,0.42)');
  glow.addColorStop(1, 'rgba(255,180,92,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(prop.x, prop.y - 38, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = theme.roof;
  ctx.fillRect(prop.x - 4, prop.y - 36, 8, 46);
  ctx.fillStyle = theme.lamp;
  roundedRect(ctx, prop.x - 10, prop.y - 54, 20, 24, 6);
  ctx.fill();
  ctx.fillStyle = theme.roof;
  ctx.beginPath();
  ctx.moveTo(prop.x - 15, prop.y - 54);
  ctx.lineTo(prop.x, prop.y - 66);
  ctx.lineTo(prop.x + 15, prop.y - 54);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWell(ctx, prop, theme) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,24,34,0.2)';
  ctx.beginPath();
  ctx.ellipse(prop.x + 8, prop.y + 20, 38, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#66828f';
  ctx.beginPath();
  ctx.ellipse(prop.x, prop.y, 34, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = theme.water;
  ctx.beginPath();
  ctx.ellipse(prop.x, prop.y - 2, 24, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = theme.roof;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(prop.x - 28, prop.y);
  ctx.lineTo(prop.x - 28, prop.y - 44);
  ctx.lineTo(prop.x + 28, prop.y - 44);
  ctx.lineTo(prop.x + 28, prop.y);
  ctx.stroke();
  ctx.fillStyle = theme.roof;
  ctx.beginPath();
  ctx.moveTo(prop.x - 42, prop.y - 40);
  ctx.lineTo(prop.x, prop.y - 68);
  ctx.lineTo(prop.x + 42, prop.y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(248,252,255,0.78)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(prop.x - 32, prop.y - 43);
  ctx.lineTo(prop.x, prop.y - 63);
  ctx.lineTo(prop.x + 32, prop.y - 43);
  ctx.stroke();
  ctx.restore();
}

function drawStall(ctx, prop, theme) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,24,34,0.22)';
  ctx.fillRect(prop.x - 34, prop.y + 6, 80, 20);
  ctx.fillStyle = theme.roof;
  ctx.fillRect(prop.x - 42, prop.y - 4, 84, 32);
  ctx.fillStyle = theme.accent;
  for (let index = 0; index < 6; index += 1) {
    if (index % 2 === 0) {
      ctx.fillRect(prop.x - 42 + index * 14, prop.y - 24, 14, 22);
    }
  }
  ctx.fillStyle = '#f4ede5';
  for (let index = 1; index < 6; index += 2) {
    ctx.fillRect(prop.x - 42 + index * 14, prop.y - 24, 14, 22);
  }
  ctx.fillStyle = theme.ink;
  ctx.fillRect(prop.x - 36, prop.y - 22, 4, 50);
  ctx.fillRect(prop.x + 32, prop.y - 22, 4, 50);
  ctx.fillStyle = 'rgba(255,190,110,0.55)';
  ctx.beginPath();
  ctx.arc(prop.x, prop.y + 10, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, player, isSelf) {
  ctx.save();
  ctx.translate(player.rx, player.ry);
  ctx.fillStyle = 'rgba(4,15,24,0.3)';
  ctx.beginPath();
  ctx.ellipse(4, 19, 23, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isSelf) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();
  }

  const body = ctx.createRadialGradient(-7, -8, 2, 0, 0, 24);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.2, player.color);
  body.addColorStop(1, '#183442');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.58)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const facingLength = Math.hypot(player.dirX, player.dirY);
  if (facingLength > 0.01) {
    ctx.rotate(Math.atan2(player.dirY, player.dirX));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(8, -5);
    ctx.lineTo(8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-Math.atan2(player.dirY, player.dirX));
  }

  ctx.fillStyle = '#f7fbfd';
  ctx.font = '700 14px "Microsoft YaHei UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(Array.from(player.name)[0] || '旅', 0, 1);

  const label = isSelf ? `${player.name} · 你` : player.name;
  ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
  const textWidth = ctx.measureText(label).width;
  const labelWidth = textWidth + 22;
  ctx.fillStyle = 'rgba(6,19,29,0.8)';
  roundedRect(ctx, -labelWidth / 2, -57, labelWidth, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#f3f8fa';
  ctx.fillText(label, 0, -44);

  ctx.fillStyle = 'rgba(8,22,32,0.8)';
  roundedRect(ctx, -22, 29, 44, 5, 3);
  ctx.fill();
  ctx.fillStyle = player.hp / player.maxHp > 0.3 ? '#69d9bd' : '#ff796f';
  roundedRect(ctx, -21, 30, 42 * Math.max(0, player.hp / player.maxHp), 3, 2);
  ctx.fill();
  ctx.restore();
}

function mobLevelText(level) {
  const min = Number.isFinite(level?.min) ? level.min : null;
  const max = Number.isFinite(level?.max) ? level.max : null;
  if (min === null && max === null) {
    return '等级未知';
  }
  if (max === null || min === max) {
    return `Lv.${min}`;
  }
  if (min === null) {
    return `Lv.${max}`;
  }
  return `Lv.${min}–${max}`;
}

function mobMetaText(mob) {
  const baseHp = Number.isFinite(mob.baseHp) ? `基础 HP ${mob.baseHp}` : '基础 HP 未知';
  const roleSuffix = mob.hasNpcRoles ? ' · 服务 NPC' : '';
  return `${mobLevelText(mob.level)} · ${baseHp}${roleSuffix}`;
}

function mobNameText(mob) {
  return mob.name || `Mob #${mob.mobId ?? '?'}`;
}

function mobRolesText(mob) {
  const entries = Object.entries(mob.roles ?? {});
  if (entries.length === 0) {
    return '未标';
  }
  return entries.map(([key, value]) => `${key}=${value}`).join(', ');
}

function mobLabelMetrics(ctx, mob) {
  const name = mobNameText(mob);
  const meta = mobMetaText(mob);
  ctx.save();
  ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
  const nameWidth = ctx.measureText(name).width;
  ctx.font = '600 11px "Microsoft YaHei UI", sans-serif';
  const metaWidth = ctx.measureText(meta).width;
  ctx.restore();
  return {
    name,
    meta,
    width: Math.min(240, Math.max(96, Math.max(nameWidth, metaWidth) + 22)),
  };
}

function mobLabelBounds(ctx, mob) {
  const metrics = mobLabelMetrics(ctx, mob);
  return {
    width: metrics.width,
    height: 44,
    x: mob.rx - metrics.width / 2,
    y: mob.ry - 76,
  };
}

function mobLabel(width) {
  return {
    width,
    height: 44,
    top: -76,
  };
}

function rectanglesOverlap(left, right, margin = 5) {
  return (
    left.x < right.x + right.width + margin
    && left.x + left.width + margin > right.x
    && left.y < right.y + right.height + margin
    && left.y + left.height + margin > right.y
  );
}

function findHoveredMob(mobs, zoom, cameraX, cameraY) {
  if (!state.pointer.active) {
    return null;
  }
  const worldX = cameraX + state.pointer.x / zoom;
  const worldY = cameraY + state.pointer.y / zoom;
  const hitRadius = 28 / zoom;
  let closest = null;
  let closestDistance = hitRadius * hitRadius;
  for (const mob of mobs) {
    const dx = mob.rx - worldX;
    const dy = mob.ry - worldY;
    const distance = dx * dx + dy * dy;
    if (distance <= closestDistance) {
      closest = mob;
      closestDistance = distance;
    }
  }
  return closest;
}

function layoutMobLabels(ctx, { players, mobs, self, hoveredMob, view }) {
  const occupied = [];
  for (const player of players) {
    occupied.push({
      x: player.rx - 30,
      y: player.ry - 30,
      width: 60,
      height: 64,
    });
    const label = player.id === state.selfId ? `${player.name} · 你` : player.name;
    ctx.save();
    ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
    const labelWidth = ctx.measureText(label).width + 22;
    ctx.restore();
    occupied.push({
      x: player.rx - labelWidth / 2,
      y: player.ry - 57,
      width: labelWidth,
      height: 24,
    });
  }
  for (const mob of mobs) {
    occupied.push({
      x: mob.rx - 24,
      y: mob.ry - 24,
      width: 48,
      height: 50,
    });
  }

  const minX = view.cameraX - 24;
  const maxX = view.cameraX + view.width + 24;
  const minY = view.cameraY - 24;
  const maxY = view.cameraY + view.height + 24;
  const orderedMobs = mobs
    .filter((mob) => mob.rx >= minX && mob.rx <= maxX && mob.ry >= minY && mob.ry <= maxY)
    .sort((left, right) => {
      if (left.id === right.id) return 0;
      if (left.id === hoveredMob?.id) return -1;
      if (right.id === hoveredMob?.id) return 1;
      const leftDistance = Math.hypot(left.rx - self.rx, left.ry - self.ry);
      const rightDistance = Math.hypot(right.rx - self.rx, right.ry - self.ry);
      return leftDistance - rightDistance || String(left.id).localeCompare(String(right.id));
    });

  const labeled = new Set();
  for (const mob of orderedMobs) {
    const isHovered = mob.id === hoveredMob?.id;
    const bounds = isHovered
      ? mobTooltipLayout(ctx, mob, view)
      : mobLabelBounds(ctx, mob);
    if (isHovered) {
      labeled.add(mob.id);
      occupied.push(bounds);
      continue;
    }
    if (
      bounds.x < view.cameraX + 8
      || bounds.x + bounds.width > view.cameraX + view.width - 8
      || bounds.y < view.cameraY + 8
    ) {
      continue;
    }
    if (occupied.some((rect) => rectanglesOverlap(bounds, rect))) {
      continue;
    }
    labeled.add(mob.id);
    occupied.push(bounds);
  }
  return labeled;
}

function drawMobLabel(ctx, mob, isHovered) {
  const { name, meta, width } = mobLabelMetrics(ctx, mob);
  const frame = mobLabel(width);
  const isNpc = Boolean(mob.hasNpcRoles);
  ctx.fillStyle = 'rgba(8,17,24,0.9)';
  roundedRect(ctx, -frame.width / 2, frame.top, frame.width, frame.height, 14);
  ctx.fill();
  ctx.strokeStyle = isNpc
    ? (isHovered ? 'rgba(175,244,250,0.96)' : 'rgba(117,215,223,0.62)')
    : (isHovered ? 'rgba(255,211,160,0.95)' : 'rgba(255,178,103,0.58)');
  ctx.lineWidth = isHovered ? 2 : 1.3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff2e2';
  ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
  ctx.fillText(name, 0, -60, frame.width - 18);
  ctx.fillStyle = isNpc ? '#8ce8ee' : '#ffc98d';
  ctx.font = '600 11px "Microsoft YaHei UI", sans-serif';
  ctx.fillText(meta, 0, -42, frame.width - 18);
}

function drawMob(ctx, mob, isHovered, showLabel) {
  ctx.save();
  ctx.translate(mob.rx, mob.ry);
  const isNpc = Boolean(mob.hasNpcRoles);

  ctx.fillStyle = 'rgba(4,15,24,0.32)';
  ctx.beginPath();
  ctx.ellipse(3, 20, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isHovered) {
    ctx.strokeStyle = isNpc
      ? 'rgba(130,232,238,0.58)'
      : 'rgba(255,197,132,0.52)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const body = ctx.createLinearGradient(-18, -18, 18, 18);
  if (isNpc) {
    body.addColorStop(0, isHovered ? '#3f6068' : '#35525b');
    body.addColorStop(1, '#24333c');
  } else {
    body.addColorStop(0, isHovered ? '#72543e' : '#5b4738');
    body.addColorStop(1, '#2d2927');
  }
  ctx.fillStyle = body;
  roundedRect(ctx, -18, -18, 36, 36, 9);
  ctx.fill();
  ctx.strokeStyle = isNpc
    ? (isHovered ? '#d9fcff' : '#75d7df')
    : (isHovered ? '#ffe0b9' : '#ffb267');
  ctx.lineWidth = isHovered ? 3 : 2.4;
  ctx.stroke();

  ctx.fillStyle = isNpc ? 'rgba(117,215,223,0.22)' : 'rgba(255,178,103,0.26)';
  ctx.strokeStyle = isNpc ? 'rgba(216,251,255,0.9)' : 'rgba(255,226,190,0.84)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(11, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isNpc ? '#e8fcff' : '#fff0dd';
  ctx.beginPath();
  ctx.arc(0, 0, 3.3, 0, Math.PI * 2);
  ctx.fill();

  if (showLabel) {
    drawMobLabel(ctx, mob, isHovered);
  }
  ctx.restore();
}

function mobTooltipLayout(ctx, mob, view) {
  const heading = mob.sourceHeading ?? {};
  const name = mobNameText(mob);
  const metaColor = mob.hasNpcRoles ? '#8ce8ee' : '#ffc98d';
  const ruleText = mob.isLinkMob
    ? `LinkMob #${mob.linkMobFlag ?? '—'}${mob.isChief ? ' 首领' : ''}`
    : '加权单选';
  const originLabels = {
    center: '组中心',
    'group-circle': '组圆内采样',
    'chief-center': '首领中心',
    'chief-circle': '首领圆内采样',
  };
  const originText = originLabels[mob.spawnOriginMode] ?? '落点未确认';
  const lines = [
    {
      text: mobMetaText(mob),
      color: metaColor,
      font: '600 11px "Microsoft YaHei UI", sans-serif',
    },
    {
      text: `刷点 #${mob.spawnGroupId ?? '—'} · Mob #${mob.mobId ?? '—'} · 模型 #${mob.model ?? '—'}`,
      color: '#d8c7b4',
      font: '600 11px "Microsoft YaHei UI", sans-serif',
    },
    {
      text: `类型 ${mob.mobType ?? '—'} / ${mob.positionType ?? '—'} · 来源头向 ${heading.spawnGroup ?? '—'} / ${heading.npcSpawn ?? '—'}`,
      color: '#d8c7b4',
      font: '600 11px "Microsoft YaHei UI", sans-serif',
    },
    {
      text: `原表职能 ${mobRolesText(mob)} · 不据此推定为敌对怪`,
      color: mob.hasNpcRoles ? '#aeeef2' : '#d8c7b4',
      font: '600 10px "Microsoft YaHei UI", sans-serif',
    },
    {
      text: `${ruleText} · ${originText} · 重生 ${mob.respawnSeconds ?? '—'}s`,
      color: '#d8c7b4',
      font: '600 10px "Microsoft YaHei UI", sans-serif',
    },
    {
      text: '工作台 2D 预览不载入 3D 外观；真实 NIF/PNG 见游戏入口与模型归档',
      color: '#aebbc2',
      font: '600 10px "Microsoft YaHei UI", sans-serif',
    },
  ];
  ctx.save();
  ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
  let contentWidth = ctx.measureText(name).width;
  for (const line of lines) {
    ctx.font = line.font;
    contentWidth = Math.max(contentWidth, ctx.measureText(line.text).width);
  }
  ctx.restore();
  const width = Math.min(360, Math.max(220, contentWidth + 28));
  const height = 148;
  let x = mob.rx - width / 2;
  let y = mob.ry - 32 - height;
  if (y < view.cameraY + 8) {
    y = mob.ry + 32;
  }
  y = Math.max(
    view.cameraY + 8,
    Math.min(view.cameraY + view.height - height - 8, y),
  );
  x = Math.max(
    view.cameraX + 8,
    Math.min(view.cameraX + view.width - width - 8, x),
  );
  return {
    name,
    lines,
    width,
    height,
    x,
    y,
  };
}

function drawMobTooltip(ctx, mob, view) {
  const layout = mobTooltipLayout(ctx, mob, view);
  ctx.save();
  ctx.fillStyle = 'rgba(8,17,24,0.95)';
  roundedRect(ctx, layout.x, layout.y, layout.width, layout.height, 14);
  ctx.fill();
  ctx.strokeStyle = mob.hasNpcRoles
    ? 'rgba(117,215,223,0.92)'
    : 'rgba(255,190,122,0.9)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff2e2';
  ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
  ctx.fillText(layout.name, layout.x + 14, layout.y + 20, layout.width - 28);
  ctx.fillStyle = layout.lines[0].color;
  ctx.font = layout.lines[0].font;
  ctx.fillText(layout.lines[0].text, layout.x + 14, layout.y + 40, layout.width - 28);
  ctx.strokeStyle = mob.hasNpcRoles
    ? 'rgba(117,215,223,0.28)'
    : 'rgba(255,178,103,0.26)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(layout.x + 14, layout.y + 52);
  ctx.lineTo(layout.x + layout.width - 14, layout.y + 52);
  ctx.stroke();
  ctx.fillStyle = layout.lines[1].color;
  ctx.font = layout.lines[1].font;
  ctx.fillText(layout.lines[1].text, layout.x + 14, layout.y + 66, layout.width - 28);
  for (const [index, line] of layout.lines.slice(2).entries()) {
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    ctx.fillText(
      line.text,
      layout.x + 14,
      layout.y + 84 + index * 16,
      layout.width - 28,
    );
  }
  ctx.restore();
}

const gameCanvas = $('#gameCanvas');
function updateCanvasPointer(event) {
  const rect = gameCanvas.getBoundingClientRect();
  state.pointer.x = event.clientX - rect.left;
  state.pointer.y = event.clientY - rect.top;
  state.pointer.active = true;
}

gameCanvas.addEventListener('pointermove', updateCanvasPointer);
gameCanvas.addEventListener('pointerdown', updateCanvasPointer);
for (const eventName of ['pointerleave', 'pointercancel']) {
  gameCanvas.addEventListener(eventName, () => {
    state.pointer.active = false;
    state.hoveredMobId = null;
    gameCanvas.style.cursor = '';
  });
}

window.addEventListener('resize', () => {
  if (state.gameActive) {
    drawGame();
  }
});

async function bootstrap() {
  switchAuthTab('login');
  if (!state.token) {
    showView('auth');
    return;
  }
  try {
    const result = await api('/api/me');
    state.user = result.user;
    await enterLobby();
  } catch {
    clearSession();
    showView('auth');
  }
}

bootstrap();
