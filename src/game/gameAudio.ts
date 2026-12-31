// The four close-miked foley transients live in a single mono sprite. Rates,
// envelopes and a short synthesized body give each action a distinct weight.
export const cues={
  step:[0,1,.24],sneak:[0,.79,.11],snow:[2,1.45,.22],swim:[0,.68,.26],
  jump:[0,1.4,.42],double:[0,1.73,.39],land:[0,.71,.60],dodge:[1,.74,.45],
  light:[1,1.18,.57],heavy:[1,.74,.75],skill:[1,.9,.72],
  hit:[2,1.15,.61],smash:[2,.74,.95],boss:[2,.58,1],
  guard:[3,.82,.66],parry:[3,1.36,.82],coin:[3,1.77,.32],break:[2,.89,.74],
  hurt:[0,.48,.7],roar:[2,.46,.63],reward:[3,1.14,.41],splash:[0,.62,.5],
} as const;
export type Cue=keyof typeof cues;
type Voice={source:AudioScheduledSourceNode;gain:GainNode};
const accents:Partial<Record<Cue,[number,number,number,number]>>={
  jump:[210,435,.12,.06],double:[315,680,.15,.055],land:[112,47,.105,.085],
  hit:[176,54,.09,.15],smash:[154,41,.17,.22],boss:[123,40,.21,.24],
  hurt:[245,66,.23,.115],roar:[105,37,.42,.16],coin:[1020,1670,.145,.05],
  parry:[1170,1530,.17,.06],skill:[340,770,.2,.075],reward:[655,1310,.28,.065]
};
export class GameAudio {
  private ctx?:AudioContext;
  private master?:GainNode;
  private bank?:AudioBuffer;
  private disposed=false;
  private voices=new Set<Voice>();
  private last=new Map<Cue,number>();
  private volume=.75;
  private muted=false;
  private controller=new AbortController();

  // Some mobile browsers only unlock a context on the actual gesture.
  unlock(){
    if(this.disposed||this.muted||this.volume===0)return;
    try{
      if(!this.ctx){
        const Audio=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
        if(!Audio)return;
        const ctx=this.ctx=new Audio();
        this.master=ctx.createGain();
        this.master.gain.value=this.volume;
        this.master.connect(ctx.destination);
        const url=new URL((import.meta.env?.BASE_URL??'/')+'audio/clay-foley.wav',window.location.href);
        void fetch(url,{signal:this.controller.signal}).then(response=>{
          if(!response.ok)throw Error('Missing foley');
          return response.arrayBuffer();
        }).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{
          if(!this.disposed)this.bank=buffer;
        }).catch(()=>{/* Retain the original Web Audio transient path offline. */});
      }
      if(this.ctx.state==='suspended'||String(this.ctx.state)==='interrupted')void this.ctx.resume().catch(()=>{});
    }catch{/* Audio may be disabled by the host. Keep input responsive. */}
  }
  setMix(muted:boolean,volume:number){
    this.muted=muted;this.volume=Math.max(0,Math.min(1,volume));
    if(this.master&&this.ctx)this.master.gain.setTargetAtTime(muted?0:this.volume,this.ctx.currentTime,.008);
    if(muted||this.volume===0)this.quiet();
  }
  private track(source:AudioScheduledSourceNode,volume:number){
    if(this.voices.size>=12){
      const first=this.voices.values().next().value!;
      first.source.stop();this.release(first);
    }
    const gain=this.ctx!.createGain();
    source.connect(gain);gain.connect(this.master!);gain.gain.value=volume;
    const voice={source,gain};this.voices.add(voice);
    source.onended=()=>this.release(voice);
    return gain.gain;
  }
  private release(v:Voice){
    if(!this.voices.delete(v))return;
    v.source.onended=null;v.source.disconnect();v.gain.disconnect();
  }
  play(cue:Cue,pitch=1){
    const c=this.ctx;
    if(!c||this.disposed||this.muted||!this.volume||c.state!=='running')return;
    const t=c.currentTime;
    if(t-(this.last.get(cue)??-1)<.038)return;
    this.last.set(cue,t);
    const [slot,base,gain]=cues[cue],rate=base*pitch;
    if(this.bank){
      const s=c.createBufferSource();s.buffer=this.bank;s.playbackRate.value=rate;
      this.track(s,gain*.72);s.start(t,slot*.4,.35);
    }
    const tone=accents[cue]??(!this.bank?[235*rate,128*rate,.065,.09*gain]:undefined);
    if(tone){
      const [start,end,length,level]=tone,o=c.createOscillator();
      o.type=cue==='roar'?'triangle':'sine';
      o.frequency.setValueAtTime(start*pitch,t);o.frequency.exponentialRampToValueAtTime(end*pitch,t+length);
      const g=this.track(o,0);
      g.setValueAtTime(0,t);g.linearRampToValueAtTime(level,t+.004);g.exponentialRampToValueAtTime(.0001,t+length);
      o.start(t);o.stop(t+length+.01);
    }
  }
  quiet(){
    for(const v of this.voices){v.source.stop();this.release(v);}
    this.last.clear();
  }
  dispose(){
    this.disposed=true;this.controller.abort();this.quiet();
    this.master?.disconnect();this.bank=undefined;
    if(this.ctx)void this.ctx.close().catch(()=>{});
  }
}
