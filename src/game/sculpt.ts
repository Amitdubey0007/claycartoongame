import * as T from 'three';

/** An ellipsoid clay volume. Adjacent forms are smoothly unioned, then extracted
 * into a single indexed surface with shared vertex normals (no overlapping balls). */
export type ClayVolume=[x:number,y:number,z:number,rx:number,ry:number,rz:number];

/** Surface nets over a bounded, deterministic signed-distance field. Geometry is
 * generated once per sculpt, then reused for the lifetime of the model. */
export function sculptGeometry(parts:ClayVolume[],detail=36,blend=.09,grain=.008):T.BufferGeometry{
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const p of parts)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]-p[k+3]-blend*1.5);max[k]=Math.max(max[k],p[k]+p[k+3]+blend*1.5);}
 const step=Math.max(...max.map((v,k)=>v-min[k]))/detail;
 const [nx,ny,nz]=max.map((v,k)=>Math.ceil((v-min[k])/step)+1);
 const ix=(x:number,y:number,z:number)=>x+nx*(y+ny*z);
 const field=new Float32Array(nx*ny*nz);
 const dist=(x:number,y:number,z:number)=>{
   let d=1e6;
   for(const [cx,cy,cz,rx,ry,rz] of parts){
     const xx=(x-cx)/rx,yy=(y-cy)/ry,zz=(z-cz)/rz;
     const v=(Math.sqrt(xx*xx+yy*yy+zz*zz)-1)*Math.min(rx,ry,rz);
     const h=Math.max(blend-Math.abs(d-v),0)/blend;
     d=Math.min(d,v)-h*h*blend*.25;
   }
   return d+grain*(Math.sin(x*24+Math.sin(z*7))*Math.cos(y*20-z*7)+.35*Math.sin(z*49+x*32)*Math.cos(y*41));
 };
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)field[ix(x,y,z)]=dist(min[0]+x*step,min[1]+y*step,min[2]+z*step);
 const cell=new Int32Array(nx*ny*nz);cell.fill(-1);
 const pos:number[]=[],norm:number[]=[],uv:number[]=[],idx:number[]=[];
 const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 const val=new Float32Array(8);
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
   let mask=0;
   for(let i=0;i<8;i++){const v=field[ix(x+(i&1),y+((i>>1)&1),z+((i>>2)&1))];val[i]=v;if(v<0)mask|=1<<i;}
   if(mask===0||mask===255)continue;
   let vx=0,vy=0,vz=0,count=0;
   for(const [a,b] of edges){if((val[a]<0)===(val[b]<0))continue;const t=val[a]/(val[a]-val[b]);
     vx+=(a&1)+((b&1)-(a&1))*t;vy+=((a>>1)&1)+(((b>>1)&1)-((a>>1)&1))*t;vz+=((a>>2)&1)+(((b>>2)&1)-((a>>2)&1))*t;count++;
   }
   const px=min[0]+(x+vx/count)*step,py=min[1]+(y+vy/count)*step,pz=min[2]+(z+vz/count)*step;
   cell[ix(x,y,z)]=pos.length/3;pos.push(px,py,pz);
   const e=step*.35,g=new T.Vector3(dist(px+e,py,pz)-dist(px-e,py,pz),dist(px,py+e,pz)-dist(px,py-e,pz),dist(px,py,pz+e)-dist(px,py,pz-e)).normalize();
   norm.push(g.x,g.y,g.z);
   const cx=(min[0]+max[0])*.5,cz=(min[2]+max[2])*.5;
   uv.push(Math.atan2(px-cx,pz-cz)/(2*Math.PI)+.5,(py-min[1])/(max[1]-min[1]));
 }
 const quad=(a:number,b:number,c:number,d:number,axis:number,negative:boolean)=>{
   if(a<0||b<0||c<0||d<0)return;
   // The requested normal is positive along the crossing axis if the lower sample is inside.
   const ux=pos[b*3]-pos[a*3],uy=pos[b*3+1]-pos[a*3+1],uz=pos[b*3+2]-pos[a*3+2],
         vx=pos[c*3]-pos[a*3],vy=pos[c*3+1]-pos[a*3+1],vz=pos[c*3+2]-pos[a*3+2];
   const component=axis===0?uy*vz-uz*vy:axis===1?uz*vx-ux*vz:ux*vy-uy*vx;
   if((component>=0)===negative)idx.push(a,b,c,a,c,d);else idx.push(a,d,c,a,c,b);
 };
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
   const a=ix(x,y,z),inside=field[a]<0;
   if(inside!==(field[ix(x+1,y,z)]<0))quad(cell[a],cell[ix(x,y-1,z)],cell[ix(x,y-1,z-1)],cell[ix(x,y,z-1)],0,inside);
   if(inside!==(field[ix(x,y+1,z)]<0))quad(cell[a],cell[ix(x,y,z-1)],cell[ix(x-1,y,z-1)],cell[ix(x-1,y,z)],1,inside);
   if(inside!==(field[ix(x,y,z+1)]<0))quad(cell[a],cell[ix(x-1,y,z)],cell[ix(x-1,y-1,z)],cell[ix(x,y-1,z)],2,inside);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
 geo.computeBoundingSphere();geo.computeBoundingBox();return geo;
}

/** Tapered, curved sculpted mesh for organic tentacles, tails, horns and scarves. */
export function clayTube(points:[number,number,number][],radii:number[],segments=24,sides=12):T.BufferGeometry{
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),frames=curve.computeFrenetFrames(segments,false);
 const p:number[]=[],uv:number[]=[],indices:number[]=[];
 for(let i=0;i<=segments;i++){
   const t=i/segments,v=curve.getPointAt(t),s=t*(radii.length-1),a=Math.min(radii.length-2,Math.floor(s)),r=T.MathUtils.lerp(radii[a],radii[a+1],s-a);
   for(let j=0;j<=sides;j++){const theta=j/sides*Math.PI*2,m=r*(1+.025*Math.sin(theta*3+i*.65));const vv=v.clone().addScaledVector(frames.normals[i],Math.cos(theta)*m).addScaledVector(frames.binormals[i],Math.sin(theta)*m);p.push(vv.x,vv.y,vv.z);uv.push(j/sides,t);}
 }
 for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;indices.push(a,a+1,b,a+1,b+1,b);}
 // Both tips use a small cap; tiny tip radii are valid.
 const start=p.length/3,v0=curve.getPointAt(0),v1=curve.getPointAt(1);p.push(v0.x,v0.y,v0.z,v1.x,v1.y,v1.z);uv.push(.5,0,.5,1);
 for(let j=0;j<sides;j++){indices.push(start,j+1,j,start+1,segments*(sides+1)+j,segments*(sides+1)+j+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
