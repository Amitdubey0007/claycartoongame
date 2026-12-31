import type {GraphicsQuality} from './types';
const tiers:GraphicsQuality[]=['low','medium','high'];
// The selected tier remains the ceiling. Evaluate only continuous gameplay,
// with longer recovery windows so a brief loading hitch cannot cause oscillation.
export class FrameBudget {
  private seconds=0;
  private frames=0;
  private slow=0;
  private fast=0;
  private cost=0;
  private cooldown=0;
  private pref:GraphicsQuality='medium';
  private adaptive=true;
  constructor(readonly mobile:boolean){}
  configure(pref:GraphicsQuality,adaptive:boolean){
    if(pref!==this.pref||adaptive!==this.adaptive){
      this.pref=pref;this.adaptive=adaptive;this.cost=0;this.restart();
    }
  }
  restart(){
    this.seconds=this.frames=this.slow=this.fast=0;
    this.cooldown=1;
  }
  sample(seconds:number){
    if(!this.adaptive||!Number.isFinite(seconds)||seconds<=0||seconds>.25)return false;
    if(this.cooldown>0){this.cooldown-=seconds;return false;}
    this.frames++;this.seconds+=seconds;
    if(this.seconds<1)return false;
    const fps=this.frames/this.seconds;this.seconds=this.frames=0;
    this.slow=fps<32?this.slow+1:0;
    this.fast=fps>51?this.fast+1:0;
    const max=tiers.indexOf(this.pref)+1;
    if(this.slow>=2&&this.cost<max)this.cost++;
    else if(this.fast>=6&&this.cost>0)this.cost--;
    else return false;
    this.restart();this.cooldown=3;
    return true;
  }
  get tier(){return tiers[Math.max(0,tiers.indexOf(this.pref)-Math.max(0,this.cost-1))];}
  get reduced(){return this.cost>0;}
  resolution(width:number,height:number,dpr:number){
    const q=this.tier;
    const cap=q==='low'?.85:q==='medium'?1.05:1.5;
    const budget=this.mobile?(q==='high'?1150000:q==='medium'?850000:540000):(q==='high'?2200000:q==='medium'?1650000:1120000);
    const base=Math.min(Math.max(.5,dpr||1),cap,Math.sqrt(budget/Math.max(1,width*height)));
    return base*(this.cost>0?.82:1);
  }
}
