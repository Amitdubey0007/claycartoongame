import * as T from 'three';
import type {StoryBeat} from './story.ts';

export type Lips={open:number;wide:number};
export const rest:Lips={open:0,wide:1};
// SpeechSynthesis exposes word boundaries, not phonemes. Estimate vowels inside
// each word and re-anchor on every boundary so long lines do not drift.
export function articulate(text:string,seconds:number,rate=1,offset=0):Lips{
  const t=seconds*rate*13.5;
  if(t<0||offset+t>=text.length)return rest;
  const i=Math.floor(t),letter=text[offset+i].toLowerCase();
  if(/[\s.,!?;:—bmp]/.test(letter))return rest;
  const pulse=.55+.45*Math.sin(Math.PI*(t-i));
  return {open:pulse*(/[aou]/.test(letter)?1:/[eiy]/.test(letter)?.68:.28),
    wide:/[ouw]/.test(letter)?.63:/[ei]/.test(letter)?1.24:1};
}
export function expression(beat:StoryBeat|undefined){
  if(!beat)return 0;
  if(beat.line.includes('?'))return .8;
  if(/won’t|fight|fire|danger|shadow|trapped|broken/i.test(beat.line))return -.85;
  return beat.line.includes('!')?1:.32;
}

// Blender pivots stay local to their actor. Do not move the collider or marker.
export class TownActor{
  head:T.Object3D; eyes:T.Object3D; mouth:T.Object3D; left:T.Object3D; right:T.Object3D;
  constructor(root:T.Object3D,hat?:T.Object3D){
    const part=(id:string)=>root.getObjectByName(root.name+'_'+id)!;
    this.head=part('Head');this.eyes=part('Eyes');this.mouth=part('Mouth');
    this.left=part('Left');this.right=part('Right');
    this.head.attach(this.eyes);this.head.attach(this.mouth);
    if(hat)this.head.attach(hat);
  }
  pose(t:number,near=false,talking=false,lips:Lips=rest){
    const wave=Math.sin(t*3.3);
    this.head.rotation.set(talking?.09*Math.sin(6*t):.032*wave,near?0:.16*Math.sin(t*1.27),talking?.05*wave:0);
    this.eyes.scale.y=1-.92*Math.pow(Math.max(0,Math.cos(t*1.86)),220);
    this.mouth.scale.set(lips.wide,1+3*lips.open,1);
    this.left.rotation.x=.12*wave-(talking?.62+.3*wave:0);
    this.right.rotation.z=near&&!talking?1.77+.28*Math.sin(t*6):.1-.08*wave;
    this.right.rotation.x=talking?-.53+.23*Math.sin(5*t):-.1*wave;
  }
}
export function townActor(root?:T.Object3D,hat?:T.Object3D){
  if(root&&['Head','Left','Right','Mouth','Eyes'].every(k=>root.getObjectByName(root.name+'_'+k)))return new TownActor(root,hat);
}
