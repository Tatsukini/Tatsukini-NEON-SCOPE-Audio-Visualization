import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {uiMiscMixin} from '../js/app/ui-misc.js';
import {actionBuilderMixin} from '../js/app/action-builder.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(html, /id="confirmNote" class="window-foot-note hidden"><\/span>/);
const classes = () => {
  const set = new Set(['hidden']);
  return {
    add: key => set.add(key), remove: key => set.delete(key),
    contains: key => set.has(key),
    toggle: (key, on) => on ? set.add(key) : set.delete(key),
  };
};
const note = {classList: classes()};
const app = {
  ...uiMiscMixin({}), ...actionBuilderMixin({}), _actionBuilderSnapshot: {},
  dom: {confirmMessage: {}, confirmModal: {
    classList: classes(), querySelectorAll: () => [],
    querySelector: selector => selector === '#confirmNote' ? note : null,
  }},
};
globalThis.requestAnimationFrame = callback => callback();
const reset = app._resetActionBuilderFields();
assert.equal(note.textContent, '此操作会恢复动作构建器打开时的全部参数');
assert.equal(note.classList.contains('hidden'), false);
app._closeConfirm(false);
await reset;
const guard = app._showConfirm('4K 高负载导出', {title: '高负载导出', confirmText: '继续导出'});
assert.equal(note.textContent, '');
assert.equal(note.classList.contains('hidden'), true);
app._closeConfirm(false);
assert.equal(await guard, false);
console.log('PASS action reset → export confirmation clears and hides note');
