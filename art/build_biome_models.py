"""Build original articulated hero-scale enemies, boss sculptures and alternate
landmarks for all 12 environments. Blender 4.3+: blender -b -t 2 --python art/build_biome_models.py.
Meshes grouped by joint/material; model poses are animated in Three.js combat."""
import bpy, math, os
from mathutils import Vector
from math import sin,cos,pi
# Reuse the existing modelling workshop without executing its previous export jobs.
workshop=os.path.join(os.path.dirname(os.path.abspath(__file__)),'build_models.py')
exec(compile(open(workshop).read().split('# Palette is intentionally warm and matte.')[0],workshop,'exec'))
def M(n,c):return mat(n,c)
dark=M('Deep cocoa',(.045,.026,.035));white=M('Cream eyes',(.91,.83,.68));pupil=M('Obsidian eyes',(.025,.031,.04));ivory=M('Ivory',(.91,.77,.52));gold=M('Pressed brass',(.88,.50,.11));pink=M('Coral pink',(.79,.21,.18));wood=M('Warm bark',(.28,.13,.065));stone=M('Terracotta',(.43,.25,.15))
colors={
'forest':((.15,.37,.12),(.68,.19,.065),(.83,.60,.30)),
'lava':((.17,.12,.18),(.71,.21,.075),(.94,.51,.07)),
'candy':((.72,.28,.40),(.25,.63,.51),(.96,.79,.55)),
'crystal':((.25,.19,.43),(.21,.65,.66),(.62,.47,.83)),
'sky':((.30,.45,.62),(.78,.84,.84),(.91,.58,.19)),
'castle':((.28,.31,.38),(.56,.37,.21),(.79,.15,.105)),
'ice':((.47,.68,.76),(.78,.86,.86),(.21,.43,.62)),
'desert':((.58,.34,.16),(.86,.57,.22),(.16,.42,.41)),
'ocean':((.33,.22,.47),(.78,.36,.28),(.25,.60,.59)),
'haunted':((.27,.25,.42),(.57,.64,.67),(.72,.43,.18)),
'prehistoric':((.26,.44,.13),(.68,.43,.16),(.84,.67,.30)),
'space':((.24,.25,.40),(.55,.68,.72),(.22,.71,.64)),
}
def group(name,p=(0,0,0),parent=None):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.location=v(p)
 if parent:
  o.parent=parent;o.location=v(p)
 return o
def attach(o,p):
 bpy.context.view_layer.update();mw=o.matrix_world.copy();o.parent=p;o.matrix_world=mw;return o
# All input points are coordinates in the complete model, even for a joint.
def e(p,n,xyz,s,m,d=14):return attach(ell(n,xyz,s,m,d),p)
def box(p,n,xyz,s,m,b=.065):return attach(rounded(n,xyz,s,m,b),p)
def line(p,n,pts,r,m):return attach(rope(n,pts,r,m),p)
def f(p,n,parts,m,voxel=.065,ratio=.36):return attach(fuse(n,parts,m,voxel,ratio),p)
def gem(p,n,xyz,s,m,tilt=0):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=v(xyz));o=bpy.context.object;o.name=n;o.scale=(s[0],s[2],s[1]);o.rotation_euler[1]=tilt;o.data.materials.append(m);return attach(o,p)
def cone(p,n,xyz,r,h,m,tilt=0):
 bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r,radius2=.025,depth=h,location=v(xyz));o=bpy.context.object;o.name=n;o.rotation_euler[1]=tilt;o.data.materials.append(m)
 for poly in o.data.polygons:poly.use_smooth=True
 return attach(o,p)
def face(root,prefix,x,y,z,irisMat,s=1):
 for side,tag in [(-1,'L'),(1,'R')]:
  eye=group(prefix+'Eye'+tag,(side*x,y,z),root)
  e(eye,'Eye whites',(side*x,y,z),(.19*s,.23*s,.105*s),white)
  e(eye,'Iris',(side*x,y-.015*s,z+.082*s),(.106*s,.145*s,.047*s),irisMat)
  e(eye,'Pupil',(side*x,y-.015*s,z+.12*s),(.069*s,.10*s,.027*s),pupil)
  e(eye,'Eye glint',(side*x-.032*s,y+.043*s,z+.142*s),(.028*s,.032*s,.012*s),white,10)
  brow=group(prefix+'Brow'+tag,(side*x,y+.26*s,z),root)
  line(brow,'Expression brow',[(side*x-.16*s,y+.255*s,z+.045*s),(side*x,y+.30*s,z+.056*s),(side*x+.16*s,y+.245*s,z+.045*s)],.039*s,dark)
def foot(root,m,x=.47,y=.23,z=.21,s=1):
 for side in [-1,1]:
  f(root,'Sculpted foot',[((side*x,y,z),(.36*s,.23*s,.40*s)),((side*x,y-.04,z+.23*s),(.38*s,.17*s,.29*s))],m,.06,.32)
  for j in range(3):e(root,'Toe',(side*x+(j-1)*.14*s,y-.026,z+.47*s),(.072*s,.08*s,.09*s),ivory,10)
def arms(root,prefix,style,m,accent,x=.82,y=1.4,z=0):
 for side,tag in [(-1,'L'),(1,'R')]:
  pivot=group(prefix+'Arm'+tag,(side*x,y,z),root)
  if style=='wing':
   e(pivot,'Wing joint',(side*x,y,z),(.25,.27,.20),m)
   for j in range(5):
    o=e(pivot,'Layered flight feather',(side*(x+.22+j*.16),y-.15-j*.11,z),(.27,.44-j*.025,.115),accent if j%2 else m)
    o.rotation_euler[1]=-side*(.8+j*.09)
  elif style=='tentacle':
   line(pivot,'Curved tentacle',[(side*x,y,z),(side*(x+.32),y-.33,z+.08),(side*(x+.70),y-.55,z+.24),(side*(x+.86),y-.23,z+.54)],.22,m)
   for j in range(4):e(pivot,'Suction cups',(side*(x+.15+j*.17),y-.19-j*.09,z+.22+j*.04),(.095,.098,.04),accent,10)
  elif style=='claw':
   f(pivot,'Clawed foreleg',[((side*x,y,z),(.27,.28,.24)),((side*(x+.26),y-.32,z+.06),(.25,.35,.26)),((side*(x+.37),y-.49,z+.12),(.31,.22,.28))],m,.055,.32)
   for i in range(2):line(pivot,'Curved claw',[(side*(x+.27+i*.21),y-.49,z+.25),(side*(x+.37+i*.17),y-.58,z+.43),(side*(x+.40+i*.14),y-.45,z+.52)],.078,accent)
  else:
   f(pivot,'Shoulder and arm',[((side*x,y,z),(.30,.30,.26)),((side*(x+.23),y-.28,z),(.28,.40,.28)),((side*(x+.36),y-.59,z+.05),(.33,.27,.30))],m,.058,.33)
   e(pivot,'Gauntlet',(side*(x+.36),y-.57,z+.06),(.34,.21,.34),accent)
   for j in range(3):e(pivot,'Knuckle',(side*(x+.36)+(j-1)*.15,y-.57,z+.35),(.059,.07,.033),m,10)
def boss(theme,main,accent,trim):
 r=group('Boss');eye=(.29,1.93,.75);kind='fist';shoulder=(.83,1.37,0)
 if theme=='forest':
  f(r,'Bark moss torso',[((0,.87,0),(.87,.78,.67)),((0,1.46,.05),(.61,.50,.50))],main)
  f(r,'Mushroom face and muzzle',[((0,1.77,.29),(.69,.61,.58)),((0,1.49,.62),(.45,.27,.29))],trim)
  f(r,'Asymmetric crown cap',[((0,2.42,0),(1.18,.48,.95)),((-.38,2.42,.12),(.77,.36,.68)),((.38,2.33,-.12),(.74,.33,.61))],accent,.07,.38)
  e(r,'Cap underside',(0,2.24,0),(1.03,.14,.85),ivory)
  for j in range(12):
   q=j*2.399;e(r,'Cap fleck',(cos(q)*(.40+.22*(j%3)),2.68-.07*(j%3),sin(q)*(.32+.17*(j%3))),(.12,.035,.10),ivory,12)
  for side in [-1,1]:
   line(r,'Branch antler',[(side*.72,2.38,-.30),(side*.94,2.83,-.25),(side*1.14,3.11,-.18)],.105,wood)
   line(r,'Antler fork',[(side*.94,2.83,-.25),(side*.75,3.08,-.08)],.068,wood)
   for j in range(3):e(r,'Moss leaf',(side*(.38+j*.16),.89+j*.16,.64),(.17,.085,.045),main)
  eye=(.30,1.89,.79);kind='claw';shoulder=(.73,1.35,0);foot(r,wood)
 elif theme=='lava':
  f(r,'Basalt torso',[((0,1.02,0),(.86,.78,.64)),((0,1.58,.02),(.66,.55,.55))],main)
  box(r,'Rounded obsidian head',(0,2.08,.02),(.61,.49,.50),main,.15)
  for j in range(7):
   q=j*2.4;box(r,'Basalt plate',(cos(q)*.69,.85+(j%2)*.35,sin(q)*.52),(.28,.28,.25),accent,.11)
  gem(r,'Magma heart',(0,1.18,.72),(.31,.40,.12),trim)
  line(r,'Lava fissure',[(-.48,.66,.56),(-.12,.85,.69),(.04,1.18,.75),(.42,1.56,.59)],.038,trim)
  for side in [-1,1]:cone(r,'Obsidian spike',(side*.46,2.67,-.06),.19,.56,main,-side*.20)
  eye=(.26,2.11,.54);shoulder=(.89,1.42,0);foot(r,main,.48)
 elif theme=='candy':
  box(r,'Cake wrapper',(0,.57,0),(.81,.50,.69),trim,.18)
  for j in range(16):
   q=j*2*pi/16;line(r,'Wrapper pleat',[(cos(q)*.70,.11,sin(q)*.61),(cos(q)*.82,.57,sin(q)*.69),(cos(q)*.76,1.0,sin(q)*.65)],.065,accent)
  f(r,'Hand shaped frosting',[((0,1.24,0),(.92,.43,.80)),((-.08,1.61,0),(.74,.42,.64)),((.17,2.02,-.04),(.54,.45,.47))],main,.065,.35)
  for j in range(16):
   q=j*2.399;e(r,'Sugar sprinkle',(cos(q)*(.53+.1*(j%2)),1.44+(j%4)*.22,sin(q)*.51),(.08,.04,.06),trim if j%2 else accent,10)
  e(r,'Cherry crown',(.17,2.51,0),(.28,.27,.27),pink);line(r,'Cherry stem',[(.17,2.65,0),(.25,2.87,-.03),(.42,2.95,0)],.045,wood)
  eye=(.29,1.49,.76);kind='fist';shoulder=(.80,1.37,0);foot(r,accent)
 elif theme=='crystal':
  f(r,'Beetle shell',[((0,.92,-.18),(1.02,.70,.80)),((0,1.42,-.22),(.77,.55,.67))],main)
  f(r,'Beetle head',[((0,1.72,.32),(.67,.53,.57)),((0,1.49,.65),(.40,.27,.31))],trim)
  for j in range(8):
   q=j*2.399;gem(r,'Prismatic growth',(cos(q)*.65,1.89+(j%3)*.29,sin(q)*.49-.24),(.19+(j%2)*.07,.65+(j%3)*.13,.24),accent if j%2 else trim,sin(q)*.35)
  for side in [-1,1]:
   for j in range(3):line(r,'Insect walking leg',[(side*.53,.80,-.45+j*.40),(side*.95,.52,-.56+j*.42),(side*1.14,.14,-.45+j*.48)],.12,main)
   line(r,'Antenna',[(side*.29,2.05,.46),(side*.45,2.41,.66),(side*.59,2.48,.76)],.048,accent)
  gem(r,'Chest prism',(0,1.02,.62),(.30,.35,.13),accent);eye=(.28,1.79,.81);kind='claw';shoulder=(.82,1.21,.22)
 elif theme=='sky':
  f(r,'Feathered chest',[((0,1.02,-.1),(.82,.76,.70)),((0,1.48,0),(.63,.52,.54))],main)
  f(r,'Owl griffin head',[((0,1.99,.22),(.69,.66,.55)),((-.38,1.83,.28),(.27,.35,.33)),((.38,1.83,.28),(.27,.35,.33))],accent)
  for side in [-1,1]:
   cone(r,'Ear plume',(side*.42,2.59,-.02),.16,.49,accent,-side*.24)
   for j in range(4):e(r,'Chest feather',(side*.20,.65+j*.23,.61),(.24,.16,.07),accent)
  e(r,'Golden beak',(0,1.69,.77),(.24,.17,.29),trim)
  line(r,'Beak crease',[(-.19,1.60,.80),(0,1.57,1.00),(.19,1.60,.80)],.022,dark)
  for j in range(4):e(r,'Tail feather',((j-1.5)*.22,.68,-.72),(.14,.16,.50),main)
  eye=(.31,2.04,.70);kind='wing';shoulder=(.77,1.64,-.02);foot(r,trim)
 elif theme=='castle':
  box(r,'Forged cuirass',(0,1.04,0),(.79,.69,.57),main,.16)
  box(r,'Visored helmet',(0,2.03,.02),(.63,.55,.52),main,.15)
  box(r,'Brass collar',(0,1.64,0),(.68,.09,.55),accent)
  box(r,'Raised visor',(0,1.91,.55),(.56,.12,.065),accent,.035)
  for j in range(5):box(r,'Helmet grille',((j-2)*.155,1.91,.63),(.025,.081,.026),dark,.014)
  for side in [-1,1]:
   box(r,'Rounded shoulder armour',(side*.80,1.46,0),(.30,.35,.36),accent,.13)
   for j in range(3):e(r,'Armour rivet',(side*.62,.72+j*.27,.55),(.052,.052,.032),gold,10)
  gem(r,'Royal heraldry',(0,1.20,.60),(.26,.34,.095),trim);box(r,'Waist belt',(0,.62,.54),(.63,.095,.06),accent)
  for j in range(5):box(r,'Crown battlement',((j-2)*.21,2.70,-.02),(.085,.16,.14),gold,.03)
  e(r,'Crown band',(0,2.54,0),(.62,.12,.54),gold)
  eye=(.25,2.14,.55);shoulder=(.91,1.32,0);foot(r,main)
 elif theme=='ice':
  f(r,'Woolly mammoth',[((0,1.00,-.12),(1.03,.85,.81)),((0,1.58,-.1),(.80,.57,.68))],accent,.07,.36)
  f(r,'Mammoth head',[((0,1.88,.33),(.66,.66,.57)),((0,1.55,.62),(.42,.29,.28))],main)
  for side in [-1,1]:
   e(r,'Large ear',(side*.65,1.83,.08),(.38,.51,.19),main);e(r,'Ear inset',(side*.71,1.82,.23),(.24,.34,.045),trim)
   line(r,'Curved tusk',[(side*.37,1.52,.67),(side*.70,1.12,.93),(side*.74,1.44,1.08)],.13,ivory)
   for j in range(4):e(r,'Wool locks',(side*.76,.63+j*.31,-.31),(.24,.30,.25),accent)
  line(r,'Curled trunk',[(0,1.66,.79),(0,1.25,.98),(0,1.02,1.18),(0,1.18,1.39)],.18,main)
  for j in range(3):e(r,'Trunk wrinkle',(0,1.33-j*.115,.97+j*.055),(.15,.035,.035),trim)
  eye=(.27,2.00,.76);shoulder=(.87,1.19,0);foot(r,trim,.53)
 elif theme=='desert':
  f(r,'Sphinx lion torso',[((0,.83,-.17),(1.02,.67,.82)),((0,1.24,.16),(.62,.62,.53))],main)
  f(r,'Sphinx face',[((0,1.79,.33),(.67,.61,.55)),((0,1.52,.65),(.39,.26,.30))],accent)
  e(r,'Royal headcloth',(0,2.27,.13),(.72,.27,.60),gold)
  for side in [-1,1]:
   for j in range(4):box(r,'Striped headdress',(side*(.53+j*.04),2.04-j*.22,.16),(.17,.13,.35),trim if j%2 else gold,.06)
   cone(r,'Lion ear',(side*.48,2.48,.03),.13,.34,main,-side*.22)
  line(r,'Curled tail',[(0,.68,-.75),(.08,1.06,-1.15),(.27,1.54,-.88)],.13,main)
  gem(r,'Sun medallion',(0,2.31,.64),(.16,.20,.05),trim)
  e(r,'Lion nose',(0,1.60,.89),(.14,.09,.12),dark)
  eye=(.27,1.98,.77);kind='claw';shoulder=(.86,.87,.20);foot(r,main,.59)
 elif theme=='ocean':
  f(r,'Kraken mantle',[((0,1.55,0),(.91,.96,.76)),((0,.92,0),(.75,.53,.62)),((0,1.27,.44),(.60,.41,.39))],main,.066,.35)
  e(r,'Pearl crown',(0,2.43,0),(.64,.24,.57),gold)
  for j in range(6):
   q=j*pi/3;e(r,'Pearl crown gems',(cos(q)*.49,2.60,sin(q)*.45),(.125,.15,.12),ivory)
  for side in [-1,1]:
   for j in range(3):
    z=-.46+j*.42;line(r,'Trailing tentacle',[(side*.43,.94,z),(side*.73,.43,z-.13),(side*(1.05+j*.10),.16,z+.12)],.185,main)
    for k in range(3):e(r,'Tentacle suction cup',(side*(.61+k*.16),.41-k*.10,z+.17),(.081,.086,.038),accent,10)
  eye=(.32,1.87,.72);kind='tentacle';shoulder=(.77,1.19,0)
 elif theme=='haunted':
  f(r,'Floating robe',[((0,1.48,0),(.71,.96,.62)),((0,.61,0),(.59,.52,.55)),((0,.37,.04),(.38,.25,.35))],accent,.062,.36)
  f(r,'Moon cowl',[((0,2.17,-.12),(.78,.69,.63)),((0,2.64,-.18),(.48,.42,.48))],main)
  e(r,'Shadowed face',(0,2.14,.40),(.55,.48,.28),dark)
  for j in range(7):
   q=j*2*pi/7;e(r,'Robe hem',(cos(q)*.47,.42,sin(q)*.41),(.23,.37,.20),main if j%2 else accent)
  gem(r,'Moon clasp',(0,1.30,.64),(.23,.28,.075),trim)
  eye=(.24,2.21,.66);kind='wing';shoulder=(.63,1.63,0)
 elif theme=='prehistoric':
  f(r,'Tyrant lizard body',[((0,.99,-.22),(.83,.79,.77)),((0,1.46,-.03),(.62,.56,.58))],main)
  f(r,'Rex head',[((0,1.94,.25),(.72,.62,.63)),((0,1.65,.68),(.60,.31,.50)),((0,1.58,.88),(.45,.24,.35))],accent)
  e(r,'Lower jaw',(0,1.37,.79),(.51,.17,.38),main)
  line(r,'Grin',[(-.40,1.48,.96),(0,1.45,1.17),(.40,1.48,.96)],.033,dark)
  for j in range(6):cone(r,'Teeth',((j-2.5)*.14,1.51,1.06),.052,.13,ivory,pi)
  line(r,'Long curled tail',[(0,.84,-.70),(0,.66,-1.24),(.18,.55,-1.72),(.40,.65,-1.98)],.22,main)
  for j in range(5):cone(r,'Dorsal spike',(0,1.83-j*.12,-.38-j*.25),.13,.31,trim)
  for side in [-1,1]:e(r,'Strong hip',(side*.53,.56,.01),(.39,.47,.38),main)
  eye=(.30,2.05,.75);kind='claw';shoulder=(.61,1.20,.30);foot(r,main,.53)
 else:
  box(r,'Astral armoured chassis',(0,1.04,0),(.78,.65,.54),main,.16)
  box(r,'Robot helmet',(0,2.05,0),(.71,.52,.53),accent,.16)
  box(r,'Dark visor',(0,2.06,.55),(.60,.26,.07),dark,.045)
  gem(r,'Power core',(0,1.11,.58),(.30,.32,.09),trim)
  for side in [-1,1]:
   e(r,'Ear receiver',(side*.73,2.05,0),(.17,.24,.21),main)
   line(r,'Antennas',[(side*.36,2.47,0),(side*.51,2.88,-.07)],.045,accent);e(r,'Antenna light',(side*.51,2.88,-.07),(.09,.10,.09),trim)
   for j in range(3):e(r,'Chest indicator',(side*.40,.76+j*.19,.54),(.055,.055,.032),trim,10)
  eye=(.26,2.08,.63);shoulder=(.86,1.39,0);foot(r,main)
 face(r,'Boss',*eye,accent,.91)
 # mouths remain small and expressive, distinct from eyes
 if theme not in ['sky','castle','prehistoric','ice','space']:
  yy=eye[1]-.31;zz=eye[2]+.025;line(r,'Grumpy clay mouth',[(-.17,yy,zz),(0,yy-.04,zz+.025),(.17,yy,zz)],.035,dark)
 arms(r,'Boss',kind,main,trim,*shoulder)
 return r
def enemy(theme,main,accent,trim):
 r=group('Enemy');eye=(.14,.62,.36);style='stub'
 if theme=='forest':
  f(r,'Mushling body',[((0,.39,0),(.36,.41,.31)),((0,.68,0),(.28,.23,.25))],trim,.038,.36)
  e(r,'Mushroom cap',(0,.91,0),(.54,.22,.46),accent)
  for j in range(5):
   q=j*2.4;e(r,'Mushroom spots',(cos(q)*.33,.99,sin(q)*.27),(.08,.027,.07),white,10)
  eye=(.13,.63,.29)
 elif theme=='lava':
  f(r,'Charcoal imp shell',[((0,.38,0),(.36,.38,.30)),((0,.68,0),(.34,.27,.29))],main,.045,.36)
  gem(r,'Flame shard',(0,.90,0),(.16,.35,.13),trim)
  for s in [-1,1]:cone(r,'Lava horn',(s*.28,.85,0),.11,.34,accent,-s*.23)
  gem(r,'Molten belly',(0,.33,.30),(.14,.19,.065),trim);eye=(.13,.65,.30)
 elif theme=='candy':
  box(r,'Paper cup',(0,.32,0),(.35,.26,.32),trim,.09)
  f(r,'Frosting swirl',[((0,.62,0),(.43,.24,.37)),((-.03,.80,0),(.29,.22,.27)),((.10,.96,0),(.18,.15,.17))],main,.042,.34)
  e(r,'Cherry',(0.1,1.11,0),(.09,.10,.09),pink);eye=(.14,.61,.34)
 elif theme=='crystal':
  f(r,'Crystal beetle',[((0,.39,-.05),(.37,.31,.40)),((0,.57,.20),(.27,.25,.28))],main,.046,.35)
  for j in range(4):gem(r,'Mineral spine',((j-1.5)*.16,.79,-.17),(.11,.27,.11),accent if j%2 else trim)
  for s in [-1,1]:
   for j in range(2):line(r,'Insect leg',[(s*.22,.37,-.13+j*.26),(s*.43,.17,-.13+j*.26)],.06,main)
  eye=(.13,.60,.45)
 elif theme=='sky':
  f(r,'Owlet',[((0,.40,0),(.34,.36,.29)),((0,.69,.07),(.34,.30,.30))],accent,.04,.36)
  for s in [-1,1]:cone(r,'Ear feather',(s*.24,.95,0),.085,.24,main,-s*.23)
  e(r,'Beak',(0,.56,.38),(.09,.08,.11),trim);eye=(.14,.73,.34);style='wing'
 elif theme=='castle':
  box(r,'Knight cuirass',(0,.34,0),(.30,.29,.25),main,.09);box(r,'Helmet',(0,.72,0),(.33,.28,.28),main,.10)
  box(r,'Visor plate',(0,.64,.29),(.28,.065,.036),accent,.035);gem(r,'Helmet crest',(0,1.04,0),(.10,.14,.09),trim)
  for j in range(4):box(r,'Visor vent',((j-1.5)*.1,.64,.34),(.018,.048,.015),dark,.01)
  eye=(.13,.76,.30)
 elif theme=='ice':
  f(r,'Snow penguin',[((0,.40,0),(.33,.38,.28)),((0,.70,.06),(.29,.28,.25))],trim,.039,.34)
  e(r,'Snowy chest',(0,.40,.22),(.25,.29,.14),accent);e(r,'Beak',(0,.63,.33),(.095,.07,.11),gold);style='wing';eye=(.12,.76,.29)
 elif theme=='desert':
  f(r,'Scarab shell',[((0,.38,-.07),(.35,.31,.38)),((0,.57,.18),(.27,.24,.25))],main,.042,.36)
  for s in [-1,1]:
   e(r,'Turquoise wing case',(s*.15,.49,-.19),(.19,.24,.33),trim)
   line(r,'Scarab antenna',[(s*.10,.72,.29),(s*.23,.87,.37)],.032,gold)
   for j in range(2):line(r,'Scarab leg',[(s*.23,.31,-.12+j*.23),(s*.42,.14,-.10+j*.23)],.045,main)
  eye=(.12,.61,.37)
 elif theme=='ocean':
  f(r,'Crab shell',[((0,.38,0),(.42,.27,.31)),((0,.55,.05),(.34,.22,.28))],accent,.041,.36)
  for s in [-1,1]:
   for j in range(3):line(r,'Crab foot',[(s*.24,.30,-.15+j*.15),(s*.43,.11,-.16+j*.18)],.045,main)
   line(r,'Eye stalk',[(s*.14,.56,.20),(s*.14,.75,.29)],.05,accent)
  eye=(.14,.76,.31);style='claw'
 elif theme=='haunted':
  f(r,'Ghost mantle',[((0,.56,0),(.35,.44,.31)),((0,.25,0),(.29,.22,.28))],accent,.037,.34)
  for j in range(5):
   q=j*2*pi/5;e(r,'Floating skirt',(cos(q)*.23,.23,sin(q)*.22),(.12,.19,.12),main if j%2 else accent)
  eye=(.13,.65,.29)
 elif theme=='prehistoric':
  f(r,'Hatchling dinosaur',[((0,.38,-.12),(.29,.34,.34)),((0,.72,.10),(.34,.30,.30)),((0,.64,.29),(.26,.17,.23))],main,.040,.36)
  line(r,'Lizard tail',[(0,.35,-.34),(0,.22,-.58),(.13,.28,-.72)],.10,main)
  for j in range(3):cone(r,'Back spike',(0,.67-j*.10,-.14-j*.15),.07,.17,trim)
  eye=(.13,.78,.34)
 else:
  box(r,'Scout bot',(0,.43,0),(.32,.31,.29),main,.09);box(r,'Bot display',(0,.73,.03),(.33,.24,.27),accent,.095)
  box(r,'Face screen',(0,.71,.30),(.28,.15,.04),dark,.03)
  line(r,'Antenna',[(0,.91,0),(.10,1.13,0)],.027,accent);e(r,'Signal light',(.10,1.13,0),(.069,.066,.069),trim)
  eye=(.12,.73,.34)
 face(r,'Enemy',*eye,trim,.53)
 if theme not in ['sky','ice','castle','space']:e(r,'Mouth',(0,eye[1]-.16,eye[2]+.015),(.08,.028,.019),dark,12)
 for side,tag in [(-1,'L'),(1,'R')]:
  pivot=group('EnemyArm'+tag,(side*.30,.43,0),r)
  if style=='wing':e(pivot,'Wing',(side*.43,.40,0),(.25,.13,.07),main)
  elif style=='claw':
   e(pivot,'Crab claw',(side*.47,.46,.06),(.21,.15,.14),accent)
   for j in range(2):e(pivot,'Pincer',(side*.56,.48+j*.10,.18),(.09,.12,.055),accent)
  else:e(pivot,'Arm',(side*.38,.34,.03),(.14,.21,.13),main)
  e(r,'Boot',(side*.18,.095,.12),(.15,.10,.19),trim)
 return r
def landmark(theme,main,accent,trim):
 r=group('Landmark')
 def door(z=.55,y=.34):
  e(r,'Arched trim',(0,y,z),(.24,.29,.06),accent);e(r,'Doorway',(0,y,z+.04),(.18,.24,.045),dark)
  for i in range(-2,3):box(r,'Wooden planks',(i*.058,y-.03,z+.085),(.021,.17,.013),wood,.012)
 def window(x,y,z):
  e(r,'Window molding',(x,y,z),(.15,.15,.039),trim);e(r,'Window',(x,y,z+.03),(.11,.11,.028),main)
  box(r,'Cross bar',(x,y,z+.06),(.012,.11,.013),ivory,.01);box(r,'Cross bar',(x,y,z+.06),(.11,.012,.013),ivory,.01)
 e(r,'Miniature base',(0,.06,0),(.98,.11,.82),main)
 if theme=='forest':
  line(r,'Gnarled trunk',[(0,.1,0),(-.13,.83,0),(.10,1.65,-.02)],.24,wood)
  for i in range(3):
   q=i*2*pi/3;line(r,'Branch',[(0,.9,0),(cos(q)*.58,1.45,sin(q)*.50)],.12,wood)
  f(r,'Tree canopies',[((0,1.90,0),(.67,.57,.62)),((-.51,1.69,.10),(.49,.44,.46)),((.49,1.81,-.10),(.45,.43,.47))],main,.067,.32)
  box(r,'Treehouse',(.03,.81,.44),(.47,.39,.30),trim,.13);e(r,'Roof',(.03,1.26,.43),(.57,.22,.36),accent)
  window(.21,.83,.75);line(r,'Rope ladder',[(-.28,.04,.67),(-.28,.72,.81)],.027,wood);line(r,'Rope ladder',[(.00,.04,.67),(.00,.72,.81)],.027,wood)
  for j in range(5):box(r,'Rungs',(-.14,.13+j*.13,.70+j*.022),(.16,.032,.027),trim,.02)
 elif theme=='lava':
  box(r,'Forge',(0,.62,0),(.65,.57,.52),main,.13);e(r,'Furnace arch',(0,.49,.53),(.33,.35,.07),accent);e(r,'Fire glow',(0,.44,.59),(.25,.26,.04),trim)
  box(r,'Chimney',(.39,1.37,-.12),(.23,.67,.23),main,.09);box(r,'Chimney rim',(.39,2.04,-.12),(.30,.10,.29),accent,.045)
  for j in range(3):e(r,'Molten spill',(-.23+j*.21,.17,.63),(.13,.04,.18),trim)
 elif theme=='candy':
  box(r,'Sweet cart',(0,.41,0),(.68,.29,.42),trim,.13)
  for side in [-1,1]:
   e(r,'Chocolate wheel',(side*.51,.22,.43),(.20,.20,.065),wood)
   for z in [-.29,.29]:line(r,'Candy pole',[(side*.52,.6,z),(side*.52,1.25,z)],.047,accent)
  for j in range(5):box(r,'Striped canopy',((j-2)*.25,1.28,0),(.14,.08,.49),main if j%2 else ivory,.045)
  for j in range(5):e(r,'Candy jars',((j-2)*.22,.77,.22),(.09,.16,.09),accent if j%2 else main)
 elif theme=='crystal':
  for s in [-1,1]:
   for j in range(3):gem(r,'Crystal column',(s*(.49+j*.07),.63+j*.25,.04),(.19,.56,.20),trim if j%2 else accent,-s*.15)
  line(r,'Arch vein',[(-.48,1.33,0),(0,1.82,0),(.48,1.33,0)],.13,main);gem(r,'Suspended prism',(0,1.27,.05),(.22,.38,.22),accent)
 elif theme=='sky':
  box(r,'Cloud station',(0,.53,0),(.53,.47,.44),ivory,.13);e(r,'Cloud roof',(0,1.13,0),(.61,.20,.53),main)
  for i in range(4):e(r,'Cloud bank',((i-1.5)*.34,.13,.22),(.30,.19,.28),accent)
  window(0,.76,.45);line(r,'Flag pole',[(.28,1.13,0),(.28,1.90,0)],.035,wood);box(r,'Pennant',(.52,1.79,0),(.21,.12,.04),trim,.04)
 elif theme=='castle':
  box(r,'Gatehouse',(0,.73,0),(.68,.68,.48),accent,.14);door(.50,.49)
  for side in [-1,1]:
   box(r,'Tall turret',(side*.64,1.0,0),(.27,.92,.32),main,.11);cone(r,'Turret roof',(side*.64,2.10,0),.38,.55,trim);window(side*.64,1.31,.32)
  for j in range(4):box(r,'Crenellation',((j-1.5)*.30,1.49,0),(.11,.16,.25),accent,.04)
  window(0,1.05,.49)
 elif theme=='ice':
  box(r,'Log cabin',(0,.54,0),(.63,.48,.51),wood,.12)
  for j in range(4):box(r,'Log courses',(0,.23+j*.19,.52),(.62,.065,.052),trim,.035)
  box(r,'Snow roof',(0,1.07,0),(.78,.18,.64),accent,.13);box(r,'Chimney',(.35,1.30,-.19),(.14,.32,.15),main,.065);door(.54,.30);window(.36,.68,.55)
 elif theme=='desert':
  for s in [-1,1]:
   box(r,'Temple pillar',(s*.59,.74,0),(.18,.68,.19),accent,.055)
   for j in range(4):box(r,'Incised markings',(s*.59,.29+j*.23,.20),(.10,.025,.014),trim,.012)
  box(r,'Lintel',(0,1.46,0),(.85,.12,.28),main,.055);gem(r,'Sun symbol',(0,1.77,0),(.23,.25,.19),gold)
  box(r,'Temple steps',(0,.12,.36),(.72,.10,.29),accent,.04)
 elif theme=='ocean':
  for s in [-1,1]:
   line(r,'Coral arch',[(s*.74,.12,0),(s*.52,.90,0),(s*.20,1.45,.02)],.17,accent)
   for j in range(3):line(r,'Branch coral',[(s*.57,.47+j*.25,0),(s*(.81+j*.04),.70+j*.27,.14)],.075,main)
  e(r,'Shell pedestal',(0,.23,.27),(.39,.13,.31),trim);e(r,'Giant pearl',(0,.49,.27),(.20,.20,.20),ivory)
 elif theme=='haunted':
  box(r,'Crooked belfry',(0,.70,0),(.42,.67,.40),main,.12)
  cone(r,'Warped tower roof',(-.12,1.72,0),.57,.80,accent,.18)
  e(r,'Clock face',(0,1.16,.42),(.17,.17,.045),trim)
  line(r,'Clock hands',[(0,1.16,.47),(0,1.28,.47)],.017,dark);line(r,'Clock hands',[(0,1.16,.47),(.10,1.13,.47)],.017,dark)
  door(.42,.35)
 elif theme=='prehistoric':
  for s in [-1,1]:
   line(r,'Fossil rib arch',[(s*.76,.11,0),(s*.53,.9,0),(s*.17,1.48,0)],.14,ivory)
   for j in range(3):e(r,'Fossil segments',(s*(.66-j*.19),.45+j*.32,.03),(.17,.15,.14),trim)
  e(r,'Fossil rock',(0,.23,.28),(.43,.19,.33),main)
  for j in range(3):e(r,'Amber eggs',((j-1)*.29,.33,-.32),(.13,.18,.13),trim)
 else:
  box(r,'Landing station',(0,.41,0),(.66,.32,.50),main,.14);e(r,'Viewing dome',(0,.85,-.08),(.49,.31,.41),accent)
  for s in [-1,1]:
   box(r,'Solar array',(s*.80,.46,0),(.24,.045,.43),trim,.035)
   for j in range(3):box(r,'Solar cell',(s*.80,.51,-.25+j*.25),(.20,.017,.085),accent,.008)
  line(r,'Communications mast',[(0,.97,0),(0,1.55,0)],.045,main);e(r,'Relay dish',(0,1.58,0),(.35,.09,.31),trim)
 return r
for theme,values in colors.items():
 clear()
 main=M(theme+' pigment',values[0]);accent=M(theme+' accent',values[1]);trim=M(theme+' trim',values[2])
 boss(theme,main,accent,trim);enemy(theme,main,accent,trim);landmark(theme,main,accent,trim)
 export('biome-'+theme)
