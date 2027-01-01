import {Soundscape, DialogueVoice, type Point3} from './soundscape.ts';
import type {StoryScene} from './story.ts';
import type {WardrobeState, WorldSpec} from './types.ts';
// The four close-miked foley transients live in a single mono sprite. Rates,
// envelopes and a short synthesized body give each action a distinct weight.
export const cues = {
  step: [0, 1, 0.24],
  sneak: [0, 0.79, 0.11],
  snow: [2, 1.45, 0.22],
  swim: [0, 0.68, 0.26],
  jump: [0, 1.4, 0.42],
  double: [0, 1.73, 0.39],
  land: [0, 0.71, 0.6],
  dodge: [1, 0.74, 0.45],
  light: [1, 1.18, 0.57],
  heavy: [1, 0.74, 0.75],
  skill: [1, 0.9, 0.72],
  hit: [2, 1.15, 0.61],
  smash: [2, 0.74, 0.95],
  boss: [2, 0.58, 1],
  guard: [3, 0.82, 0.66],
  parry: [3, 1.36, 0.82],
  coin: [3, 1.77, 0.32],
  break: [2, 0.89, 0.74],
  hurt: [0, 0.48, 0.7],
  roar: [2, 0.46, 0.63],
  reward: [3, 1.14, 0.41],
  splash: [0, 0.62, 0.5],
} as const;
export type Cue = keyof typeof cues;
type Voice = {source: AudioScheduledSourceNode; gain: GainNode; spatial?: AudioNode};
const accents: Partial<Record<Cue, [number, number, number, number]>> = {
  jump: [210, 435, 0.12, 0.06],
  double: [315, 680, 0.15, 0.055],
  land: [112, 47, 0.105, 0.085],
  hit: [176, 54, 0.09, 0.15],
  smash: [154, 41, 0.17, 0.22],
  boss: [123, 40, 0.21, 0.24],
  hurt: [245, 66, 0.23, 0.115],
  roar: [105, 37, 0.42, 0.16],
  coin: [1020, 1670, 0.145, 0.05],
  parry: [1170, 1530, 0.17, 0.06],
  skill: [340, 770, 0.2, 0.075],
  reward: [655, 1310, 0.28, 0.065],
};
export class GameAudio {
  private world?: Soundscape;
  private voice = new DialogueVoice();
  private running = false;
  update(
    theme: WorldSpec['theme'],
    phase: number,
    cave: boolean,
    night: boolean,
    scene: StoryScene | undefined,
    settings: WardrobeState,
    position: Point3,
    yaw: number,
  ) {
    if (!this.ctx || this.disposed || this.muted || !this.volume) return;
    this.running = true;
    this.world?.listen(position, yaw);
    this.world?.update(theme, phase, cave, night, !!scene, settings.music / 100, settings.ambience / 100);
    this.voice.say(scene, (this.volume * settings.speech) / 100);
  }
  lips(line:StoryScene['beats'][number],elapsed:number){
    return this.voice.lips(line,elapsed);
  }
  silenceScene() {
    if (this.running) this.quiet();
  }
  speak(scene: StoryScene | undefined, level: number) {
    if (!this.muted && this.ctx) this.voice.say(scene, (this.volume * level) / 100);
  }
  private ctx?: AudioContext;
  private master?: GainNode;
  private bank?: AudioBuffer;
  private disposed = false;
  private voices = new Set<Voice>();
  private last = new Map<Cue, number>();
  private volume = 0.75;
  private muted = false;
  private controller = new AbortController();

  // Some mobile browsers only unlock a context on the actual gesture.
  unlock() {
    if (this.disposed || this.muted || this.volume === 0) return;
    try {
      if (!this.ctx) {
        const Audio =
          window.AudioContext ||
          (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
        if (!Audio) return;
        const ctx = (this.ctx = new Audio());
        this.master = ctx.createGain();
        this.master.gain.value = this.volume;
        this.master.connect(ctx.destination);
        if (typeof ctx.createDelay === 'function') this.world = new Soundscape(ctx, this.master);
        const url = new URL(
          (import.meta.env?.BASE_URL ?? '/') + 'audio/clay-foley.wav',
          window.location.href,
        );
        void fetch(url, {signal: this.controller.signal})
          .then((response) => {
            if (!response.ok) throw Error('Missing foley');
            return response.arrayBuffer();
          })
          .then((bytes) => ctx.decodeAudioData(bytes))
          .then((buffer) => {
            if (!this.disposed) this.bank = buffer;
          })
          .catch(() => {
            /* Retain the original Web Audio transient path offline. */
          });
      }
      if (this.ctx.state === 'suspended' || String(this.ctx.state) === 'interrupted')
        void this.ctx.resume().catch(() => {});
    } catch {
      /* Audio may be disabled by the host. Keep input responsive. */
    }
  }
  setMix(muted: boolean, volume: number) {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master && this.ctx)
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.008);
    if (muted || this.volume === 0) this.quiet();
  }
  private track(source: AudioScheduledSourceNode, volume: number, point?: Point3) {
    if (this.voices.size >= 12) {
      const first = this.voices.values().next().value!;
      first.source.stop();
      this.release(first);
    }
    const gain = this.ctx!.createGain();
    source.connect(gain);
    const spatial = this.world?.route(gain, point);
    if (!this.world) gain.connect(this.master!);
    gain.gain.value = volume;
    const voice = {source, gain, spatial};
    this.voices.add(voice);
    source.onended = () => this.release(voice);
    return gain.gain;
  }
  private release(v: Voice) {
    if (!this.voices.delete(v)) return;
    v.source.onended = null;
    v.source.disconnect();
    v.gain.disconnect();
    v.spatial?.disconnect();
  }
  play(cue: Cue, pitch = 1, point?: Point3) {
    const c = this.ctx;
    if (!c || this.disposed || this.muted || !this.volume || c.state !== 'running') return;
    const t = c.currentTime;
    if (t - (this.last.get(cue) ?? -1) < 0.038) return;
    this.last.set(cue, t);
    const [slot, base, gain] = cues[cue],
      rate = base * pitch;
    if (this.bank) {
      const s = c.createBufferSource();
      s.buffer = this.bank;
      s.playbackRate.value = rate;
      this.track(s, gain * 0.72, point);
      s.start(t, slot * 0.4, 0.35);
    }
    const tone = accents[cue] ?? (!this.bank ? [235 * rate, 128 * rate, 0.065, 0.09 * gain] : undefined);
    if (tone) {
      const [start, end, length, level] = tone,
        o = c.createOscillator();
      o.type = cue === 'roar' ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(start * pitch, t);
      o.frequency.exponentialRampToValueAtTime(end * pitch, t + length);
      const g = this.track(o, 0, point);
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(level, t + 0.004);
      g.exponentialRampToValueAtTime(0.0001, t + length);
      o.start(t);
      o.stop(t + length + 0.01);
    }
  }
  quiet() {
    this.running = false;
    this.world?.stop();
    this.voice.stop();
    for (const v of this.voices) {
      v.source.stop();
      this.release(v);
    }
    this.last.clear();
  }
  dispose() {
    this.disposed = true;
    this.controller.abort();
    this.quiet();
    this.world?.dispose();
    this.master?.disconnect();
    this.bank = undefined;
    if (this.ctx) void this.ctx.close().catch(() => {});
  }
}
