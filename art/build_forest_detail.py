"""Forest miniature set: original modular Blender sculpts, not external art.
blender -b -t 2 --python art/build_forest_detail.py
"""
import os,bpy,math
from math import sin,cos,pi
workshop=os.path.join(os.path.dirname(os.path.abspath(__file__)),'build_biome_models.py')
exec(compile(open(workshop).read().split('for theme,values in colors.items():')[0],workshop,'exec'))
clear()
bark=M('Honey bark',(.36,.175,.085));bark2=M('Chocolate grooves',(.19,.082,.045));leaf=M('Sage foliage',(.24,.45,.14));leaf2=M('Moss foliage',(.14,.31,.115));light=M('Sunny foliage',(.39,.57,.15));cream=M('Cream clay plaster',(.78,.59,.34));red=M('Terracotta cap',(.67,.19,.10));orange=M('Burnished cap',(.87,.37,.12));door=M('Wooden planks',(.39,.185,.071));blue=M('Glass blue clay',(.12,.46,.56));brass=M('Brass accents',(.82,.51,.12));stone=M('Soft slate',(.37,.42,.39));moss=M('Moss patina',(.27,.39,.15));ivory=M('Ivory',(.88,.76,.52));rose=M('Wildflower salmon',(.77,.22,.19))
def flower(r,x,y,z,s=1):
 line(r,'Little green stalk',[(x,y,z),(x+.018*s,y+.18*s,z)],.017*s,leaf2)
 for j in range(5):
  q=j*2*pi/5;e(r,'Pressed flower petal',(x+cos(q)*.057*s,y+.19*s,z+sin(q)*.057*s),(.043*s,.024*s,.041*s),rose,12)
 e(r,'Flower centre',(x,y+.215*s,z),(.032*s,.019*s,.032*s),brass,10)
def window(r,x,y,z,s=1):
 e(r,'Window wooden surround',(x,y,z),(.157*s,.181*s,.064*s),bark)
 e(r,'Window blue glass',(x,y,z+.035*s),(.113*s,.134*s,.037*s),blue)
 box(r,'Window vertical mullion',(x,y,z+.07*s),(.018*s,.133*s,.018*s),ivory,.012)
 box(r,'Window horizontal mullion',(x,y,z+.07*s),(.112*s,.018*s,.018*s),ivory,.012)
 box(r,'Flower sill',(x,y-.168*s,z+.077*s),(.182*s,.035*s,.095*s),door,.025)
def knobdoor(r,x,y,z,s=1):
 e(r,'Arched timber casing',(x,y,z),(.25*s,.35*s,.085*s),bark2)
 e(r,'Wood inset',(x,y,z+.052*s),(.207*s,.29*s,.049*s),door)
 for i in range(-2,3):
  h=.26*s*math.sqrt(max(.18,1-(i/2.8)**2));box(r,'Rounded door planks',(x+i*.075*s,y-.025*s,z+.091*s),(.034*s,h,.022*s),bark if i%2 else door,.016)
 e(r,'Handle',(x+.12*s,y-.025*s,z+.124*s),(.036*s,.036*s,.026*s),brass,12)
def foliage(r,x,y,z,s):
 f(r,'Hand pressed canopy',[((x,y,z),(.51*s,.43*s,.46*s)),((x-.27*s,y+.12*s,z+.14*s),(.37*s,.33*s,.32*s)),((x+.28*s,y+.05*s,z-.09*s),(.34*s,.31*s,.36*s))],leaf,.052,.40)
 for j in range(12):
  q=j*2.399;xx=x+cos(q)*.44*s;zz=z+sin(q)*.40*s;yy=y+.23*s+(j%3)*.055*s
  ob=e(r,'Pressed leaf',(xx,yy,zz),(.16*s,.04*s,.11*s),light if j%3==0 else leaf2,12);ob.rotation_euler[1]=sin(q)*.45
  if j%5==0:e(r,'Fruit',(xx,yy-.20*s,zz),(.075*s,.082*s,.07*s),orange,12)
def cottage():
 r=group('MushroomCottage');e(r,'Ground moss',(0,.055,0),(.92,.10,.79),moss)
 f(r,'Organic cottage stem',[((0,.45,0),(.60,.44,.52)),((-.06,.85,0),(.49,.50,.47)),((.06,1.16,0),(.55,.23,.45))],cream,.039,.46)
 f(r,'Handmade mushroom roof',[((0,1.42,0),(.97,.31,.80)),((-.33,1.48,.12),(.72,.31,.65)),((.38,1.46,-.09),(.57,.28,.58)),((0,1.70,0),(.64,.24,.52))],red,.041,.45)
 e(r,'Roof underside',(0,1.265,0),(.87,.11,.72),ivory)
 for j in range(19):
  q=j*2.399;rr=.22+.58*(j%6)/5;xx=cos(q)*rr;zz=sin(q)*rr*.80
  e(r,'Irregular cream cap flecks',(xx,1.80-.27*(rr/.84)**2,zz),(.075+(j%3)*.02,.025,.056+(j%2)*.02),ivory,12)
 for j in range(13):
  q=j*2*pi/13;line(r,'Mushroom gill',[(cos(q)*.28,1.20,sin(q)*.24),(cos(q)*.56,1.20,sin(q)*.46),(cos(q)*.78,1.27,sin(q)*.63)],.022,cream)
 knobdoor(r,0,.39,.51,.91);window(r,-.32,.88,.39,.8);window(r,.32,.88,.39,.8)
 for j in range(3):box(r,'Worn step',(0,.075+j*.04,.78-j*.10),(.32,.045,.12),stone,.045)
 for j in range(4):flower(r,-.75+j*.07,.08,.34,.9)
 line(r,'Vine around cottage',[(-.49,.12,.27),(-.65,.45,.24),(-.43,.74,.29),(-.51,1.11,.13)],.035,leaf2)
 for j in range(6):e(r,'Vine leaf',(-.51+.1*cos(j*2),.25+j*.14,.27),(.092,.055,.037),leaf,12)
 return r
def treehouse():
 r=group('AncientTreehouse');e(r,'Moss base',(0,.06,0),(.88,.12,.78),moss)
 f(r,'Ancient twisting trunk',[((0,.49,0),(.35,.50,.32)),((-.11,1.10,-.06),(.27,.64,.28)),((.07,1.76,-.02),(.25,.46,.28))],bark,.043,.46)
 for j in range(5):
  q=j*2*pi/5;line(r,'Root buttress',[(0,.48,0),(cos(q)*.28,.15,sin(q)*.27),(cos(q)*.75,.035,sin(q)*.60)],.095,bark)
  line(r,'Bark carving',[(cos(q)*.29,.38,sin(q)*.28),(-.09+cos(q)*.24,.94,sin(q)*.25),(.03+cos(q)*.19,1.46,sin(q)*.18)],.018,bark2)
 for j in range(4):
  q=j*2.399;x=cos(q)*.48;z=sin(q)*.43;y=2.03+(j%2)*.23
  line(r,'Branch joint',[(0,1.2,0),(x*.55,1.72,z*.5),(x,y-.18,z)],.09,bark)
  foliage(r,x,y,z,.83)
 foliage(r,0,2.39,-.03,.90)
 box(r,'Treehouse floor',(0,1.0,.46),(.53,.08,.36),door,.065)
 box(r,'Tudor clay cottage',(0,1.32,.46),(.43,.31,.30),cream,.11)
 roof=f(r,'Sloping clay roof',[((-.15,1.72,.46),(.43,.15,.36)),((.13,1.73,.46),(.43,.15,.36)),((0,1.83,.46),(.27,.15,.34))],red,.034,.42)
 for j in range(6):box(r,'Hand rolled shingles',((j-2.5)*.16,1.78,.72),(.093,.047,.12),orange if j%2 else red,.046)
 knobdoor(r,.12,1.23,.76,.66);window(r,-.24,1.37,.76,.66)
 for x in [-.44,.44]:line(r,'Timber post',[(x,1.06,.76),(x,1.58,.76)],.035,door)
 for x in [-.24,.03]:line(r,'Rope ladder',[(x,.04,.54),(x,1.02,.80)],.022,bark2)
 for j in range(7):box(r,'Ladder rung',(-.105,.13+j*.13,.56+j*.034),(.17,.028,.026),door,.02)
 for j in range(3):flower(r,.45+j*.1,.06,.41,.8)
 return r
def spring():
 r=group('WoodlandWell');e(r,'Moss bed',(0,.06,0),(.86,.10,.75),moss)
 for j in range(12):
  q=j*2*pi/12
  for k in range(2):
   a=q+k*.23;ob=box(r,'Hand rolled well stone',(cos(a)*.51,.20+k*.22,sin(a)*.49),(.17,.12,.15),stone if j%3 else cream,.065);ob.rotation_euler[2]=-a
 e(r,'Water in well',(0,.43,0),(.42,.035,.41),blue)
 for s in [-1,1]:
  line(r,'Well post',[(s*.59,.09,0),(s*.58,1.28,0)],.10,bark)
  line(r,'Rafter',[(s*.65,1.16,0),(0,1.64,0)],.073,door)
 for j in range(7):
  xx=(j-3)*.19;y=1.65-abs(xx)*.62
  ob=box(r,'Rounded roof tile',(xx,y,0),(.11,.075,.62),red if j%2 else orange,.06);ob.rotation_euler[1]=(1 if xx>0 else -1)*.48
 line(r,'Crank beam',[(-.62,1.04,0),(.68,1.04,0),(.78,.94,0)],.052,bark2)
 line(r,'Bucket rope',[(0,1.03,0),(0,.64,0)],.018,ivory);e(r,'Clay pail',(0,.56,0),(.14,.15,.13),door)
 for j in range(5):flower(r,-.64+j*.22,.06,.53,.8)
 return r
treehouse();cottage();spring()
for ob in list(bpy.context.scene.objects):
 if ob.type=='MESH' and len(ob.data.polygons)>450:
  active(ob);mod=ob.modifiers.new('Mobile clay retopology','DECIMATE');mod.ratio=.70;bpy.ops.object.modifier_apply(modifier=mod.name)
export('forest-detail')
