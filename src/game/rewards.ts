import type {ExplorerProfile} from './types';
import {refreshDay,saveProfile} from './progress.ts';

type Reward='coin'|'emerald'|'guard'|'boss'|'vault'|'trial'|'treasure'|'bossRush';
// Keep level objectives replayable while paying a given source once per UTC day.
// Story and Free Play intentionally share the same source identifiers.
export function payReward(p:ExplorerProfile,kind:Reward,stage:number,source:string|number,elite=false){
  refreshDay(p);
  const id=kind+':'+stage+':'+source;
  const claims=p.rewardClaims??=[];
  if(claims.includes(id))return false;
  claims.push(id);
  if(kind==='coin'||kind==='emerald'){
    p.coins++;p.dailyCoins++;p.xp++;
  }else if(kind==='guard'||kind==='boss'||kind==='vault'){
    p.dailyKills++;p.xp+=elite?20:8;
  }else{
    p.coins+=12;p.xp+=25;
  }
  saveProfile(p);
  return true;
}
export function remainingBossHealth(hp:number,max:number,form:number,attack:number,finisher:boolean,rank:number){
  const floor=form===1?Math.max(1,Math.floor(max*.70)):form===2?Math.max(1,Math.floor(max*.35)):0;
  const cap=(finisher?4:3)+Math.min(3,Math.max(0,rank));
  return Math.min(hp,Math.max(floor,hp-Math.min(cap,attack)));
}
