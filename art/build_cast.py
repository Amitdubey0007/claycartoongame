"""Bake the Claytopia supporting cast. blender -b --factory-startup --python-exit-code 1 -P art/build_cast.py"""
import bpy
from math import pi, sin, cos
from mathutils import Euler, Vector
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
paint = bpy.data.materials.new("Hand painted slip")
paint.use_nodes = True
nodes = paint.node_tree.nodes
bs = nodes.get("Principled BSDF")
bs.inputs['Roughness'].default_value = .84
attr = nodes.new('ShaderNodeVertexColor')
attr.layer_name = 'Pigment'
paint.node_tree.links.new(attr.outputs['Color'], bs.inputs['Base Color'])
ink, milk, sun, pink, oak, teal, red = '332538','fff2ce','ffbc42','ee8067','85432d','258a83','bd3a45'

def xyz(p):
    return p[0], -p[2], p[1]

def root(name):
    obj=bpy.data.objects.new(name,None)
    scene.collection.objects.link(obj)
    return obj

class Clay:
    def __init__(self, parent, part='Body', pivot=(0,0,0)):
        self.parent, self.name, self.pivot = parent, parent.name+'_'+part, pivot
        self.v,self.f,self.c=[],[],[]
    def press(self,c,x,y,z,w,h,d,tilt=0,bend=0,taper=0,pitch=0,n=10):
        # Closed rings with pinched tips, soft asymmetry and slight mottling.
        mat=Euler((pitch,0,tilt)).to_matrix()
        pigment=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))
        rings=n//2+1
        start=len(self.v)
        for j in range(rings+1):
            t=pi*(j/rings-.5)
            v=sin(t)
            for k in range(n if 0<j<rings else 1):
                a=2*pi*k/n
                r=cos(t)*(1-v*taper)*(1+.018*sin(3*a+5*t)+.012*cos(5*a-4*t))
                p=mat@Vector((w*r*cos(a)+bend*v*v,h*v,d*r*sin(a)))+Vector((x,y,z))
                self.v.append(xyz(p))
                self.c.extend([min(1,l*(1+.04*sin(5*a+7*t)+.055*v)) for l in pigment]+[1])
        for k in range(n):
            q=(k+1)%n
            self.f.append((start,start+1+k,start+1+q))
            for j in range(rings-2):
                a=start+1+j*n
                self.f.append((a+k,a+n+k,a+n+q,a+q))
            a=start+1+(rings-2)*n
            self.f.append((a+k,a+n,a+q))
    def bake(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.f)
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
        layer=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        layer.data.foreach_set('color',self.c)
        mesh.materials.append(paint)
        mesh.update()
        obj=bpy.data.objects.new(self.name,mesh)
        obj.location=xyz(self.pivot)
        obj.parent=self.parent
        scene.collection.objects.link(obj)

def eyes(b,y,z,dx,s=1):
    for i in (-1,1):
        b(milk,i*dx,y,z,.095*s,.115*s,.064*s,n=12)
        b(ink,i*dx,y,z+.048*s,.061*s,.083*s,.035*s)
        b('ffffff',i*dx-.018*s,y+.032*s,z+.08*s,.019*s,.024*s,.012*s,n=8)
        b(pink,i*dx*1.66,y-.1*s,z-.04*s,.055*s,.028*s,.022*s,n=8)

for name,c,skin in [('Ranger',teal,'edaa70'),('Keeper','a74856','945137'),('Trader','4f6481','d58b56')]:
    body=Clay(root(name)); b=body.press
    b(c,0,.52,0,.355,.43,.28,taper=.24,n=16)
    def joint(tag,pivot):
        piece=Clay(body.parent,tag,pivot)
        def stroke(c,x,y,z,*args,**kwargs):
            piece.press(c,x-pivot[0],y-pivot[1],z-pivot[2],*args,**kwargs)
        return piece,stroke
    face,h=joint('Head',(0,.82,0))
    eyelids,eye=joint('Eyes',(0,1.061,.30))
    lips,mouth=joint('Mouth',(0,.899,.312))
    h(skin,0,1.03,0,.39,.36,.33,n=16)
    h(oak,0,1.18,-.11,.41,.285,.31,n=14)
    b(sun,0,.79,0,.37,.088,.31)
    b(milk,0,.737,.29,.077,.071,.027)
    for i in (-1,1):
        b('563443',i*.175,.117,.06,.166,.12,.22)
        arm,move=joint('Left' if i<0 else 'Right',(i*.295,.708,0))
        move(c,i*.34,.56,.015,.13,.208,.135,i*.35)
        move(skin,i*.408,.405,.07,.106,.123,.113)
        arm.bake()
        h(skin,i*.372,1.019,0,.082,.11,.086)
        h(oak,i*.18,1.26,.224,.174,.116,.115,i*.31)
        h(oak,i*.14,1.192,.29,.079,.022,.032,i*-.12)
    eyes(eye,1.061,.3,.139)
    h('c06c46',0,.972,.336,.063,.046,.052)
    mouth(ink,0,.899,.312,.061,.016,.018)
    for j in range(3): b(sun,0,.33+j*.121,.29,.025,.025,.018,n=8)
    if name=='Trader':
        for i in (-1,1):
            h(milk,i*.082,.938,.345,.11,.045,.05,i*.22)
        h(red,0,1.356,0,.418,.123,.379)
        h(sun,0,1.46,0,.21,.065,.216)
    face.bake()
    eyelids.bake()
    lips.bake()
    body.bake()

themes='forest lava candy crystal sky castle ice desert ocean haunted prehistoric space'.split()
palette='4c9658 bb422b f07696 7e64c6 5c9ccf 943958 81cfe7 e69436 238994 573f7e 8f923a 53518d'.split()
for j,(theme,col) in enumerate(zip(themes,palette)):
    hat=Clay(root('Hat_'+theme)); b=hat.press
    b(col,0,1.355,-.03,.437,.193,.382,n=14)
    b(sun,0,1.29,0,.456,.043,.408,n=14)
    if j==0:
        b(red,0,1.46,0,.478,.2,.44,taper=.35,n=16)
        for i in (-1,0,1): b(milk,i*.23,1.554-abs(i)*.033,.28,.074,.041,.07)
    elif j in (1,5,10):
        for i in range(-2,3):
            b(sun if j==5 else milk if j==10 else 'f35a2a',i*.156,1.478,.07,.076,.21-.038*abs(i),.102,-i*.27,taper=.67)
    elif j in (2,6):
        b(milk,0,1.474,0,.31,.127,.29)
        b(red if j==2 else col,0,1.623,0,.105,.121,.111)
        for i in (-1,1): b(col,i*.39,1.16,.006,.095,.156,.14)
    elif j in (3,7,9):
        b(col,0,1.502,-.028,.228,.211,.213,-.36,bend=.066,taper=.62)
        b('8af9ec',0,1.445,.237,.076,.103,.04)
    else:
        for i in (-1,1):
            b(milk if j==4 else pink if j==8 else sun,i*.34,1.477,0,.084,.215,.084,-.65*i,taper=.32)
            b(col,i*.395,1.255,.06,.078,.153,.165)
        b('a3f6ef',0,1.39,.326,.089,.078,.047)
    hat.bake()

for name,col in [('fox','dd672d'),('owl','8970b2'),('dragon','409e7b'),('bot','568ec1')]:
    pet=root('Pet_'+name)
    body=Clay(pet); b=body.press
    b(col,0,.27,-.025,.254,.24,.299,n=14)
    b(milk,0,.246,.209,.16,.167,.073)
    b(col,0,.527,.103,.31,.266,.265,n=14)
    for i in (-1,1):
        b(sun if name=='owl' else oak,i*.133,.088,.105,.105,.078,.127)
        if name=='bot':
            b(sun,i*.3,.536,.077,.072,.108,.11)
        else:
            b(sun if name=='dragon' else col,i*.185,.747,.079,.097,.156,.084,-i*.31,taper=.53)
            b(pink,i*.185,.745,.139,.051,.088,.022,-i*.31,taper=.42)
    if name=='bot':
        b(ink,0,.545,.307,.279,.134,.082)
        b(ink,0,.805,.055,.021,.13,.02)
        b('79ffe4',0,.919,.055,.07,.069,.07)
        for i in (-1,1): b('80fff0',i*.098,.55,.383,.04,.066,.017)
    else:
        eyes(b,.56,.338,.117,1.12 if name=='owl' else .82)
        if name=='owl': b(sun,0,.466,.38,.052,.069,.055,taper=-.5)
        else:
            b(milk,0,.459,.358,.144,.081,.074)
            b(ink,0,.499,.429,.053,.036,.032)
    body.bake()
    if name in ('owl','dragon','bot'):
        for i,tag in [(-1,'L'),(1,'R')]:
            wing=Clay(pet,'Wing'+tag,(i*.203,.369,-.07))
            for k in range(3):
                wing.press(col if k!=2 else sun,i*(.119-.018*k),-.07,-.11+k*.108,.078,.175,.085,i*.55)
            wing.bake()
    else:
        tail=Clay(pet,'Tail',(0,.174,-.22))
        tail.press(col,.089,.155,-.145,.133,.24,.127,-.47,pitch=-.55)
        tail.press(milk,.197,.347,-.256,.095,.144,.1,-.45,taper=.52,pitch=-.59)
        tail.bake()

for name,c,trim in [('dragon','448e70','ffbb55'),('griffin','a55b38','ffdf9a'),('beetle','38767a','dc703f')]:
    mount=root('Mount_'+name)
    body=Clay(mount); b=body.press
    b(c,0,.51,-.052,.597,.47,.936,n=18)
    b(trim,0,.399,.285,.495,.337,.68,n=14)
    b(oak,0,.906,-.135,.474,.158,.541)
    b('542e31',0,.981,-.135,.415,.103,.469)
    b(milk if name=='griffin' else c,0,.886,.838,.47,.484,.476,n=16)
    if name=='griffin':
        b(sun,0,.798,1.292,.245,.202,.237,taper=-.3,pitch=-.46)
    elif name=='dragon':
        b(trim,0,.706,1.247,.354,.218,.294,n=14)
        for i in (-1,1): b(oak,i*.121,.831,1.452,.034,.036,.023)
    else:
        b('27374d',0,1.284,1.053,.132,.398,.163,pitch=-.38,taper=.48)
    eyes(b,.998,1.22,.219,1.32)
    for i,tag in [(-1,'L'),(1,'R')]:
        b(trim,i*.316,1.263,.729,.107,.273,.112,-i*.32,taper=.52,pitch=-.34)
        b(sun,i*.45,.751,.093,.078,.079,.098)
        for k in range(4):
            b(trim,i*.553,.566,-.519+k*.243,.061,.093,.1)
        for k,z in enumerate([-.52,0,.52] if name=='beetle' else [-.49,.521]):
            leg=Clay(mount,'Leg'+tag+str(k),(i*.421,.41,z))
            leg.press(c,0,-.125,0,.178,.249,.17)
            leg.press(oak,0,-.311,.041,.179,.111,.212)
            for x in [-.074,.074]: leg.press(milk,x,-.341,.204,.056,.052,.076)
            leg.bake()
        if name=='beetle':
            b(trim,i*.361,.709,-.219,.313,.271,.762,-i*.36,n=14)
            for k in range(3): b(ink,i*.605,.809,-.57+.29*k,.051,.061,.072)
        else:
            wing=Clay(mount,'Wing'+tag,(i*.439,.734,-.16))
            wing.press(c,i*.619,0,-.065,.746,.102,.422)
            for k in range(6):
                wing.press(milk if name=='griffin' else trim,i*(.242+.208*k),.018,-.351,.158,.072,.525-.034*k,pitch=-.12)
                wing.press(c,i*(.22+.206*k),.084,-.11,.119,.059,.338-.023*k)
            wing.bake()
    body.bake()
    tail=Clay(mount,'Tail',(0,.534,-.75))
    tail.press(c,0,.083,-.367,.182,.153,.49,pitch=.26)
    tail.press(trim,0,.207,-.801,.134,.162,.206,pitch=.49)
    tail.bake()

for name,c in [('mage','75429e'),('ninja','30324b'),('robot','528a94'),('dragon','49945c'),('titan','86604c')]:
    cap=Clay(root('Hero_'+name)); b=cap.press
    b(c,0,1.702,-.047,.534,.29,.521,n=16)
    b(sun if name!='ninja' else red,0,1.711,-.03,.55,.055,.526,n=16)
    if name=='mage':
        b(c,0,1.697,-.047,.692,.111,.61,n=16)
        b(c,0,2,-.082,.344,.435,.32,-.28,bend=.115,taper=.53,n=16)
        b(sun,.225,2.376,-.044,.115,.109,.118)
    elif name=='ninja':
        b(c,0,1.035,.237,.356,.069,.126)
        for i in (-1,1): b(red,i*.116,1.587,-.606,.12,.081,.345,i*.3,pitch=i*.4)
    elif name=='robot':
        b(ink,0,2.027,0,.048,.17,.048)
        b('8cffe2',0,2.225,0,.112,.11,.116)
        for i in (-1,1):
            b(c,i*.476,1.436,0,.134,.195,.174)
            b(sun,i*.58,1.436,0,.052,.109,.097)
    elif name=='dragon':
        for i in (-1,1):
            b(milk,i*.346,1.97,0,.123,.296,.123,-i*.423,taper=.54,pitch=-.29)
            b(c,i*.443,1.632,-.19,.12,.26,.21,-i*.61)
        for i in range(3): b('ed7735',0,1.974-.081*i,-.243*i,.08,.178,.113,taper=.49)
    else:
        for i in range(-2,3):
            b('bd8866',i*.191,1.956-.047*abs(i),0,.121,.164,.248,-i*.222)
        b('83e7d5',0,1.801,.445,.127,.139,.082)
    cap.bake()

for name,c,trim in [('mage','70409d','ffe495'),('ninja','28263d','de4542'),('robot','528a94','9cf4ed'),('dragon','419877','ffd660'),('titan','845141','86ece0')]:
    suit=Clay(root('Suit_'+name)); b=suit.press
    b(c,0,.704,.002,.403,.374,.309,n=16)
    b(oak,0,.56,0,.393,.064,.321)
    b(sun,0,.56,.321,.073,.059,.034)
    if name=='mage':
        b(c,0,.536,-.114,.445,.312,.356,taper=.35)
        b(trim,0,.338,-.103,.441,.047,.329)
        b('4f337b',0,.924,0,.476,.133,.356)
        for i in range(-2,3): b(trim,i*.124,.869,.349-.017*i*i,.03,.029,.027)
    if name=='ninja':
        b(trim,0,.978,.02,.414,.111,.317)
        for i in [-1,1]:
            b(oak,0,.786,.297,.042,.313,.033,i*.91)
            b(trim,i*.224,.87,-.289,.082,.093,.396,pitch=.56)
    if name=='robot':
        b('21414c',0,.791,.291,.186,.15,.049)
        b(trim,0,.791,.336,.112,.102,.032)
        for i in [-1,1]: b(sun,i*.239,.791,.245,.029,.041,.032)
    if name=='dragon':
        for k in range(4): b(trim,0,.648+.092*k,.289,.186-.017*k,.063,.05)
        for i in [-1,1]:
            for j in range(3): b(c,i*(.366+j*.102),.878,-.267,.116,.278-j*.043,.078,-i*.55,pitch=.252)
    if name=='titan':
        for i in [-1,1]:
            b('ad7152',i*.387,.941,0,.228,.166,.261)
            b('604950',i*.342,.851,0,.214,.06,.24)
            b(trim,i*.417,.974,.244,.039,.067,.028)
        b(trim,0,.767,.315,.087,.122,.038)
    suit.bake()

for name,c in [('Raider','be3a40'),('Hexer','7c468c')]:
    body=Clay(root(name)); b=body.press
    b(c,0,.52,0,.451,.439,.411,n=14)
    b('473049',0,1,0,.486,.44,.449,n=14)
    b(c,0,1.243,-.025,.557,.266,.512,n=14)
    b(oak,0,1.202,0,.561,.081,.517)
    b(sun,0,.51,.413,.122,.159,.064)
    for i in [-1,1]:
        b(milk,i*.398,1.463,0,.132,.317,.149,-i*.374,bend=-i*.062,taper=.511)
        b(sun,i*.18,1,.412,.113,.069,.046,i*.35)
        b(ink,i*.18,1,.453,.028,.041,.015)
        b(oak,i*.435,.581,.133,.167,.236,.168)
        b(ink,i*.222,.141,.056,.229,.142,.293)
        b(milk,i*.11,.806,.394,.045,.085,.033,taper=-.4)
    body.bake()

bee=Clay(root('Bee')); b=bee.press
b(sun,0,0,0,.238,.17,.17)
for x in [-.104,.022]: b(ink,x,0,0,.043,.176,.174)
for i in (-1,1):
    b(milk,-.04,.164,.121*i,.118,.096,.202,pitch=-i*.434)
    b(ink,.199,.027,.075*i,.039,.053,.04)
bee.bake()
snail=Clay(root('Snail')); b=snail.press
b('ffc580',0,.21,0,.626,.197,.274)
b('ffc580',.436,.436,0,.211,.334,.209)
b('ae4145',-.165,.58,0,.402,.417,.334,n=16)
for i in (-1,1):
    b(sun,.514,.75,i*.125,.056,.157,.046)
    b(milk,.532,.876,i*.125,.095,.096,.091)
    b(ink,.606,.883,i*.131,.041,.061,.054)
    for k in range(19):
        t=k*.435; r=.023+.034*t
        b('ffad73',-.176+r*cos(t),.57+r*sin(t),i*(.326-.91*r*r),.067,.067,.057,n=8)
snail.bake()
path=Path(__file__).resolve().parents[1]/'public/models/cast.glb'
bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE')
print(path,path.stat().st_size)
