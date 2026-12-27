import { APP_BUILD, APP_CHANNEL_KIND, APP_VERSION, HOST_PLUGIN_API } from './core.js';
import { compareVersion } from './market.js';

export const capabilities = ['audio.analyze','timeline.addEffects','shader.register','scene.apply','stage.output'];
const aliases = new Map(['aurora','scene-market','stage-key'].map(id => [id,'tatsukini-neon-'+id]));
export const canonicalId = id => aliases.get(id) || id;

export function checkCompatibility(manifest) {
  const rules = manifest.compatibility || {};
  const id = canonicalId(manifest.id);
  const legacyR = ['tatsukini-n-s-addon-manager-r','tatsukini-neon-addon-api-r'].includes(id);
  if (legacyR && APP_CHANNEL_KIND !== 'stable') throw Error('R 版仅供 Stable 使用，请安装 C 版');
  if (rules.channels && (!Array.isArray(rules.channels) || !rules.channels.includes(APP_CHANNEL_KIND)))
    throw Error('插件不支持当前频道 '+APP_CHANNEL_KIND);
  if (Number(manifest.apiVersion)>HOST_PLUGIN_API) throw Error('需要插件 apiVersion '+manifest.apiVersion);
  const minimum = rules.minVersion || APP_VERSION;
  const versionDelta = compareVersion(APP_VERSION, minimum);
  if (versionDelta < 0 || (versionDelta === 0 && rules.minBuild &&
      compareVersion(APP_BUILD.replace('_','.'), String(rules.minBuild).replace('_','.')) < 0))
    throw Error('需要宿主 '+minimum+' '+(rules.minBuild || ''));
  const missing = (rules.requires || []).filter(name => !capabilities.includes(name));
  if (missing.length) throw Error('宿主缺少能力 '+missing.join(', '));
}

export function migrateModule(mod) {
  if (mod?.type !== 'aurora:ribbons') return mod;
  return {...mod,type:'tatsukini-neon-aurora:ribbons'};
}
