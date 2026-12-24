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
assert.ok(new Set(specs.map(s=>s.theme)).size>=10);
const checkRoute=(spec:(typeof specs)[number])=>{
 for(let i=1;i<spec.path.length;i++){
   const [x,z,r,h]=spec.path[i];
   const [px,pz,pr,ph]=spec.path[i-1];
   assert.ok(Math.abs(h-ph)<1,'rise must fit below jump apex: '+spec.name);
   const gap=Math.hypot(x-px,z-pz)-r-pr;
   assert.ok(gap<3.25,'platform gap sanity check: '+spec.name);
 }
};
for(const spec of specs.slice(21)){
 assert.ok(spec.path.length>=5);
 assert.ok(spec.path.every(([x,z,r,h])=>[x,z,r,h].every(Number.isFinite)&&r>=2&&h>=0));
 checkRoute(spec);
 if(spec.ferries)assert.ok(spec.ferries.every(f=>f[3]>0));
}
assert.equal(HEROES.length,6);assert.equal(PETS.length-1,4);
const profile=defaultProfile();
assert.deepEqual(profile.heroes,['pip']);assert.deepEqual(profile.pets,['none']);
profile.dailyDate='2000-01-01';profile.dailyCoins=10;profile.dailyKills=5;
refreshDay(profile);assert.equal(profile.dailyDate,today());assert.equal(profile.dailyCoins,0);assert.equal(profile.dailyKills,0);
console.log('Campaign, route geometry sanity, hero/pet catalog and daily rollover checks passed.');
