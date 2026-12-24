import assert from 'node:assert/strict';
import { createWorldSpecs, TOTAL_LEVELS, STORY_TITLES, LEVELS_PER_CHAPTER } from '../src/game/constants.ts';
import { defaultProfile, HEROES, PETS, refreshDay, today } from '../src/game/progress.ts';

const specs=createWorldSpecs();
assert.equal(specs.length+4,TOTAL_LEVELS,'96 generated + four original handcrafted stages');
assert.equal(TOTAL_LEVELS,100);
assert.equal(STORY_TITLES.length,10);
assert.equal(LEVELS_PER_CHAPTER,10);
assert.equal(new Set(specs.map(s=>s.name)).size,specs.length);
assert.equal(2+specs.filter(s=>s.boss).length,25);
assert.ok(specs.at(-1)?.boss?.[0]==='Shadow Emperor');
assert.equal(new Set(specs.map(s=>s.theme)).size,12);
assert.equal(specs[12-5].theme,'desert');
assert.equal(specs[13-5].theme,'ocean');
assert.equal(specs[15-5].theme,'haunted');
assert.equal(specs[17-5].theme,'ice');
assert.equal(new Set(specs.map(s=>s.design?.layout)).size,10);
assert.equal(new Set(specs.map(s=>s.design?.objective)).size,6);
for(const spec of specs){
 const design=spec.design!;
 assert.ok(design&&design.floors.length===spec.path.length);
 assert.ok(spec.path.every(([x,z,r,h])=>[x,z,r,h].every(Number.isFinite)&&r>=2&&h>=0));
 const nodes=spec.path.concat((spec.ferries||[]).map(([x,z,h,r])=>[x,z,r,h]));
 const reached=new Set([0]);
 for(let round=0;round<nodes.length;round++)for(const i of [...reached])for(let j=0;j<nodes.length;j++){
   const [x,z,r,h]=nodes[i], [xx,zz,rr,hh]=nodes[j];
   if(Math.hypot(x-xx,z-zz)-r-rr<5.5 && Math.abs(h-hh)<3.5)reached.add(j);
 }
 assert.equal(reached.size,nodes.length,'Disconnected platform route '+spec.name);
 for(const [x,z,h] of [...(design.markers||[]),...(design.guardSpots||[]),...(design.hazards||[]).map(([x,z,h])=>[x,z,h])]){
   assert.ok(spec.path.some(([xx,zz,r,hh],i)=>{
      const dx=Math.abs(x-xx)/r,dz=Math.abs(z-zz)/(design.floors[i].depth??r);
      return Math.abs(h-hh)<.05&&(design.floors[i].shape==='box'?dx<1&&dz<1:dx*dx+dz*dz<1);
   }), 'Marker/guard/hazard not on its floor: '+spec.name);
 }
 assert.ok(!spec.boss||design.objective==='boss');
 if(design.objective==='relics'||design.objective==='switches')assert.equal(design.markers?.length,3);
 if(design.objective==='guards')assert.ok(design.guardSpots!.length>=6);
 if(design.objective==='race')assert.ok(design.timeLimit!>=60);
 if(design.layout==='crumble')assert.ok(design.floors.some(f=>f.effect==='crumble'));
 if(design.layout==='spring')assert.ok(design.floors.some(f=>f.effect==='spring'));
 if(design.layout==='maze')assert.equal(design.walls?.length,4);
 if(design.layout==='ferry')assert.equal(spec.ferries?.length,design.ferryAxes?.length);
}
assert.equal(HEROES.length,6);assert.equal(PETS.length-1,4);
const profile=defaultProfile();
assert.deepEqual(profile.heroes,['pip']);assert.deepEqual(profile.pets,['none']);
profile.dailyDate='2000-01-01';profile.dailyCoins=10;profile.dailyKills=5;
refreshDay(profile);assert.equal(profile.dailyDate,today());assert.equal(profile.dailyCoins,0);assert.equal(profile.dailyKills,0);
console.log('Campaign, route geometry sanity, hero/pet catalog and daily rollover checks passed.');
