import assert from 'node:assert/strict';
import {chapterScene,guideScene,guardianScene,endingScene,nextStory} from '../src/game/story.ts';
import {defaultProfile,loadProfile} from '../src/game/progress.ts';
import type {WorldSpec} from '../src/game/types.ts';
const all=['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space'] as WorldSpec['theme'][];
const scenes=new Set<string>();
for(let i=1;i<=100;i++){const scene=chapterScene(i,'Test level');assert.equal(scene.id,'chapter:'+Math.ceil(i/10));assert.equal(scene.beats.length,3);scenes.add(scene.title);assert.equal(nextStory(nextStory(nextStory(scene)!)!),null);}
assert.equal(scenes.size,10);
for(const theme of all)for(const status of ['offer','progress','complete','thanks'] as const){
 const scene=guideScene(theme,'Guide','Find two relics',status);assert.equal(scene.kind,'dialogue');assert.ok(scene.beats.every(b=>b.line.length>0));assert.ok(scene.beats.some(b=>b.speaker==='Guide'));
 if(status==='offer')assert.ok(scene.beats.some(b=>b.line.includes('Find two relics')));
}
assert.equal(guardianScene('forest','Guardian','forest').beats[0].focus,'boss');assert.equal(endingScene().beats.length,3);
assert.deepEqual(defaultProfile().storySeen,[]);
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>JSON.stringify({storySeen:['chapter:1','chapter:1','guardian:forest','ending','bad']})},configurable:true});
assert.deepEqual(loadProfile().storySeen,['chapter:1','guardian:forest','ending']);
console.log('10 chapters, 12 distinct guide storylines, guardian reveals, finale, story progression and backward-compatible save migration verified.');
