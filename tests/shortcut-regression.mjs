import assert from 'node:assert/strict';
import {shortcutsMixin} from '../js/app/shortcuts.js';
import {timelineMixin} from '../js/app/timeline.js';

const handlers = {};
globalThis.window = globalThis.document = {
  addEventListener: (key, fn) => { handlers[key] = fn; },
};
const app = {
  ...timelineMixin({uid: () => 'copy', clamp: n => n}),
  ...shortcutsMixin({SHORTCUT_ACTIONS: [{id:'seek_forward'}], eventToBinding: e => e.code}),
  dom: {}, state:{settings:{editing:true},animationCues:[{id:'first',time:1}]},
  _tlSelectedId:'first', _lastSelectionKind:'cue',
  keybinds:{seek_forward:'KeyJ'}, _selected:()=>({id:'module'}),
  _seekBy(){ this.seeks++; }, seeks:0, copies:0,
  _duplicateSelected(){ this.copies++; },
  _pushAnimationHistory(){}, _renderAnimationCues(){}, _persist(){},
};
app._setupKeyboard();
const press = {code:'KeyJ',key:'j',preventDefault(){ this.blocked=true; },stopPropagation(){}};
try {
  handlers.keydown({...press,isComposing:true});
  assert.equal(app.seeks,0);
  handlers.keydown(press);
  const repeat = {...press,repeat:true,blocked:false};
  handlers.keydown(repeat);
  assert.ok(repeat.blocked);
  assert.equal(app.seeks,1);
  handlers.keyup({code:'ArrowRight'});
  assert.ok(app._seekHold);
  handlers.keyup(press);
  assert.equal(app._seekHold,null);
} finally { app._stopSeekHold(); }
app._runShortcut('duplicate_module');
assert.equal(app.copies,0);
assert.equal(app._selectedTimelineCue().time,1.5);
app._lastSelectionKind='module';
app._runShortcut('duplicate_module');
assert.equal(app.copies,1);
assert.equal(app.state.animationCues.length,2);
console.log('PASS IME, repeat, remapped key release, timeline and module duplication');
