import type {WorldSpec} from './types.ts';
import type {StoryScene} from './story.ts';
type Realm = WorldSpec['theme'];
export const habitats: Record<Realm, string> = {
  forest: 'grove',
  lava: 'fire',
  sky: 'wind',
  desert: 'wind',
  castle: 'grove',
  candy: 'grove',
  ocean: 'shore',
  crystal: 'cave',
  haunted: 'dusk',
  prehistoric: 'grove',
  ice: 'wind',
  space: 'wind',
};
export function scoreFor(theme: Realm, phase: number) {
  return phase > 0 ? 'boss' + Math.min(3, phase) : theme;
}
export function habitatFor(theme: Realm, cave: boolean, night: boolean) {
  const name = habitats[theme];
  return cave ? 'cave' : night && name === 'grove' ? 'dusk' : name;
}
export type Point3 = {x: number; y: number; z: number};
export function listenerSpace(source: Point3, ear: Point3, yaw: number) {
  const x = source.x - ear.x,
    z = source.z - ear.z;
  return [
    x * Math.cos(yaw) - z * Math.sin(yaw),
    source.y - ear.y,
    x * Math.sin(yaw) + z * Math.cos(yaw),
  ] as const;
}
type Layer = 'music' | 'air';
type Loop = {source: AudioBufferSourceNode; volume: GainNode};
type Channel = {key: string; gain: GainNode; current?: Loop; request?: AbortController; retry: number};
export class Soundscape {
  private cache = new Map<string, AudioBuffer>();
  private channels: Record<Layer, Channel>;
  private live = new Set<Loop>();
  private delay: DelayNode;
  private feedback: GainNode;
  private wet: GainNode;
  private send: GainNode;
  private inside = false;
  private dead = false;
  private ear = {x: 0, y: 0, z: 0};
  private yaw = 0;
  constructor(
    private ctx: AudioContext,
    private output: GainNode,
  ) {
    const channel = (): Channel => {
      const gain = ctx.createGain();
      gain.connect(output);
      return {gain, key: '', retry: 0};
    };
    this.channels = {music: channel(), air: channel()};
    this.delay = ctx.createDelay(0.6);
    this.delay.delayTime.value = 0.205;
    this.feedback = ctx.createGain();
    this.feedback.gain.value = 0.31;
    this.send = ctx.createGain();
    this.send.gain.value = 0;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.34;
    this.send.connect(this.delay);
    this.delay.connect(this.feedback);
    this.feedback.connect(this.delay);
    this.delay.connect(this.wet);
    this.wet.connect(output);
  }
  listen(p: Point3, yaw: number) {
    Object.assign(this.ear, {x: p.x, y: p.y + 1, z: p.z});
    this.yaw = yaw;
  }
  route(gain: GainNode, point?: Point3) {
    let node: AudioNode = gain;
    if (point && this.ctx.createPanner) {
      const pan = this.ctx.createPanner();
      pan.panningModel = 'HRTF';
      pan.distanceModel = 'inverse';
      pan.refDistance = 2.5;
      pan.rolloffFactor = 0.68;
      const [x, y, z] = listenerSpace(point, this.ear, this.yaw);
      pan.positionX.value = x;
      pan.positionY.value = y;
      pan.positionZ.value = z;
      gain.connect(pan);
      node = pan;
    }
    node.connect(this.output);
    node.connect(this.send);
    return node === gain ? undefined : node;
  }
  private release(v: Loop) {
    if (!this.live.delete(v)) return;
    v.source.onended = null;
    v.source.disconnect();
    v.volume.disconnect();
  }
  private switch(layer: Layer, key: string) {
    const bus = this.channels[layer],
      ctx = this.ctx;
    if (this.dead || bus.key === key || ctx.currentTime < bus.retry) return;
    bus.request?.abort();
    bus.key = key;
    const controller = (bus.request = new AbortController());
    const play = (buffer: AudioBuffer) => {
      if (controller.signal.aborted || this.dead) return;
      this.cache.delete(key);
      this.cache.set(key, buffer);
      if (this.cache.size > 4) this.cache.delete(this.cache.keys().next().value!);
      const source = ctx.createBufferSource(),
        volume = ctx.createGain(),
        t = ctx.currentTime;
      const duration = key.startsWith('boss') ? 0.42 : 1.15;
      source.buffer = buffer;
      source.loop = true;
      source.connect(volume);
      volume.connect(bus.gain);
      volume.gain.setValueAtTime(0, t);
      volume.gain.linearRampToValueAtTime(1, t + duration);
      const old = bus.current,
        loop = {source, volume};
      this.live.add(loop);
      source.onended = () => this.release(loop);
      source.start(t);
      bus.current = loop;
      if (old) {
        const g = old.volume.gain,
          level = g.value;
        g.cancelScheduledValues(t);
        g.setValueAtTime(level, t);
        g.linearRampToValueAtTime(0, t + duration);
        old.source.stop(t + duration + 0.02);
      }
    };
    const cached = this.cache.get(key);
    if (cached) {
      play(cached);
      return;
    }
    const url = new URL(
      (import.meta.env?.BASE_URL ?? '/') + 'audio/score/' + key + '.mp3',
      window.location.href,
    );
    void fetch(url, {signal: controller.signal})
      .then((r) => {
        if (!r.ok) throw Error('Unavailable score');
        return r.arrayBuffer();
      })
      .then((bytes) => (controller.signal.aborted ? undefined : ctx.decodeAudioData(bytes)))
      .then((buffer) => {
        if (buffer) play(buffer);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          bus.key = '';
          bus.retry = ctx.currentTime + 12;
        }
      });
  }
  update(
    theme: Realm,
    phase: number,
    cave: boolean,
    night: boolean,
    dialogue: boolean,
    music: number,
    ambient: number,
  ) {
    if (this.dead) return;
    if (cave !== this.inside) {
      this.inside = cave;
      this.send.gain.setTargetAtTime(cave ? 1 : 0, this.ctx.currentTime, 0.045);
    }
    const set = (layer: Layer, key: string, value: number) => {
      const bus = this.channels[layer];
      if (value > 0) this.switch(layer, key);
      if (Math.abs(bus.gain.gain.value - value) > 0.001)
        bus.gain.gain.setTargetAtTime(value, this.ctx.currentTime, 0.085);
    };
    set('music', scoreFor(theme, phase), music * (dialogue ? 0.14 : cave ? 0.27 : phase ? 0.52 : 0.39));
    set('air', habitatFor(theme, cave, night), ambient * (dialogue || phase ? 0.09 : 0.23));
  }
  stop() {
    for (const b of Object.values(this.channels)) {
      b.request?.abort();
      b.current = undefined;
      b.key = '';
      b.retry = 0;
    }
    for (const v of this.live) {
      v.source.stop();
      this.release(v);
    }
    this.send.gain.cancelScheduledValues(this.ctx.currentTime);
    this.send.gain.value = 0;
    this.inside = false;
  }
  dispose() {
    this.dead = true;
    this.stop();
    this.cache.clear();
    for (const n of [
      this.delay,
      this.send,
      this.wet,
      this.feedback,
      this.channels.air.gain,
      this.channels.music.gain,
    ])
      n.disconnect();
  }
}

// Speak the live subtitle (including generated quest clues) on the device.
import {articulate,rest} from './acting.ts';
export class DialogueVoice {
  private anchor?:number;
  private offset=0;
  lips(line:StoryScene['beats'][number],elapsed:number){
    if(this.beat===line&&!this.current&&this.anchor!==undefined)return rest;
    if(this.current&&this.beat===line&&this.anchor!==undefined){
      return articulate(line.line,(performance.now()-this.anchor)/1000,this.current.rate,this.offset);
    }
    return articulate(line.line,elapsed);
  }
  private current?: SpeechSynthesisUtterance;
  private beat?: StoryScene['beats'][number];
  stop() {
    this.beat = undefined;
    this.anchor=undefined;this.offset=0;
    if (!this.current) return;
    this.current = undefined;
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
  say(scene: StoryScene | undefined, level: number) {
    const line = scene?.beats[scene.index];
    if (!line || level <= 0) {
      this.stop();
      return;
    }
    if (this.beat === line) return;
    this.stop();
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices().filter((v) => v.localService && /^en([-_]|$)/i.test(v.lang));
      if (!voices.length && synth.getVoices().length) {
        this.beat = line;
        return;
      }
      const n = Array.from(line.speaker).reduce((h, c) => (31 * h + c.charCodeAt(0)) >>> 0, 0);
      const pip = line.focus === 'hero',
        narrator = line.speaker === 'Narrator';
      const take = new window.SpeechSynthesisUtterance(line.line);
      const voice = voices[(pip ? 0 : narrator ? 1 : 2 + n) % voices.length];
      if (voice) take.voice = voice;
      take.lang = voice?.lang ?? 'en-US';
      take.volume = level;
      take.pitch = pip ? 1.23 : narrator ? 0.89 : 0.91 + (n % 31) / 100;
      take.rate = pip ? 1.04 : narrator ? 0.89 : 0.88 + (n % 14) / 100;
      this.current = take;
      this.beat = line;
      take.onstart=()=>{if(this.current===take){this.offset=0;this.anchor=performance.now();}};
      take.onboundary=(event)=>{
        if(this.current!==take||event.name==='sentence')return;
        this.offset=event.charIndex;this.anchor=performance.now();
      };
      take.onerror=()=>{if(this.current===take){this.current=undefined;this.anchor=undefined;}};
      take.onend = () => {
        if(this.current===take){this.current=undefined;this.anchor=performance.now();}
      };
      synth.speak(take);
    } catch {
      this.stop();
      this.beat = line;
    }
  }
}
