import type {WorldSpec} from './types.ts';
export type StoryBeat={speaker:string;line:string;focus:'hero'|'guide'|'boss'|'vista'};
export type StoryScene={id:string;title:string;kind:'chapter'|'dialogue'|'boss'|'ending';beats:StoryBeat[];index:number};
type Theme=WorldSpec['theme'];
const chapters=[
 ['The Lost Golden Sprouts','The Heart of Claytopia cracked in the night. Its golden seeds scattered across the kingdoms.','I will find them. No little sprout should be left behind.','Start in the meadow. The guardian of the reef may know why the Heart broke.'],
 ['The Mountain of Echoes','The mountains are repeating a voice that does not belong to them.','The fragments are answering each other!','Follow the echoes through the ruined paths. The next seed is hidden beyond the mountains.'],
 ['The Frozen Heart','Winter has swallowed the old trails, but something warm still beats beneath the ice.','If the guardian is frightened rather than evil, perhaps I can free it.','Recover the buried shard and carry its warmth to the desert.'],
 ['Secrets of the Lost Desert','The map was made by a kingdom that vanished beneath the dunes.','These ruins were built to protect the Heart, not imprison it.','Read the signs, recover the hidden memory and find the road to the coast.'],
 ['The Coral Crown','The tides remember a crown that once united the kingdoms.','The ocean is moving again! I can hear the next fragment.','Restore the coast and follow the light beyond the lantern islands.'],
 ['The Haunted Lanterns','The lantern keepers have forgotten their names. A shadow has stolen their memories.','Then I will bring the light back, one lantern at a time.','Help the keepers. Their stories reveal who broke the Heart.'],
 ['The Candy Rebellion','The sugar villages have turned against their own makers. Fear has become a weapon.','I am not here to conquer anyone. I am here to help.','Break the spell and gather the villagers’ missing keepsakes.'],
 ['The Amber Guardians','The oldest creatures of Claytopia protect the memory of its first dawn.','The Heart was never meant to belong to a single ruler.','Earn the guardians’ trust and climb toward the sky kingdoms.'],
 ['Beyond the Clouds','The cloud bridges lead to the place where the stolen fragments are being gathered.','One more kingdom. We can put everything right.','Cross the last bridges and follow the star trail to the Emperor.'],
 ['The Starfall Emperor','The Emperor wanted a world that could never change. He shattered the Heart to stop its magic.','A world without change is a world without growing. Let the Heart beat again.','Gather the final fragments, free the last guardians and restore Claytopia.'],
] as const;
const lore:Record<Theme,[string,string,string]>={
 forest:['The roots carry whispers from the shattered Heart.','The old mushroom trail hides a keepsake from the woodland keepers.','The forest remembers your kindness. A new sprout is growing.'],
 lava:['The forge is burning without its keeper.','Look for the lost forge seals behind the cracked basalt.','The forge has cooled. Its fire belongs to the people again.'],
 candy:['The sweet streets have become a sugar maze.','The hidden cave contains the village’s missing sweets.','The village can celebrate without fear again.'],
 crystal:['The crystals are singing out of tune.','Find the resonant relics and return them to the keeper.','The crystal song is whole again.'],
 sky:['The wind remembers the broken bridges.','Brave the heights and recover what fell from the cloud shrine.','The clouds are carrying our hopes onward.'],
 castle:['The royal bells have been silent since the Heart shattered.','Recover the old citadel treasures; they belong to the whole kingdom.','The citadel bells shall ring again.'],
 ice:['A strange cold has settled beneath the snow.','Bring back the lost frost relics from the hidden cavern.','Even the deepest winter cannot stop a kind heart.'],
 desert:['The dunes have buried our history.','The sealed ruins hold pieces of a forgotten tale.','The wind will carry this story to the next kingdom.'],
 ocean:['The tide has carried away our memories.','Search the coral cavern for what the waves have hidden.','The coast is alive again. Listen to the tide.'],
 haunted:['The lanterns grow dim when we forget each other.','Find the missing lights inside the cave.','The lanterns know their names again.'],
 prehistoric:['The amber stones hold the memories of our ancestors.','Recover the ancient relics without disturbing the wilds.','The oldest guardians have heard your footsteps.'],
 space:['The stars are falling toward the Emperor’s forge.','The cavern holds the fragments that survived the first starfall.','The night sky will remember your courage.']
};
export function chapterScene(level:number,levelName:string):StoryScene{
 const n=Math.min(10,Math.max(1,Math.ceil(level/10))),[title,setup,reply,mission]=chapters[n-1];
 return {id:'chapter:'+n,title:'Chapter '+n+' · '+title,kind:'chapter',index:0,beats:[
 {speaker:'Narrator',line:setup,focus:'vista'},{speaker:'Pip',line:reply,focus:'hero'},{speaker:'Narrator',line:levelName+' — '+mission,focus:'vista'}]};
}
export function guideScene(theme:Theme,guide:string,brief:string,status:'offer'|'progress'|'complete'|'thanks'):StoryScene{
 const [intro,,finish]=lore[theme];
 const beats:StoryBeat[]=status==='offer'?[{speaker:guide,line:intro,focus:'guide'},{speaker:'Pip',line:'Tell me what I can do.',focus:'hero'},{speaker:guide,line:brief,focus:'guide'},{speaker:guide,line:'Crack the entrance twice. Solve the challenge, open the chest, then come back for your reward.',focus:'guide'}]:
 status==='complete'?[{speaker:guide,line:finish+' '+brief,focus:'guide'},{speaker:'Pip',line:'Keep the light safe. I have more kingdoms to help.',focus:'hero'}]:
 [{speaker:guide,line:status==='thanks'?finish:brief,focus:'guide'}];
 return {id:'guide:'+theme+':'+status,title:guide,kind:'dialogue',index:0,beats};
}
export function guardianScene(id:string,name:string,theme:Theme):StoryScene{
 return {id:'guardian:'+id,title:name,kind:'boss',index:0,beats:[
 {speaker:'Narrator',line:lore[theme][0]+' A guardian rises to protect the fragment.',focus:'boss'},
 {speaker:'Pip',line:'I won’t let the shadow keep you trapped. Get ready!',focus:'hero'}]};
}
export function endingScene():StoryScene{return {id:'ending',title:'The Heart Reborn',kind:'ending',index:0,beats:[
 {speaker:'Narrator',line:'The shadow has fallen. The final fragment shines in Pip’s hands.',focus:'vista'},
 {speaker:'Pip',line:'Claytopia belongs to everyone. Let it grow!',focus:'hero'},
 {speaker:'Narrator',line:'The Heart beats again. Across twelve kingdoms, new adventures are waiting.',focus:'vista'}]};}
export function nextStory(scene:StoryScene):StoryScene|null{return scene.index+1<scene.beats.length?{...scene,index:scene.index+1}:null;}
