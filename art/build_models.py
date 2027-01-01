"""Original Claytopia Blender asset workshop. Run: blender -b -t 2 --python art/build_models.py
Coordinates below are game-space (X right, Y up, Z forward).
All models are authored here; no external models or textures."""
import bpy, math, os, random, sys
from mathutils import Vector
from math import sin,cos,pi
ROOT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'public','models')
os.makedirs(ROOT,exist_ok=True)
random.seed(22)
actor=sys.argv[sys.argv.index('--actor')+1] if '--actor' in sys.argv else 'pip'
exec(open(os.path.join(os.path.dirname(__file__),'hero_shapes.py')).read())
def v(p): return (p[0],-p[2],p[1])
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,color):
 m=bpy.data.materials.get(name)
 if m: return m
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=.83
 return m
def active(o):
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def ell(name,p,s,m,detail=16):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=detail,ring_count=max(8,detail//2),location=v(p))
 o=bpy.context.object;o.name=name;o.scale=v((s[0],s[1],-s[2]));bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for i,vert in enumerate(o.data.vertices):
  x,y,z=vert.co; d=1+.020*sin(14*x+8*y)*cos(16*z-5*y)+.009*sin(37*z+18*x);vert.co*=d
 for poly in o.data.polygons: poly.use_smooth=True
 o.data.materials.append(m);return o
def rounded(name,p,s,m,bevel=.08):
 bpy.ops.mesh.primitive_cube_add(size=2,location=v(p));o=bpy.context.object;o.name=name;o.scale=(s[0],s[2],s[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 mod=o.modifiers.new('Hand rounded edges','BEVEL');mod.width=bevel;mod.segments=3;bpy.ops.object.modifier_apply(modifier=mod.name)
 o.data.materials.append(m)
 for poly in o.data.polygons: poly.use_smooth=True
 return o
def rope(name,pts,r,m):
 curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=8;curve.bevel_depth=r;curve.bevel_resolution=2
 sp=curve.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for i,(b,p) in enumerate(zip(sp.bezier_points,pts)):b.co=v(p);b.handle_left_type='AUTO';b.handle_right_type='AUTO';b.radius=1-.1*i/max(1,len(pts)-1)
 o=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(o);active(o);o.data.materials.append(m);bpy.ops.object.convert(target='MESH')
 return bpy.context.object
def fuse(name,parts,m,voxel=.032,ratio=.45):
 obs=[ell(name,p,s,m,24) for p,s in parts];active(obs[0])
 for o in obs:o.select_set(True)
 bpy.ops.object.join();o=bpy.context.object;o.name=name
 mod=o.modifiers.new('Clay sculpt fusion','REMESH');mod.mode='VOXEL';mod.voxel_size=voxel;mod.use_smooth_shade=True;bpy.ops.object.modifier_apply(modifier=mod.name)
 sm=o.modifiers.new('Finger smoothed surface','SMOOTH');sm.factor=.65;sm.iterations=3;bpy.ops.object.modifier_apply(modifier=sm.name)
 dec=o.modifiers.new('Mobile retopology','DECIMATE');dec.ratio=ratio;bpy.ops.object.modifier_apply(modifier=dec.name)
 for poly in o.data.polygons:poly.use_smooth=True
 return o
def consolidate():
 # One mesh per material (or per rig/material). This keeps runtime draw calls low.
 groups={}
 for o in list(bpy.context.scene.objects):
  if o.type=='MESH' and len(o.data.materials)==1:
   groups.setdefault((o.parent.name if o.parent else '',o.data.materials[0].name),[]).append(o)
 for (parent,material),obs in groups.items():
  if len(obs)<2:continue
  active(obs[0])
  for o in obs:o.select_set(True)
  bpy.ops.object.join()
  bpy.context.object.name=material
def export(name):
 consolidate()
 path=os.path.join(ROOT,name+'.glb')
 bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='ACTIONS',export_apply=True,export_texcoords=False,export_normals=True)
 print('ASSET',name,os.path.getsize(path),flush=True)
# Palette is intentionally warm and matte.
skin=mat('HeroSkin',(0.78,.46,.25));coat=mat('HeroCoat',(.035,.34,.28));pants=mat('Denim',(.12,.24,.29));leather=mat('Leather',(.31,.12,.052));gold=mat('Gold',(.92,.55,.10));ivory=mat('Ivory',(.91,.80,.63));dark=mat('Dark',(.035,.022,.018));blush=mat('Blush',(.75,.19,.14));hair=mat('Hair',(.22,.09,.032));white=mat('EyeWhite',(.95,.88,.74));iris=mat('Iris',(.21,.11,.045))
clear()
bones={'Root':((0,.05,0),(0,.43,0),None),'Spine':((0,.43,0),(0,1.01,0),'Root'),'Head':((0,1.01,0),(0,1.65,0),'Spine'),'Eyes':((0,1.415,.44),(0,1.55,.44),'Head')}
for side,tag in [(-1,'L'),(1,'R')]:
 bones.update({f'Arm{tag}':((side*.35,.91,0),(side*.43,.69,0),'Spine'),f'Forearm{tag}':((side*.43,.69,0),(side*.46,.46,.045),f'Arm{tag}'),f'Hand{tag}':((side*.46,.46,.045),(side*.46,.35,.045),f'Forearm{tag}'),f'Thigh{tag}':((side*.185,.44,0),(side*.185,.26,0),'Root'),f'Shin{tag}':((side*.185,.26,0),(side*.185,.08,.035),f'Thigh{tag}'),f'Foot{tag}':((side*.185,.08,.035),(side*.185,.06,.24),f'Shin{tag}')})
bones={n:(reshape(h,n),reshape(t,n),pa) for n,(h,t,pa) in bones.items()}
bones['Lip']=((0,1.168,.418),(0,1.235,.418),'Head')
for side,tag in [(-1,'L'),(1,'R')]:
 bones['Brow'+tag]=((side*.175,1.566,.41),(side*.175,1.62,.41),'Head')
bones[feature]=((0,.48,-.24),(0,.45,-.65),'Spine') if actor=='dragon' else ((0,1.52,-.38),(0,1.72,-.38),'Head')
arm=bpy.data.armatures.new(actor+' skeleton');rig=bpy.data.objects.new(actor.title()+'Rig',arm);bpy.context.collection.objects.link(rig);active(rig);bpy.ops.object.mode_set(mode='EDIT')
for n,(h,t,pa) in bones.items():
 b=arm.edit_bones.new(n);b.head=v(h);b.tail=v(t)
 if pa:b.parent=arm.edit_bones[pa]
bpy.ops.object.mode_set(mode='OBJECT')
def bind(o,bone):
 if actor!='pip':
  bpy.context.view_layer.update()
  world=o.matrix_world.copy();inv=world.inverted()
  for vert in o.data.vertices:
   x,z,y=world@vert.co
   vert.co=inv@Vector(v(reshape((x,y,-z),bone)))
 vg=o.vertex_groups.new(name=bone);vg.add(list(range(len(o.data.vertices))),1,'REPLACE');o.parent=rig
 mod=o.modifiers.new('Skeleton','ARMATURE');mod.object=rig
 return o
def e(b,n,p,s,m,detail=16):return bind(ell(n,p,s,m,detail),b)
def f(b,n,parts,m,voxel=.032,ratio=.45):return bind(fuse(n,parts,m,voxel,ratio),b)
def r(b,n,pts,radius,m):return bind(rope(n,pts,radius,m),b)
f('Spine','Tailored overalls',[((0,.68,0),(.39,.36,.29)),((0,.88,0),(.32,.23,.26)),((0,.45,0),(.31,.16,.25))],coat,.027,.4)
f('Head','Cheeks nose and ears',[((0,1.40,-.015),(.465,.405,.425)),((0,1.23,.04),(.38,.26,.36)),((-.25,1.26,.19),(.19,.20,.24)),((.25,1.26,.19),(.19,.20,.24)),((-.45,1.33,0),(.125,.16,.13)),((.45,1.33,0),(.125,.16,.13)),((0,1.285,.407),(.12,.096,.112))],skin,.023,.5)
for side,tag in [(-1,'L'),(1,'R')]:
 e('Head','Ear inset',(side*.48,1.34,.082),(.065,.086,.042),blush)
 e('Eyes','Eye white',(side*.174,1.415,.39),(.11,.132,.067),white)
 e('Eyes','Hazel iris',(side*.166,1.413,.454),(.074,.096,.032),iris)
 e('Eyes','Pupil',(side*.166,1.413,.481),(.052,.073,.017),dark)
 e('Eyes','Eye catchlight',(side*.166-.025,1.445,.496),(.023,.027,.009),white)
 e('Head','Rosy cheek',(side*.313,1.265,.38),(.096,.046,.024),blush)
 r('Brow'+tag,'Sculpted eyebrow',[(side*.28,1.55,.385),(side*.17,1.573,.410),(side*.075,1.55,.388)],.029,hair)
 for j in range(3):e('Head','Freckle',(side*(.24+j*.032),1.295+(j%2)*.025,.418-j*.011),(.012,.012,.007),hair,10)
 f('Arm'+tag,'Rounded sleeve',[((side*.376,.82,0),(.149,.16,.138)),((side*.417,.725,0),(.125,.115,.115))],coat,.022,.45)
 f('Forearm'+tag,'Sleeve cuff',[((side*.43,.625,0),(.124,.112,.116)),((side*.45,.56,.01),(.121,.06,.117))],coat,.021,.43)
 e('Forearm'+tag,'Cuff seam',(side*.45,.55,.015),(.122,.035,.124),ivory)
 f('Hand'+tag,'Thumb and mitten',[((side*.46,.455,.015),(.116,.125,.112)),((side*.51,.47,.08),(.068,.079,.070)),((side*.46,.41,.06),(.09,.060,.08))],skin,.018,.45)
 f('Thigh'+tag,'Trouser thigh',[((side*.185,.37,0),(.139,.135,.14)),((side*.185,.30,0),(.125,.105,.125))],pants,.023,.4)
 e('Shin'+tag,'Trouser ankle',(side*.185,.20,.01),(.122,.12,.12),pants)
 f('Foot'+tag,'Boot sculpt',[((side*.185,.11,.035),(.15,.13,.15)),((side*.185,.068,.14),(.165,.085,.20))],leather,.018,.45)
 e('Foot'+tag,'Boot rubber sole',(side*.185,.012,.135),(.163,.026,.20),dark)
 for j in range(3):e('Foot'+tag,'Boot lace',(side*.185,.13-j*.008,.095+j*.05),(.082,.017,.018),ivory)
 e('Spine','Brass button',(side*.13,.88,.265),(.049,.05,.026),gold)
 r('Spine','Overall strap',[(side*.16,1.0,.20),(side*.13,.89,.28),(side*.16,.70,.282)],.038,leather)
 for j in range(5):e('Spine','Stitch',(side*.23,.50+j*.047,.247),(.013,.019,.013),ivory,10)
e('Lip','Mouth',(0,1.166,.415),(.079,.018,.022),dark)
if actor=='pip':
 e(feature,'Cowlick',(.13,1.548,-.371),(.135,.135,.124),hair)
elif actor=='mage':
 for j in range(6):e(feature,'Plait',(.277+.034*(-1)**j,1.53-j*.105,-.365),(.108,.102,.1),hair if j<5 else gold)
elif actor=='ninja':
 for side in [-1,1]:e(feature,'Head tie',(side*.192,1.42,-.46),(.253,.063,.08),blush).rotation_euler.y=.4*side
elif actor=='robot':
 for side,tag in [(-1,'L'),(1,'R')]:
  e('Forearm'+tag,'Servo ring',(side*.449,.594,.012),(.147,.073,.146),gold)
  e('Shin'+tag,'Knee plate',(side*.185,.25,.097),(.133,.119,.072),ivory)
 e(feature,'Signal dial',(0,1.515,-.477),(.125,.115,.06),gold)
elif actor=='dragon':
 for j in range(6):
  e(feature,'Tail segment',(0,.457+j*j*.009,-.294-j*.104),(.132-j*.012,.123-j*.012,.155-j*.009),skin)
  e(feature,'Tail fin',(0,.564+j*j*.009,-.294-j*.104),(.034,.073,.066),gold)
elif actor=='titan':
 for side,tag in [(-1,'L'),(1,'R')]:
  for j in range(3):e('Forearm'+tag,'Rock bracer',(side*.532,.671-.055*j,.038),(.093,.063,.136),leather)
 for i in [-1,0,1]:e(feature,'Crag',(i*.161,1.57,-.432),(.112,.141,.124),skin)
e('Spine','Front pocket',(0,.59,.273),(.188,.12,.043),coat)
r('Spine','Pocket hem',[(-.16,.64,.305),(0,.632,.325),(.16,.64,.305)],.013,ivory)
for i in range(8):e('Head','Hair curl',(cos(i*pi/4)*.39,1.58,sin(i*pi/4)*.34),(.13,.10,.13),hair)
# Armature actions: explicit authored contacts, passing, jump, anticipation, hit and recovery.
def action(name,frames,pose):
 a=bpy.data.actions.new(name);rig.animation_data_create();rig.animation_data.action=a
 for frame,phase in frames:
  for pb in rig.pose.bones:
   pb.rotation_mode='XYZ';pb.rotation_euler=(0,0,0);pb.location=(0,0,0);pb.scale=(1,1,1)
  pose(phase)
  strength={'pip':.07,'mage':.15,'ninja':.19,'robot':.035,'dragon':.32,'titan':.055}[actor]
  rot(feature,.3*strength*sin(2*pi*phase),0,strength*sin(2*pi*phase))
  for pb in rig.pose.bones:
   pb.keyframe_insert('rotation_euler',frame=frame,group=pb.name);pb.keyframe_insert('location',frame=frame,group=pb.name);pb.keyframe_insert('scale',frame=frame,group=pb.name)
 a.use_fake_user=True
 rig.animation_data.action=None
def rot(n,x=0,y=0,z=0):rig.pose.bones[n].rotation_euler=(x,y,z)
def idle(t):
 rot('Spine',.035*sin(t*2*pi),0,.025*sin(t*2*pi));rot('Head',.025*sin(t*2*pi),0,-.045*sin(t*2*pi));rot('ArmL',0,0,-.11);rot('ArmR',0,0,.11)
def run(t):
 q=2*pi*t
 for tag,s in [('L',1),('R',-1)]:
  rot('Thigh'+tag,s*.69*sin(q));rot('Shin'+tag,.65*max(0,s*cos(q)));rot('Arm'+tag,-s*.65*sin(q),0,s*-.08);rot('Forearm'+tag,-.3-.28*max(0,s*sin(q)))
 rot('Spine',-.08,0,.065*sin(q));rot('Head',.05,0,-.045*sin(q));rig.pose.bones['Root'].location.y=.025*abs(sin(q))
def jump(t):
 for tag,s in [('L',1),('R',-1)]:
  rot('Thigh'+tag,-.33+.12*s);rot('Shin'+tag,.68);rot('Arm'+tag,-.56,0,s*-.26);rot('Forearm'+tag,-.38)
 rot('Spine',-.1);rot('Head',.11)
def block(t):
 rot('ThighL',-.2);rot('ThighR',-.2);rot('ShinL',.35);rot('ShinR',.35);rot('ArmL',-1.12,0,-.32);rot('ArmR',-1.12,0,.32);rot('ForearmL',-.7);rot('ForearmR',-.7);rot('Spine',.14)
def attack(t):
 w=sin(pi*t);rot('Spine',-.1,w*.44,-.08*w);rot('ArmR',-.35-1.2*w,0,.1-w*.92);rot('ForearmR',-.24-.7*w);rot('ArmL',.3*w,0,-.3)
def dodge(t):
 w=sin(pi*t);rot('Spine',.72*w);rot('ThighL',.5*w);rot('ThighR',.54*w);rot('ShinL',.65*w);rot('ShinR',.65*w);rot('ArmL',.35*w);rot('ArmR',.35*w)
def idle_blink(t):
 idle(t);rig.pose.bones['Eyes'].scale.y=.08 if abs(t-.72)<.025 else 1
def stride(t,amp,lean,knee):
 q=2*pi*t
 for tag,side in [('L',1),('R',-1)]:
  w=side*sin(q);lift=max(0,side*cos(q))
  rot('Thigh'+tag,amp*w);rot('Shin'+tag,knee*lift);rot('Foot'+tag,-.18*lift)
  rot('Arm'+tag,-amp*w*.85,0,-side*.13);rot('Forearm'+tag,-.24-.25*lift)
 rot('Spine',lean,0,.045*sin(q));rot('Head',-lean*.45)
 rig.pose.bones['Root'].location.y=.025*abs(sin(q))
def walk(t):stride(t,.43,-.035,.46)
def sprint(t):stride(t,.84,-.23,.95)
def sneak(t):stride(t,.45,-.28,.58)
def climb(t):
 q=t*2*pi
 for tag,side in [('L',1),('R',-1)]:
  w=side*sin(q);rot('Arm'+tag,-2.15+.65*w,0,-side*.28);rot('Forearm'+tag,-.35-.45*max(0,-w))
  rot('Thigh'+tag,-.65-.45*w);rot('Shin'+tag,.8+.4*w)
 rot('Spine',-.13);rot('Head',-.12)
def swim(t):
 q=t*2*pi
 for tag,side in [('L',1),('R',-1)]:
  w=side*sin(q);rot('Arm'+tag,-1.45+.8*w,0,-side*(.36+.22*cos(q)));rot('Forearm'+tag,-.48-.32*w)
  rot('Thigh'+tag,.29*w);rot('Shin'+tag,.3+.22*w)
 rot('Spine',-.45);rot('Head',.22)
def fall(t):
 jump(t);rot('ArmL',-.87,0,-.65);rot('ArmR',-.87,0,.65);rot('Spine',.17)
def land(t):
 w=sin(pi*t);rot('ThighL',-.48*w);rot('ThighR',-.48*w);rot('ShinL',.85*w);rot('ShinR',.85*w);rot('Spine',-.22*w)
def slash2(t):
 w=sin(pi*t);rot('Spine',-.12,w*-.71,.10*w);rot('ArmR',-.82-1.02*w,0,.78-1.45*w);rot('ForearmR',-.54*w);rot('ArmL',-.4*w,0,-.28)
def heavy(t):
 w=sin(pi*t);rot('Spine',-.23*w,0,.10*w);rot('ArmR',-2.75*w,0,.12);rot('ForearmR',-.6*w);rot('ArmL',-1.4*w,0,-.42);rot('ThighL',-.25*w);rot('ShinL',.4*w)
def skill(t):
 w=sin(pi*t);rot('Spine',-.18*w,.65*sin(2*pi*t));rot('ArmR',-1.8*w,0,.24-.8*w);rot('ArmL',-1.3*w,0,-.65*w);rot('ForearmR',-.45*w)
def hit(t):
 w=sin(pi*t);rot('Spine',.32*w,0,.12*w);rot('Head',.24*w);rot('ArmR',.45*w,0,.35*w);rot('ArmL',.45*w,0,-.35*w)
def cycle(n,fn,length):
 action(n,[(1+round(length*i/8),i/8) for i in range(9)],fn)
cycle('Walk',walk,28);cycle('Sprint',sprint,14);cycle('Sneak',sneak,32);cycle('Climb',climb,30);cycle('Swim',swim,32)
cycle('Fall',fall,16);cycle('Land',land,12);cycle('Attack2',slash2,18);cycle('Heavy',heavy,24);cycle('Skill',skill,25);cycle('Hit',hit,12)
action('Idle',[(1,0),(16,.25),(37,.60),(42,.69),(44,.72),(46,.76),(61,1)],idle_blink)
action('Run',[(1,0),(5,.25),(9,.5),(13,.75),(17,1)],run)
action('Jump',[(1,0),(12,.5),(24,1)],jump)
action('Block',[(1,0),(24,1)],block)
action('Attack',[(1,0),(5,.25),(10,.62),(18,1)],attack)
action('Dodge',[(1,0),(6,.5),(12,1)],dodge)
bpy.context.scene.render.fps=30
export(actor+'-rig')
if '--hero-only' in sys.argv: raise SystemExit(0)
# World landmark assets. All shapes have modelled surfaces, palette and independent silhouettes.
def M(n,c):return mat(n,c)
wood=M('Bark',(.24,.10,.046));leaf=M('Moss green',(.12,.32,.075));lightleaf=M('Leaf lime',(.34,.54,.12));red=M('Terra red',(.66,.16,.062));cream=M('Clay cream',(.76,.54,.30));stone=M('Sandstone',(.48,.28,.14));grey=M('Basalt',(.12,.105,.13));pink=M('Candy pink',(.79,.22,.36));blue=M('Ocean blue',(.075,.42,.51));purple=M('Amethyst',(.34,.19,.52));ice=M('Snow',(.73,.85,.89));amber=M('Amber',(.9,.40,.06));mint=M('Mint',(.19,.64,.46))
def door(z=.55,y=.39):
 ell('Door trim',(0,y,z),(.25,.33,.07),wood);ell('Arched door',(0,y,z+.05),(.19,.28,.055),dark)
 for k in range(-2,3):rounded('Pressed plank',(k*.063,y-.02,z+.106),(.022,.20,.012),stone,.013)
 ell('Handle',(.09,y,z+.137),(.035,.035,.022),gold,10)
def window(p):
 x,y,z=p;ell('Window frame',p,(.16,.16,.05),wood);ell('Blue glass',(x,y,z+.04),(.12,.12,.026),blue);rounded('Cross beam',(x,y,z+.07),(.014,.12,.018),cream,.012);rounded('Cross beam',(x,y,z+.07),(.12,.014,.018),cream,.012)
def gem(p,s,m,tilt=0):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=v(p));o=bpy.context.object;o.name='Faceted hand cut crystal';o.scale=(s[0],s[2],s[1]);o.rotation_euler[1]=tilt;o.data.materials.append(m);return o
def base(m=stone):ell('Pressed ground',(0,.08,0),(1.03,.16,.89),m)
for theme in ['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space']:
 clear();base(leaf if theme in ['forest','prehistoric'] else grey if theme in ['lava','space','haunted'] else cream)
 if theme=='forest':
  fuse('Cottage stem',[((0,.55,0),(.48,.57,.47)),((-.06,.91,0),(.36,.43,.36))],cream,.04,.40)
  fuse('Asymmetric mushroom roof',[((0,1.22,0),(.89,.39,.83)),((.5,1.21,.08),(.45,.25,.35)),((-.43,1.2,-.1),(.42,.25,.38)),((.05,1.4,0),(.50,.21,.48))],red,.045,.4)
  for i in range(12):
   a=i*2.399;ell('Cap spots',(cos(a)*(.26+.34*(i%3)/2),1.48-.06*(i%3),sin(a)*(.26+.33*(i%3)/2)),(.10,.025,.08),ivory,12)
  door(.43);window((-.31,.82,.32));window((.31,.82,.32));rounded('Front doorstep',(0,.13,.68),(.29,.047,.16),stone,.04)
  rope('Twisted branch',[(-.79,.1,.05),(-.91,.52,.05),(-.81,1.03,.03),(-.86,1.6,0)],.16,wood)
  fuse('Orchard canopy',[((-.86,1.65,0),(.52,.53,.48)),((-1.13,1.45,.14),(.27,.32,.27)),((-.66,1.75,-.08),(.32,.36,.32))],leaf,.05,.4)
  for i in range(5):ell('Apples',(-.92+.26*sin(i*2),1.39+.13*cos(i),.3),(.07,.08,.07),red,10)
 elif theme=='lava':
  fuse('Volcano',[((0,.4,0),(.85,.5,.73)),((.09,.92,0),(.63,.65,.57)),((-.07,1.39,0),(.34,.42,.38))],grey,.06,.4)
  ell('Molten crater',(-.05,1.78,0),(.27,.08,.27),amber)
  for i in range(5):
   a=i*2*pi/5;rope('Lava trickle',[(cos(a)*.24,1.74,sin(a)*.24),(cos(a+.2)*.38,1.18,sin(a+.2)*.38),(cos(a-.12)*.61,.61,sin(a-.12)*.57),(cos(a)*.85,.20,sin(a)*.72)],.061,red)
  for i in range(5):gem((cos(i*2)*.79,.30,sin(i*2)*.78),(.16,.25,.14),amber)
 elif theme=='candy':
  rounded('Cake wrapper',(0,.43,0),(.63,.36,.55),stone,.15)
  for i in range(14):
   a=i*pi/7;rope('Wrapper pleat',[(cos(a)*.55,.12,sin(a)*.46),(cos(a)*.65,.43,sin(a)*.55),(cos(a)*.60,.75,sin(a)*.52)],.038,cream)
  fuse('Frosting',[((0,.84,0),(.77,.31,.69)),((0,1.10,0),(.58,.29,.54)),((.14,1.35,0),(.40,.24,.35)),((.23,1.53,-.03),(.24,.20,.23))],pink,.045,.4)
  ell('Cherry',(.23,1.77,0),(.17,.17,.16),red);rope('Cherry stalk',[(.24,1.83,0),(.28,1.96,-.01),(.37,2.00,0)],.025,wood)
  door(.55,.38)
  for i in range(12):
   a=i*2.4;ell('Sugar beads',(cos(a)*.58,1.04+.12*sin(i),sin(a)*.50),(.07,.055,.045),mint if i%2 else ivory,12)
 elif theme=='crystal':
  for i in range(7):
   a=i*2.399;gem((cos(a)*.44,.78+(i%3)*.18,sin(a)*.39),(.24,.69+(i%3)*.14,.23),purple if i%2 else mint,sin(a)*.4)
  gem((0,1.45,0),(.28,1.22,.27),blue)
  for i in range(8):ell('Mineral nodules',(cos(i*2.4)*.77,.19,sin(i*2.4)*.67),(.14,.12,.13),purple)
 elif theme=='sky':
  fuse('Cloud bank',[((-.55,.31,0),(.54,.32,.47)),((0,.43,0),(.65,.43,.58)),((.59,.30,0),(.50,.29,.45))],ice,.055,.4)
  rounded('Windmill tower',(0,.95,0),(.40,.63,.38),cream,.16);ell('Windmill roof',(0,1.61,0),(.55,.22,.49),blue);door(.39,.63)
  for i in range(4):
   a=i*pi/2;rope('Sail spar',[(0,1.29,.48),(cos(a)*.94,1.29+sin(a)*.94,.48)],.045,wood)
   o=rounded('Canvas sail',(cos(a)*.65,1.29+sin(a)*.65,.50),(.28,.11,.04),ivory,.025);o.rotation_euler[1]=-a
  ell('Sail hub',(0,1.29,.56),(.14,.14,.06),gold)
 elif theme=='castle':
  rounded('Round citadel',(0,.84,0),(.66,.76,.59),stone,.20)
  for j in range(4):
   for i in range(7):
    a=i*2*pi/7+j*.22; o=rounded('Masonry',(cos(a)*.60,.30+j*.32,sin(a)*.55),(.21,.13,.07),cream if (i+j)%3==0 else stone,.045);o.rotation_euler[2]=a+pi/2
  for i in range(6):
   a=i*pi/3; rounded('Battlement',(cos(a)*.62,1.73,sin(a)*.54),(.16,.24,.16),stone,.05)
  door(.58,.38);window((0,1.25,.6));rope('Flagpole',[(0,1.62,0),(0,2.21,0)],.035,wood);rounded('Banner',(.22,2.09,0),(.22,.13,.045),red,.045)
 elif theme=='ice':
  fuse('Snow dome',[((0,.57,0),(.86,.65,.77)),((0,.37,.58),(.38,.40,.36))],ice,.045,.4)
  ell('Igloo tunnel',(0,.35,.86),(.25,.27,.08),grey)
  for i in range(4):
   for j in range(9):
    a=j*2*pi/9+i*.33; rr=.78-i*.16;ell('Snow bricks',(cos(a)*rr,.21+i*.23,sin(a)*rr*.93),(.21,.10,.19),ice if j%2 else cream,12)
  for i in range(3):gem((-.72+i*.16,.44,-.43),(.19,.61,.20),blue,.16*i)
 elif theme=='desert':
  for i in range(5):rounded('Carved temple tier',(0,.23+i*.245,0),(.92-i*.147,.17,.79-i*.12),stone if i%2 else cream,.075)
  gem((0,1.52,0),(.29,.37,.29),gold);door(.75,.34)
  for s in [-1,1]:
   rounded('Pillar',(s*.87,.65,.47),(.14,.53,.15),cream,.03);rounded('Capital',(s*.87,1.19,.47),(.22,.11,.21),stone,.04)
   for i in range(4):rounded('Engraving',(s*.87,.38+i*.18,.645),(.071,.024,.013),gold,.011)
 elif theme=='ocean':
  for i in range(6):
   a=i*2.4;x,z=cos(a)*.46,sin(a)*.39;h=.83+(i%3)*.34
   rope('Coral trunk',[(x*.3,.13,z*.3),(x,.5,z),(x*1.25,h,z*1.25)],.13,pink if i%2 else purple)
   rope('Coral branch',[(x,.53,z),(x*1.5,.75,z+.22),(x*1.7,h-.1,z+.31)],.074,pink if i%2 else purple)
   ell('Coral polyp',(x*1.25,h+.015,z*1.25),(.14,.069,.14),cream);ell('Polyp dimple',(x*1.25,h+.06,z*1.25),(.073,.015,.073),red,12)
  ell('Clamshell lower',(0,.28,.59),(.36,.12,.29),pink);ell('Clamshell upper',(0,.59,.46),(.37,.27,.15),pink);ell('Pearl',(0,.41,.70),(.15,.15,.15),ivory)
  for i in range(5):rope('Shell ribs',[(0,.43,.60),((i-2)*.11,.62,.60),((i-2)*.12,.78,.53)],.018,cream)
 elif theme=='haunted':
  rounded('Crooked house',(0,.72,0),(.55,.66,.48),grey,.15);fuse('Bent shingle roof',[((0,1.37,0),(.74,.24,.62)),((-.15,1.63,0),(.47,.43,.4)),((-.26,1.94,0),(.20,.32,.23))],purple,.045,.4)
  door(.47,.33);window((-.28,.91,.47));window((.28,.91,.47));rope('Lantern post',[(.82,.12,.38),(.88,.76,.38),(.81,1.32,.37),(.60,1.43,.37)],.068,wood);ell('Lantern',(.60,1.18,.37),(.16,.21,.16),amber)
  for i in range(3):rounded('Gravestone',(-.87+i*.19,.29,-.45),(.12,.22,.075),stone,.04)
 elif theme=='prehistoric':
  rope('Palm trunk',[(0,.12,0),(.09,.60,0),(.16,1.19,.04),(.10,1.72,.05)],.19,wood)
  for i in range(7):
   a=i*2*pi/7;rope('Palm leaf spine',[(.10,1.73,.05),(cos(a)*.58,1.83,sin(a)*.56),(cos(a)*1.02,1.38,sin(a)*1.0)],.10,leaf)
   for j in range(3):ell('Palm blade',(cos(a)*(.34+j*.25),1.78-j*.11,sin(a)*(.34+j*.25)),(.26,.07,.16),lightleaf if i%2 else leaf,12)
  for i in range(3):ell('Dinosaur egg',(-.53+i*.43,.29,.53),(.23,.31,.22),cream)
  for i in range(7):ell('Egg spots',(-.53+.15*sin(i*2),.32+.11*cos(i*2),.72),(.045,.06,.018),red,10)
 elif theme=='space':
  ell('Lunar habitat',(0,.62,0),(.76,.51,.68),grey);ell('Main observatory window',(0,.79,.51),(.45,.27,.20),blue)
  for s in [-1,1]:
   rounded('Solar panel',(s*.91,.40,0),(.31,.055,.45),blue,.035)
   for j in range(4):rounded('Solar cell',(s*.91,.462,-.29+j*.19),(.26,.013,.066),mint,.009)
   rope('Support strut',[(s*.42,.41,0),(s*.62,.27,0),(s*.81,.28,0)],.065,grey)
  rope('Antenna',[(0,1.04,0),(0,1.62,0),(.12,1.76,0)],.038,wood);ell('Beacon',(.12,1.78,0),(.115,.115,.115),amber)
 export('landmark-'+theme)
