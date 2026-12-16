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

export function resolveMagicAssetVisual(
  descriptor = {},
  manifest = null,
  options = {},
) {
  if (!manifest || typeof manifest !== 'object') return null;
  const mappings = manifest.visualMappings;
  if (!mappings || typeof mappings !== 'object') return null;
  const presets = mappings.presets;
  if (!presets || typeof presets !== 'object') return null;
  const textures = Array.isArray(manifest.textures) ? manifest.textures : [];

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

  const textureBaseUrl = normalizeBaseUrl(
    options.textureBaseUrl ?? descriptor.textureBaseUrl,
  );
  const frames = textures
    .filter((texture) => (
      texture
      && texture.stem === stem
      && Number.isInteger(texture.frameIndex)
      && VALID_TEXTURE_FILE.test(texture.fileName)
    ))
    .sort((left, right) => left.frameIndex - right.frameIndex)
    .map((texture) => ({
      fileName: texture.fileName,
      frameIndex: texture.frameIndex,
      width: texture.width ?? null,
      height: texture.height ?? null,
      url: magicTextureUrl(texture.fileName, textureBaseUrl),
    }))
    .filter((frame) => frame.url);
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
    textureUrl(fileName) {
      return magicTextureUrl(fileName, textures);
    },
  };
}
