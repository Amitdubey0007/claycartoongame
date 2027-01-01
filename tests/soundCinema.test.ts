import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import {
  Soundscape,
  DialogueVoice,
  habitats,
  scoreFor,
  habitatFor,
  listenerSpace,
} from '../src/game/soundscape.ts';
import {entrances, opening, slowWindow, finishScale} from '../src/game/direction.ts';
import {guideScene} from '../src/game/story.ts';

const realms = Object.keys(entrances) as (keyof typeof entrances)[];
assert.equal(realms.length, 12);
const shots = new Set<string>();
const assets = new Set(['boss1', 'boss2', 'boss3', 'dusk']);
for (const k of realms) {
  assets.add(scoreFor(k, 0));
  assets.add(habitats[k]);
  const a = opening(k, 0, 0);
  shots.add(JSON.stringify(a));
  assert.equal(a.weight, 1);
  assert.equal(opening(k, 1, 0).weight, 0);
  assert.equal(opening(k, 0, 0, true).weight, 0);
  assert.equal(habitatFor(k, true, true), 'cave');
  for (let i = 0; i <= 100; i++) {
    const p = opening(k, i / 100, 1.2);
    assert.ok(Object.values(p).every(Number.isFinite));
    assert.ok(p.y >= 0.6 && p.weight >= 0 && p.weight <= 1);
  }
}
assert.equal(shots.size, 12);
assert.equal(assets.size, 21);
const unique = new Set<string>();
for (const id of assets) {
  const buf = readFileSync('public/audio/score/' + id + '.mp3');
  assert.equal(buf.subarray(0, 3).toString(), 'ID3');
  assert.ok(buf.length > 95000);
  unique.add(buf.subarray(16000, 16100).toString('hex'));
}
assert.equal(unique.size, 21);
assert.equal(habitatFor('forest', false, true), 'dusk');
assert.equal(finishScale(0), 1);
assert.ok(finishScale(slowWindow * 0.25) < 0.3);
const origin = {x: 0, y: 0, z: 0},
  right = {x: 3, y: 1, z: 0};
assert.equal(listenerSpace(right, origin, 0)[0], 3);
assert.equal(listenerSpace(right, origin, Math.PI)[0], -3);
const lines: {text: string; pitch: number; volume: number}[] = [];
let cancels = 0;
const voice = {localService: true, lang: 'en-US'};
Object.assign(globalThis, {
  window: {
    location: {href: 'https://example.invalid/'},
    speechSynthesis: {
      getVoices: () => [voice],
      cancel() {
        cancels++;
      },
      speak(u: (typeof lines)[number]) {
        lines.push(u);
      },
    },
    SpeechSynthesisUtterance: class {
      constructor(public text: string) {}
    },
  },
});
const speech = new DialogueVoice();
for (const theme of realms) {
  const scene = guideScene(theme, 'Keeper', 'Collect the three pieces.', 'offer');
  for (let i = 0; i < scene.beats.length; i++) {
    scene.index = i;
    speech.say(scene, 0.66);
    speech.say(scene, 0.66);
    assert.equal(lines.at(-1)?.text, scene.beats[i].line);
    assert.equal(lines.at(-1)?.volume, 0.66);
  }
  speech.say(undefined, 0);
}
assert.equal(lines.length, 48);
assert.equal(cancels, 48);
assert.notEqual(lines[0].pitch, lines[1].pitch);
const dialogue=guideScene('forest','Keeper','Open the gate.','offer');
speech.say(dialogue,1);
const utterance=lines.at(-1) as unknown as SpeechSynthesisUtterance;
utterance.onstart?.call(utterance,{} as SpeechSynthesisEvent);
const beat=dialogue.beats[0];
utterance.onboundary?.call(utterance,{name:'word',charIndex:beat.line.indexOf('o')} as SpeechSynthesisEvent);
assert.ok(speech.lips(beat,10).open>0,'anchor to voice boundary');
utterance.onend?.call(utterance,{} as SpeechSynthesisEvent);
assert.equal(speech.lips(beat,.2).open,0);
speech.stop();
assert.equal(speech.lips(beat,90).open,0);
const param = () => ({
  value: 0,
  setValueAtTime(v: number) {
    this.value = v;
  },
  setTargetAtTime(v: number) {
    this.value = v;
  },
  linearRampToValueAtTime(v: number) {
    this.value = v;
  },
  cancelScheduledValues() {},
});
const node = () => ({gain: param(), connect() {}, disconnect() {}});
const played: string[] = [];
let stopped = 0;
const ctx = {
  currentTime: 10,
  createGain: node,
  createDelay: () => ({...node(), delayTime: param()}),
  createPanner: () => ({...node(), positionX: param(), positionY: param(), positionZ: param()}),
  createBufferSource: () => ({
    ...node(),
    loop: false,
    buffer: '',
    start() {
      assert.ok(this.loop);
      played.push(this.buffer);
    },
    stop() {
      stopped++;
    },
  }),
  decodeAudioData: async (url: string) => url,
};
let calls = 0;
Object.assign(globalThis, {
  fetch: async (url: URL) => {
    calls++;
    return {ok: true, arrayBuffer: async () => url.pathname.split('/').at(-1)};
  },
});
const bed = new Soundscape(ctx as unknown as AudioContext, node() as unknown as GainNode);
const update = (n: number, cave = false) => bed.update('forest', n, cave, false, false, 0.5, 0.8);
update(0);
update(0);
await setImmediate();
assert.equal(calls, 2);
assert.deepEqual(played, ['forest.mp3', 'grove.mp3']);
update(1);
await setImmediate();
update(2);
await setImmediate();
update(3);
await setImmediate();
assert.deepEqual(played.slice(-3), ['boss1.mp3', 'boss2.mp3', 'boss3.mp3']);
assert.equal(stopped, 3);
update(0, true);
await setImmediate();
assert.equal(played.at(-1), 'cave.mp3');
assert.equal(bed['send'].gain.value, 1);
update(0, false);
await setImmediate();
assert.equal(bed['send'].gain.value, 0);
assert.ok(bed['cache'].size <= 4);
bed.listen(origin, 0);
const pan = bed.route(node() as unknown as GainNode, right) as PannerNode;
assert.equal(pan.positionX.value, 3);
assert.equal(pan.panningModel, 'HRTF');
const before = played.length;
bed.update('ocean', 0, false, false, false, 1, 1);
bed.dispose();
await setImmediate();
assert.equal(played.length, before, 'late decode never restarts playback');
assert.equal(bed['live'].size, 0);
console.log(
  '12 camera paths, 21 audio files, cave echo, panning, phase fades, voice timing, skip, disposal and slow motion passed.',
);
