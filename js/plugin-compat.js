import { APP_BUILD, APP_CHANNEL_KIND, APP_VERSION, HOST_PLUGIN_API } from './core.js';
import { compareVersion } from './market.js';

export const capabilities = ['audio.analyze','timeline.addEffects','shader.register','scene.apply','stage.output'];
const aliases = new Map(['aurora','scene-market','stage-key'].map(id => [id,'tatsukini-neon-'+id]));
export const canonicalId = id => aliases.get(id) || id;

// Keep channel identity independent of the user's selected update feed.
const componentChannels = new Map([
  ['tatsukini-n-s-addon-manager-c', 'canary'],
  ['tatsukini-n-s-addon-manager-r', 'stable'],
  ['tatsukini-neon-addon-api', 'canary'],
  ['tatsukini-neon-addon-api-r', 'stable'],
]);

export function managerFor(channel) {
  const suffix = channel === 'stable' ? 'R' : 'C';
  return {
    id: 'tatsukini-n-s-addon-manager-' + suffix.toLowerCase(),
    repo: 'Tatsukini/Tatsukini_N-S_Addon_Manager-' + suffix,
  };
}

export function checkManagerSource(manifest, source, channel = APP_CHANNEL_KIND) {
  const expected = managerFor(channel);
  const official = String(source).toLowerCase() === 'github:' + expected.repo.toLowerCase();
  const reserved = /^tatsukini-n-s-addon-manager-[cr]$/i.test(manifest.id)
    || /^tatsukini[_-]?n[_/-]*s[_-]?addon[_-]?manager(-[rc])?$/i.test(String(manifest.name || '').trim());
  if (!official && !reserved) return false;
  if (!official || manifest.id !== expected.id || manifest.entry !== 'index.js')
    throw Error('请通过本频道官方仓库安装插件管理器：' + expected.repo);
  return true;
}

export function checkCompatibility(manifest, channel = APP_CHANNEL_KIND) {
  const rules = manifest.compatibility || {};
  const id = canonicalId(manifest.id);
  const expected = componentChannels.get(String(id).toLowerCase());
  if (expected && expected !== channel) throw Error('该组件仅支持 ' + expected + ' 频道');
  if (rules.channels && (!Array.isArray(rules.channels) || !rules.channels.includes(channel)))
    throw Error('插件不支持当前频道 '+channel);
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
