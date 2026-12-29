import {useEffect,useRef} from 'react';
import type {StoryScene} from '../game/story';
export function StoryOverlay({scene,onNext,onSkip}:{scene:StoryScene;onNext:()=>void;onSkip:()=>void}){
 const button=useRef<HTMLButtonElement>(null);
 const beat=scene.beats[scene.index];
 useEffect(()=>{button.current?.focus();},[scene.id,scene.index]);
 return <section className="story-screen" role="dialog" aria-modal="true" aria-labelledby="story-heading">
   <div className="story-top"><div><p>{scene.kind==='dialogue'?'Conversation':scene.kind==='boss'?'Guardian encounter':'The Shattered Heart'}</p><h2 id="story-heading">{scene.title}</h2></div><button className="story-skip" onClick={onSkip}>Skip <span aria-hidden="true">»</span></button></div>
   <div className="story-dialogue" key={scene.id+':'+scene.index}>
     <div className="story-speaker"><span>{beat.speaker}</span><span className="story-progress" aria-label={`Line ${scene.index+1} of ${scene.beats.length}`}>{scene.beats.map((_,i)=><i key={i} className={i<=scene.index?'read':''}/>)}</span></div>
     <p aria-live="polite">{beat.line}</p>
     <div className="story-footer"><span className="story-key">Enter · next / Esc · skip</span><button ref={button} className="story-next" onClick={onNext}>{scene.index===scene.beats.length-1?(scene.kind==='dialogue'?'Continue exploring':'Continue'):'Next'} <span aria-hidden="true">→</span></button></div>
   </div>
 </section>;
}
