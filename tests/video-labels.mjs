import assert from 'node:assert/strict';
import {videoOutputName, videoConversionNote} from '../js/exporter.js';
assert.equal(videoOutputName('test', true), 'test-hdr10');
assert.equal(videoOutputName('test-hdr10', true), 'test-hdr10');
assert.equal(videoOutputName('test', false), 'test');
for (const hdr of [true, false]) {
  const note = videoConversionNote('mkv', 'h265', hdr, true, true);
  assert.ok(note.includes('Hi-Res · FLAC 24bit/96kHz'));
  assert.equal(note.includes('HDR10 · HEVC 10 bit · PQ'), hdr);
  assert.ok(!note.includes('原始音轨'));
}
assert.ok(!videoConversionNote('mkv', 'h265', true, false, true).includes('FLAC'));
console.log('PASS export names and notes');
