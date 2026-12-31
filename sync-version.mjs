// NEON//SCOPE — keep release-facing version strings in sync.
// Usage:
//   node sync-version.mjs           # update package.json, csproj, README (badge / build row / build date), EXE notes
//   node sync-version.mjs --check   # verify only; exit 1 with a list of mismatches (release gate)
// Optional: NEON_BUILD_YEAR=2026 to pin the year used for the build date.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APP_VERSION, APP_BUILD, APP_CHANNEL, APP_CHANNEL_KIND, APP_VERSION_TAG } from './js/core.js';

// Always resolve project files relative to this script, not the caller's cwd
// (build-native.ps1 may be invoked from another directory).
process.chdir(fileURLToPath(new URL('.', import.meta.url)));

const checkOnly = process.argv.includes('--check');
const [day, serial = '0'] = APP_BUILD.split('_');
if (!/^\d{4}(?:_\d{1,3})?$/.test(APP_BUILD)) throw Error('Expected APP_BUILD like MMDD or MMDD_NN, got ' + APP_BUILD);
const month = Number(day.slice(0, 2));
const date = Number(day.slice(2));
if (month < 1 || month > 12 || date < 1 || date > 31) throw Error('Invalid MMDD in APP_BUILD: ' + day);
const ordinal = (Date.UTC(2000, month - 1, date) - Date.UTC(1999, 11, 31)) / 86400000;
if (Number(serial) > 99) throw Error('Daily build serial exceeds 99');
const fileVersion = APP_VERSION + '.' + (ordinal * 100 + Number(serial));
const year = String(process.env.NEON_BUILD_YEAR || new Date().getFullYear());
const buildDate = `${year}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
const packageVersion = `${APP_VERSION}-${APP_CHANNEL.toLowerCase().replaceAll('_', '-')}.${Number(day)}.${Number(serial)}`;
const badgeTag = APP_VERSION_TAG.replaceAll('_', '__');

const activeBadge = APP_CHANNEL_KIND === 'stable'
  ? /(badge\/stable-)V[\w.]+(-[0-9a-f]{6}\)\]\([^\n)]+?)(?:\/releases\/tag\/V[\w.]+)?\)/i
  : /(badge\/canary-)V[\w.]+(-[0-9a-f]{6}\)\]\([^\n]+?\/releases\/tag\/)V[\w.]+/i;
const README = 'README.md';
const EXE = 'EXE使用说明.txt';
const CHANGELOG = 'CHANGELOG.md';
const CSPROJ = 'native/NeonScope.csproj';
const PKG = 'package.json';

const transforms = {
  [PKG]: (text) => text.replace(/"version": "[^"]+"/, `"version": "${packageVersion}"`),
  [CSPROJ]: (text) => text.replace(/<(Version|FileVersion)>[^<]+/g, `<$1>${fileVersion}`),
  [README]: (text) => text
    .replace(activeBadge, APP_CHANNEL_KIND === 'stable' ? `$1${badgeTag}$2/releases/tag/${APP_VERSION_TAG})` : `$1${badgeTag}$2${APP_VERSION_TAG}`)
    .replace(/(\| 构建号 \| `)V[^`]+(` \|)/, `$1${APP_VERSION_TAG}$2`)
    .replace(/(\| 构建日期 \| )\d{4}-\d{2}-\d{2}( \|)/, `$1${buildDate}$2`),
  [EXE]: (text) => text
    .replace(/(^## )V[^\r\n]+/m, `$1${APP_VERSION_TAG}`)
    .replace(/(NEON\/\/SCOPE\s+)V[^\s]+(\s+\(Windows x64\))/, `$1${APP_VERSION_TAG}$2`),
};

// Files we do not auto-edit in sync mode, but must pass in --check mode.
const checks = [
  {
    file: CHANGELOG,
    label: 'CHANGELOG top entry',
    ok: (text) => new RegExp(`^## ${APP_VERSION_TAG}(?:\\s|$)`, 'm').test(text),
    expect: `top heading “## ${APP_VERSION_TAG}”`,
  },
  {
    file: README,
    label: 'README stable badge',
    ok: (text) => APP_CHANNEL_KIND === 'stable' ? text.includes('badge/stable-' + badgeTag + '-') : /badge\/stable-V[\w.]+__Stable__\d{4}(?:__\d{2})?/.test(text),
    expect: 'stable badge V<version>__Stable__MMDD[__NN] (independent of Canary sync)',
  },
  {
    file: README,
    label: 'README release date row',
    ok: (text) => /\| 发行日期 \| \d{4}-\d{2}-\d{2} \|/.test(text),
    expect: 'release date row present (manual, build date is auto-synced)',
  },
];

const problems = [];
for (const file of Object.keys(transforms)) {
  const old = fs.readFileSync(file, 'utf8');
  const next = transforms[file](old);
  if (checkOnly) {
    if (next !== old) problems.push(`${file}: version strings out of sync (run “node sync-version.mjs”)`);
  } else if (next !== old) {
    fs.writeFileSync(file, next);
    console.log('updated ' + file);
  }
}
for (const c of checks) {
  const text = fs.readFileSync(c.file, 'utf8');
  if (!c.ok(text)) problems.push(`${c.file}: ${c.label} — expected ${c.expect}`);
}

if (checkOnly) {
  if (problems.length) {
    console.error(`VERSION CHECK FAILED (${APP_VERSION_TAG}, build date ${buildDate}):`);
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
  }
  console.log(`VERSION CHECK PASSED: ${APP_VERSION_TAG} · build ${buildDate} · file version ${fileVersion} · package ${packageVersion}`);
} else {
  console.log(`synced ${APP_VERSION_TAG} · build ${buildDate} · file version ${fileVersion} · package ${packageVersion}`);
  if (problems.length) {
    console.log('note: manual checks still pending:');
    for (const p of problems) console.log('  - ' + p);
  }
}
