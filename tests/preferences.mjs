import assert from 'node:assert/strict';
import {loadPreferences, savePreference} from '../preferences.js';

const scores = [['greenle:daily:v1','daily save'], ['greenle:course-play:v1:pines','round save']];
const entries = new Map(scores);
const storage = {
  getItem: key => entries.get(key) ?? null,
  setItem: (key,value) => entries.set(key,value)
};
const defaults = {scheme:'keyboard', muted:false, contours:false, grainOverlay:false, motion:true};
const custom = {scheme:'mouse', muted:true, contours:true, grainOverlay:true, motion:false};
assert.deepEqual(loadPreferences(false, storage), defaults);
assert.equal(loadPreferences(true, storage).motion, false);
assert.equal(entries.size, scores.length);

for (const [name,value] of Object.entries(custom)) {
  assert.ok(savePreference(name,value,storage));
  assert.equal(loadPreferences(false,storage)[name],value);
}
assert.deepEqual(loadPreferences(false,storage), custom);
for (const [name,value] of Object.entries(defaults)) {
  assert.ok(savePreference(name,value,storage));
}
assert.deepEqual(loadPreferences(true,storage), defaults, 'Explicit animation choice overrides the device default');
for (const [key,value] of scores) assert.equal(entries.get(key),value);

assert.equal(savePreference('scheme','other',storage),false);
assert.equal(savePreference('muted','false',storage),false);
assert.equal(savePreference('strokes',1,storage),false);
entries.set('greenle:preferences:v1:scheme','other');
entries.set('greenle:preferences:v1:motion','broken');
savePreference('grainOverlay',true,storage);
assert.deepEqual(loadPreferences(true,storage),{...defaults,grainOverlay:true,motion:false});

const denied = () => { throw Error('Storage unavailable'); };
assert.deepEqual(loadPreferences(false,{getItem:denied}),defaults);
assert.equal(savePreference('muted',true,{setItem:denied}),false);
console.log('PASS: all five preferences, device defaults, explicit changes, independent saves and storage recovery.');
