import fs from 'node:fs';
import {APP_VERSION,APP_BUILD,APP_CHANNEL,APP_VERSION_TAG} from './js/core.js';
const [day, serial] = APP_BUILD.split('_');
if (!/^\d{4}_\d{1,3}$/.test(APP_BUILD)) throw Error('Expected MMDD_NN');
const ordinal = (Date.UTC(2000, Number(day.slice(0,2))-1, Number(day.slice(2))) - Date.UTC(1999,11,31))/86400000;
if (Number(serial)>99) throw Error('Daily build serial exceeds 99');
const fileVersion = APP_VERSION+'.'+(ordinal*100+Number(serial));
function update(path, transform) {
  const file = new URL(path,import.meta.url);
  const old = fs.readFileSync(file,'utf8');
  const next = transform(old);
  if (old !== next) fs.writeFileSync(file,next);
}
update('package.json', text => text.replace(/"version": "[^"]+"/, '"version": "'+APP_VERSION+'-'+APP_CHANNEL.toLowerCase().replaceAll('_','-')+'.'+Number(day)+'.'+Number(serial)+'"'));
update('native/NeonScope.csproj', text => text.replace(/<(Version|FileVersion)>[^<]+/g, '<$1>'+fileVersion));
update('README.md', text => text.replace(/(badge\/(?:canary|stable)-)V[\w.]+(-[0-9a-f]{6}\)\]\([^\n]+?\/releases\/tag\/)V[\w.]+/i,
  '$1'+APP_VERSION_TAG.replaceAll('_','__')+'$2'+APP_VERSION_TAG));
console.log(APP_VERSION_TAG);
