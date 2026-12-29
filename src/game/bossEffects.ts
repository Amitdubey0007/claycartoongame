import * as T from 'three';

/** One reusable real-time effect, shared by every boss. No camera flashes or
 * permanent point lights; the original clay surfaces remain the focus. */
export class BossRevealEffect {
 readonly root=new T.Group();
 private readonly rings:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>[]=[];
 private readonly fragments:T.Mesh<T.OctahedronGeometry,T.MeshBasicMaterial>[]=[];
 private readonly ringGeometry=new T.TorusGeometry(1,.026,6,56);
 private readonly fragmentGeometry=new T.OctahedronGeometry(1,0);
 private readonly fragmentMaterial=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false});
 constructor(parent:T.Object3D){
  for(let i=0;i<3;i++){
   const m=new T.MeshBasicMaterial({color:0xffda9a,transparent:true,depthWrite:false,side:T.DoubleSide});
   const ring=new T.Mesh(this.ringGeometry,m);ring.rotation.x=-Math.PI/2;
   this.rings.push(ring);this.root.add(ring);
  }
  for(let i=0;i<14;i++){const mesh=new T.Mesh(this.fragmentGeometry,this.fragmentMaterial);this.fragments.push(mesh);this.root.add(mesh);}
  this.root.visible=false;parent.add(this.root);
 }
 update(position:T.Vector3,p:number,color:number){
  this.root.visible=p<1;this.root.position.copy(position);
  const charge=Math.sin(Math.PI*Math.min(1,p/.62)),release=T.MathUtils.clamp((p-.46)/.54,0,1);
  const tint=new T.Color(color).lerp(new T.Color(0xffe6af),.32);
  this.fragmentMaterial.color.copy(tint);this.fragmentMaterial.opacity=(1-release)*.9;
  for(let i=0;i<this.fragments.length;i++){
   const ob=this.fragments[i],q=i*2*Math.PI/this.fragments.length+p*6,rad=p<.46?1.8-.75*p/.46:1.05+release*2.8;
   const size=(.065+.035*Math.sin(i*2.3))*(1-release);
   ob.position.set(Math.cos(q)*rad,.4+1.8*Math.sin(Math.PI*p)+.35*Math.sin(q*2),Math.sin(q)*rad);
   ob.rotation.set(q,p*5+i*.4,q*.5);ob.scale.setScalar(size);
  }
  for(let i=0;i<this.rings.length;i++){
   const ring=this.rings[i],t=T.MathUtils.clamp((p-.38-i*.065)/.46,0,1);
   ring.visible=p>.38+i*.065&&t<1;ring.scale.setScalar(.6+t*3.6);
   ring.position.y=.08+i*.47+t*.17;ring.material.color.copy(tint);ring.material.opacity=.8*(1-t)*(.65+.35*charge);
  }
 }
 hide(){this.root.visible=false;}
 dispose(){this.root.removeFromParent();this.ringGeometry.dispose();this.fragmentGeometry.dispose();this.fragmentMaterial.dispose();for(const r of this.rings)r.material.dispose();}
}
