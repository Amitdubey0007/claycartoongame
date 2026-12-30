import * as T from 'three';

export function clayTextures(random:()=>number,maxAnisotropy:number){
    const range=(a:number,b:number)=>a+(b-a)*random();
    // Handmade plasticine bump & mottled pigment canvas textures.
    const tex = document.createElement('canvas');
    tex.width = tex.height = 512;
    const cx = tex.getContext('2d')!;
    cx.fillStyle = '#858585';
    cx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 25000; i++) {
      const v = Math.floor(range(124, 144));
      cx.fillStyle = `rgb(${v},${v},${v})`;
      cx.fillRect(
        random() * 512,
        random() * 512,
        range(0.6, 2.8),
        range(0.6, 2.8),
      );
    }
    // Soft, irregular tiny dents instead of repeating fingerprint rings.
    // Keep the same random stream consumption so level decoration stays stable.
    for (let i = 0; i < 38; i++) {
      const x=range(0,512),y=range(0,512),ang=range(0,6.28);
      for(let j=1;j<13;j++)range(.7,1.4);
      const r=8+4*Math.cos(ang);
      const g=cx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(65,65,65,.075)');g.addColorStop(1,'rgba(65,65,65,0)');
      cx.fillStyle=g;cx.fillRect(x-r,y-r,r*2,r*2);
    }
    for(let i=0;i<180;i++){
      const x=range(0,512),y=range(0,512),r=range(.8,3.5);
      range(0,6.28);
      const g=cx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(65,65,65,.07)');g.addColorStop(1,'rgba(65,65,65,0)');
      cx.fillStyle=g;cx.fillRect(x-r,y-r,r*2,r*2);
    }
    const bump = new T.CanvasTexture(tex);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;
    bump.anisotropy = Math.min(8,maxAnisotropy);

    const tintTex = document.createElement('canvas');
    tintTex.width = tintTex.height = 256;
    const tx = tintTex.getContext('2d')!;
    tx.fillStyle = '#f0f0f0';
    tx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 75; i++) {
      const x = range(0, 256);
      const y = range(0, 256);
      const r = range(8, 55);
      const grad = tx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(105,105,105,.115)');
      grad.addColorStop(1, 'rgba(115,115,115,0)');
      tx.fillStyle = grad;
      tx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for(let i=0;i<5000;i++){
      const shade=random()>.5?255:142;
      tx.fillStyle=`rgba(${shade},${shade},${shade},${range(.025,.085)})`;
      tx.fillRect(random()*256,random()*256,range(.5,2.2),range(.5,2.2));
    }
    const pigment = new T.CanvasTexture(tintTex);
    pigment.colorSpace = T.SRGBColorSpace;
    return {bump,pigment};
}

// Preserve the group's coordinate space when replacing static meshes with instances.
export function batchScenery(root:T.Object3D,excluded:Set<T.Object3D>){
    root.updateMatrixWorld(true);
    const inverse=root.matrixWorld.clone().invert(),local=new T.Matrix4();
    const sets = new Map<string, T.Mesh[]>();
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh||o instanceof T.InstancedMesh||Array.isArray(o.material)) return;
      for (let a: T.Object3D | null = o; a && a !== root; a = a.parent) {
        if (!a.visible||excluded.has(a)) return;
      }
      const mat=o.material;
      if(mat.transparent)return;
      const k = `${o.geometry.uuid}:${mat.uuid}:${o.castShadow}`;
      const list = sets.get(k) || [];
      list.push(o);
      sets.set(k, list);
    });
    for (const a of sets.values()) {
      if (a.length < 3) continue;
      const f = a[0];
      const inst = new T.InstancedMesh(f.geometry, f.material, a.length);
      inst.castShadow = f.castShadow;
      inst.receiveShadow = true;
      for (let i = 0; i < a.length; i++) {
        inst.setMatrixAt(i, local.multiplyMatrices(inverse,a[i].matrixWorld));
        a[i].removeFromParent();
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
    }
}
