"""Original Claytopia transformation and sentinel workshop (Blender 4.3).
Run from any directory: blender -b -t 2 --python art/build_boss_forms.py
Form 1 is the original biome Boss; each new form is a complete articulated
sculpt, with theme-specific geometry. Export one pack per biome.
"""
import bpy, math, os
from math import sin,cos,pi
workshop=os.path.join(os.path.dirname(os.path.abspath(__file__)),'build_biome_models.py')
exec(compile(open(workshop).read().split('for theme,values in colors.items():')[0],workshop,'exec'))
# Each species has its own crest, shoulders and back silhouette, not a palette swap.
def ornament(r,theme,phase,m,a,t):
 strength=1 if phase==2 else 1.22
 for s in [-1,1]:
  x=s*.72
  if theme=='forest':
   for k in range(3 if phase==2 else 5):
    line(r,'Ancient branching antler',[(x,2.47,-.36),(s*(.88+k*.13),2.70+k*.10,-.35-k*.09),(s*(1.05+k*.18),2.94+k*.14,-.20-k*.11)],.088 if k else .12,wood)
    e(r,'Budding leaf',(s*(1.05+k*.18),2.94+k*.14,-.20-k*.11),(.16,.10,.08),t,12)
   for k in range(3):e(r,'Overlapping leaf armor',(s*(.62+k*.16),1.22+k*.13,.49),(.29,.19,.14),a,14)
  elif theme=='lava':
   for k in range(3 if phase==2 else 5):
    gem(r,'Jagged volcanic spine',(s*(.65+k*.16),1.65+k*.26,-.45),(.23,.42+k*.045,.25),m,-s*.37)
    line(r,'Molten seam',[(s*(.5+k*.13),1.42+k*.22,.58),(s*(.66+k*.14),1.65+k*.22,.64)],.045,t)
   cone(r,'Inferno horn',(s*.55,2.67,-.12),.25,.73*strength,a,-s*.42)
  elif theme=='candy':
   for k in range(3 if phase==2 else 5):
    y=1.22+k*.24;line(r,'Braided icing',[(s*.55,y,.50),(s*.84,y+.12,.42),(s*.98,y,.24)],.10,t)
   line(r,'Candy cane scepter',[(s*1.05,.55,.14),(s*1.2,1.7,.11),(s*1.16,2.38,.10),(s*.91,2.56,.10),(s*.77,2.36,.10)],.13,a)
   for k in range(5):e(r,'Candy stripe',(s*1.2,1.0+k*.27,.12),(.145,.055,.15),ivory,12)
  elif theme=='crystal':
   for k in range(3 if phase==2 else 5):
    gem(r,'Crystal fan',(s*(.62+k*.23),1.53+k*.20,-.35-k*.045),(.22,.52+k*.06,.25),a if k%2 else t,-s*(.32+k*.11))
    gem(r,'Gem inset',(s*(.44+k*.13),1.02+k*.17,.65),(.13,.19,.075),t)
  elif theme=='sky':
   for k in range(5 if phase==2 else 8):
    ob=e(r,'Long flight plume',(s*(.83+.18*k),1.74+.085*k,-.32),(.28,.66-k*.026,.12),a if k%2 else t,12)
    ob.rotation_euler[1]=-s*(.8+.07*k)
   for k in range(3):e(r,'Ceremonial feather',(s*.36,1.10+k*.19,.69),(.22,.13,.06),t)
  elif theme=='castle':
   box(r,'Layered shoulder plate',(s*.84,1.57,0),(.43,.26,.46),a,.12)
   for k in range(3):e(r,'Hammered rivet',(s*(.62+k*.20),1.60,.47),(.06,.06,.035),t,10)
   line(r,'Ceremonial blade',[(s*1.15,.36,.24),(s*1.24,1.36,.25),(s*1.20,2.13,.25)],.13 if phase==2 else .19,t)
   box(r,'Blade guard',(s*1.18,1.09,.25),(.32,.10,.14),a,.055)
   if phase==3:cone(r,'Helmet tower',(s*.48,2.65,0),.22,.65,a,-s*.19)
  elif theme=='ice':
   for k in range(3 if phase==2 else 5):
    gem(r,'Glacier shard',(s*(.67+k*.17),1.45+k*.26,-.38),(.19,.52+k*.04,.22),a,-s*.32)
   line(r,'Frozen tusk',( (s*.40,1.43,.63),(s*.82,1.05,1.04),(s*1.16,1.39,1.26),(s*1.26,1.83,1.32)),.15*strength,ivory)
  elif theme=='desert':
   for k in range(4 if phase==2 else 6):
    ob=box(r,'Pharaoh striped headdress',(s*(.53+.12*k),2.14-.12*k,-.15),(.21,.12,.40),a if k%2 else t,.07);ob.rotation_euler[1]=s*.20
    gem(r,'Carved turquoise tile',(s*(.41+.12*k),1.1+k*.12,.60),(.11,.14,.07),t)
   line(r,'Scorpion hook',[(s*.8,.65,-.30),(s*1.16,1.09,-.58),(s*1.19,1.67,-.25),(s*1.05,1.84,.14)],.12*strength,m)
  elif theme=='ocean':
   for k in range(3 if phase==2 else 5):
    line(r,'Coral branch',[(s*.62,1.13,-.49),(s*(.83+.12*k),1.55+k*.16,-.64),(s*(1.12+.12*k),1.90+k*.18,-.48)],.10,a)
    e(r,'Pearl polyp',(s*(1.12+.12*k),1.90+k*.18,-.48),(.13,.14,.13),ivory,12)
   line(r,'Armored curling tentacle',[(s*.66,.54,.03),(s*1.21,.31,.34),(s*1.49,.49,.57),(s*1.28,.88,.61)],.17*strength,m)
  elif theme=='haunted':
   for k in range(4 if phase==2 else 6):
    ob=e(r,'Tattered spectral mantle',(s*(.60+k*.15),1.55+k*.06,-.51),(.20,.64-k*.035,.13),m if k%2 else a,12);ob.rotation_euler[1]=-s*.62
   line(r,'Hooked lantern staff',[(s*1.12,.30,.13),(s*1.20,1.8,.12),(s*1.06,2.43,.12),(s*.86,2.34,.12)],.07,t)
   box(r,'Lantern cage',(s*.88,2.12,.12),(.18,.23,.18),dark,.045);e(r,'Lantern flame',(s*.88,2.12,.29),(.11,.13,.06),t)
  elif theme=='prehistoric':
   for k in range(4 if phase==2 else 6):
    cone(r,'Fossil dorsal blade',(s*(.22+.10*k),1.68+.15*k,-.58-.08*k),.18,.42+.04*k,t,-s*.34)
   for k in range(3):e(r,'Amber osteoderm',(s*(.57+.10*k),.91+k*.25,.49),(.24,.18,.10),a)
   line(r,'Great fossil tusk',[(s*.48,1.48,.95),(s*.63,1.62,1.15),(s*.62,1.86,1.20)],.10*strength,ivory)
  else:
   for k in range(3 if phase==2 else 5):
    box(r,'Satellite armor fin',(s*(.75+.19*k),1.39+.25*k,-.46),(.22,.33,.13),m,.09)
    box(r,'Solar panel inset',(s*(.75+.19*k),1.39+.25*k,-.60),(.15,.25,.035),t,.02)
   box(r,'Ion emitter',(s*1.14,1.13,.20),(.25,.35,.34),a,.13);gem(r,'Emitter prism',(s*1.14,1.14,.57),(.16,.19,.09),t)
 # Phase three has a larger, open crown/star and a second layer of crest.
 if phase==3:
  for j in range(7):
   q=j*2*pi/7
   gem(r,'Ascension crest',(cos(q)*.61,2.77+.15*cos(q*2),sin(q)*.42-.26),(.14,.28,.14),t,sin(q)*.35)
  gem(r,'Ascension core',(0,.96,.80),(.29,.36,.15),t)
def rename_rig(root,prefix):
 for ob in [root,*root.children_recursive]:
  if ob.name.startswith('Boss') and ob.type=='EMPTY':ob.name=ob.name.replace('Boss',prefix,1).split('.')[0]
 root.name=prefix
def sentinel(theme,m,a,t):
 # A separate squat, gauntleted creature, with its own face and proportions.
 r=group('Sentinel')
 f(r,'Sentinel sculpted torso',[((0,.62,-.06),(.52,.53,.43)),((0,.89,.02),(.39,.39,.37))],m,.055,.38)
 f(r,'Sentinel broad face',[((0,1.23,.13),(.47,.41,.38)),((0,1.06,.35),(.31,.21,.24))],a,.047,.42)
 e(r,'Chest harness',(0,.67,.40),(.31,.25,.09),t)
 gem(r,'Sentinel badge',(0,.71,.49),(.14,.17,.055),m)
 foot(r,m,.30,.14,.10,.61)
 face(r,'Sentinel',.20,1.28,.48,t,.75)
 e(r,'Determined mouth',(0,1.02,.53),(.12,.035,.025),dark,12)
 style={'forest':'claw','lava':'fist','candy':'fist','crystal':'claw','sky':'wing','castle':'fist','ice':'fist','desert':'claw','ocean':'tentacle','haunted':'wing','prehistoric':'claw','space':'fist'}[theme]
 arms(r,'Sentinel',style,m,t,.49,.87,0)
 # Species anatomy and regalia: separate silhouettes, not the same guard with a crown.
 if theme=='forest':
  e(r,'Toadstool cap',(0,1.57,-.05),(.70,.23,.54),a,18)
  for j in range(9):
   q=j*2.4;e(r,'Cap speckles',(cos(q)*.43,1.75,sin(q)*.30-.05),(.083,.025,.066),ivory,12)
  for side in [-1,1]:
   line(r,'Root antler',[(side*.4,1.48,-.10),(side*.55,1.80,-.16),(side*.76,1.91,-.12)],.075,wood)
   e(r,'Leaf pauldron',(side*.55,.89,-.05),(.25,.17,.23),t)
 elif theme=='lava':
  for side in [-1,1]:
   box(r,'Basalt brow',(side*.28,1.52,.35),(.25,.11,.15),m,.07)
   gem(r,'Lava shoulder boulder',(side*.62,1.03,-.03),(.28,.33,.27),m)
   cone(r,'Basalt horn',(side*.36,1.68,-.05),.13,.34,t,-side*.3)
  line(r,'Glowing heart crack',[(-.26,.46,.45),(-.03,.72,.51),(.08,.79,.54),(.31,.98,.41)],.034,t)
 elif theme=='candy':
  for j in range(12):
   q=j*2*pi/12;line(r,'Wafer wrapper pleat',[(cos(q)*.36,.18,sin(q)*.30),(cos(q)*.49,.60,sin(q)*.41)],.047,t)
  e(r,'Icing swirl',(0,1.56,-.05),(.46,.25,.37),m);e(r,'Cherry',(0,1.80,0),(.16,.15,.15),pink)
  for j in range(6):
   q=j*2.4;e(r,'Sugar pearls',(cos(q)*.37,1.65,sin(q)*.25),(.06,.04,.05),ivory,10)
 elif theme=='crystal':
  e(r,'Beetle carapace',(0,.80,-.27),(.55,.55,.37),m,18)
  for side in [-1,1]:
   for j in range(3):gem(r,'Quartz carapace spike',(side*(.27+.15*j),1.30+.12*j,-.28),(.13,.30+.04*j,.17),t,-side*.40)
   line(r,'Antenna',[(side*.18,1.47,.26),(side*.31,1.70,.38),(side*.42,1.76,.40)],.033,a)
 elif theme=='sky':
  for side in [-1,1]:
   cone(r,'Owl ear tuft',(side*.33,1.63,-.02),.12,.29,t,-side*.32)
   for j in range(4):e(r,'Owl breast feather',(side*.17,.52+.13*j,.43),(.15,.11,.08),ivory)
  e(r,'Owl beak',(0,1.10,.55),(.14,.10,.16),t)
 elif theme=='castle':
  box(r,'Knight helmet crest',(0,1.56,-.04),(.41,.18,.34),m,.09)
  for side in [-1,1]:
   box(r,'Knight shoulder shield',(side*.60,.94,.02),(.24,.20,.27),t,.08)
   for j in range(3):e(r,'Plate rivet',(side*(.44+j*.11),.98,.29),(.043,.043,.024),ivory,10)
  for j in range(5):box(r,'Helmet vent',((j-2)*.075,1.06,.57),(.016,.045,.022),m,.013)
 elif theme=='ice':
  for side in [-1,1]:
   e(r,'Fluffy ear',(side*.46,1.31,-.05),(.23,.27,.20),a)
   line(r,'Frost tusk',[(side*.22,1.04,.54),(side*.43,.86,.68),(side*.54,1.14,.74)],.083,ivory)
   gem(r,'Frost back shard',(side*.38,1.43,-.28),(.15,.36,.16),t,-side*.24)
  line(r,'Trunk',[(0,1.13,.54),(0,.85,.68),(.12,.69,.79)],.12,m)
 elif theme=='desert':
  e(r,'Scarab shell',(0,.75,-.32),(.54,.60,.38),a,18)
  for side in [-1,1]:
   for j in range(4):box(r,'Striped headdress',(side*(.39+.04*j),1.40-.13*j,-.02),(.13,.085,.31),t if j%2 else gold,.045)
   line(r,'Scarab feeler',[(side*.12,1.56,.20),(side*.29,1.77,.28),(side*.40,1.73,.35)],.045,t)
 elif theme=='ocean':
  e(r,'Coral shell',(0,.88,-.27),(.52,.58,.31),m,18)
  for side in [-1,1]:
   for j in range(3):
    line(r,'Coral sprig',[(side*.28,1.18,-.3),(side*(.42+j*.09),1.40+j*.10,-.30),(side*(.53+j*.11),1.48+j*.10,-.22)],.065,a)
   for j in range(3):e(r,'Shell pearl',(side*.34,.59+j*.16,.39),(.075,.08,.06),ivory,12)
 elif theme=='haunted':
  for j in range(7):
   q=j*2*pi/7;e(r,'Ragged floating cloak',(cos(q)*.35,.42,sin(q)*.33-.04),(.17,.38,.16),m,14)
  cone(r,'Wraith hood',(0,1.63,-.08),.38,.44,m,.14)
  box(r,'Ghost lantern',(.55,.70,.38),(.13,.19,.12),dark,.05);e(r,'Lantern flame',(.55,.70,.49),(.085,.12,.04),t)
 elif theme=='prehistoric':
  line(r,'Raptor tail',[(0,.64,-.35),(-.04,.43,-.64),(.14,.43,-.96),(.26,.56,-1.10)],.15,m)
  for j in range(5):cone(r,'Raptor back spine',(0,1.46-j*.15,-.31-j*.09),.11,.27,t)
  e(r,'Lizard snout',(0,1.06,.50),(.32,.16,.25),m)
  for side in [-1,1]:cone(r,'Raptor fang',(side*.19,.94,.64),.048,.14,ivory)
 else:
  box(r,'Robot helmet',(0,1.37,-.10),(.47,.29,.35),m,.14)
  for side in [-1,1]:
   box(r,'Signal pack',(side*.45,1.27,-.06),(.13,.21,.19),t,.06)
   line(r,'Antenna',[(side*.27,1.49,-.06),(side*.37,1.78,-.05)],.038,a)
   e(r,'Signal lamp',(side*.37,1.78,-.05),(.068,.068,.068),t,12)
  box(r,'Back reactor',(0,.84,-.43),(.31,.29,.10),a,.08)
 return r
for theme,values in colors.items():
 clear()
 # Keep the species recognizable but alter material and actual geometry at every stage.
 for phase in [2,3]:
  m=M(theme+' form '+str(phase)+' clay',tuple(min(.95,c*(1.12 if phase==2 else .66)+.02) for c in values[0]))
  a=M(theme+' form '+str(phase)+' armor',values[1]);t=M(theme+' form '+str(phase)+' core',tuple(min(.95,c*1.12+.035) for c in values[2]))
  r=boss(theme,m,a,t);rename_rig(r,'Form'+str(phase))
  ornament(r,theme,phase,m,a,t)
  # Different proportions baked into the model hierarchy (not just combat scaling).
  r.scale=(1.04 if phase==2 else 1.17,1.0 if phase==2 else 1.08,1.02 if phase==2 else 1.07)
 sentinel(theme,M(theme+' sentinel clay',values[0]),M(theme+' sentinel armor',values[1]),M(theme+' sentinel trim',values[2]))
 # Keep all geometry mobile-friendly, retaining the joint hierarchy.
 for ob in list(bpy.context.scene.objects):
  if ob.type=='MESH' and len(ob.data.polygons)>400:
   active(ob);mod=ob.modifiers.new('Mobile detail budget','DECIMATE');mod.ratio=.62;bpy.ops.object.modifier_apply(modifier=mod.name)
 export('boss-forms-'+theme)
