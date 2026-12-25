import type { MeshStandardMaterial } from 'three';

/** Smooth, non-directional 3D pigment noise in model space. Unlike radial/sine
 * ridges, this has no concentric grooves and does not perturb surface normals.
 * This is deliberately subtle, so the sculpted silhouette and lighting read first. */
const noiseGLSL = `
varying vec3 vClaySurface;
float clayHash(vec3 p) {
  p=fract(p*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float clayNoise(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(
    mix(mix(clayHash(i),clayHash(i+vec3(1,0,0)),f.x),
        mix(clayHash(i+vec3(0,1,0)),clayHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(clayHash(i+vec3(0,0,1)),clayHash(i+vec3(1,0,1)),f.x),
        mix(clayHash(i+vec3(0,1,1)),clayHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`;

export function applyClayFinish(material: MeshStandardMaterial, style:'clay'|'water'='clay') {
 material.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>',
     '#include <common>\nvarying vec3 vClaySurface;').replace('#include <begin_vertex>',
     '#include <begin_vertex>\nvClaySurface=position;');
   // Finer variation is attenuated as projected texels get small, reducing shimmer.
   const pigment=style==='water'?`
      float broad=clayNoise(vClaySurface*.17);
      diffuseColor.rgb*=1.0+.035*(broad-.5);
   `:`
      float broad=clayNoise(vClaySurface*5.0);
      vec3 fineP=vClaySurface*21.0+vec3(17.2,9.1,3.7);
      float aa=1.0-smoothstep(.25,1.0,length(fwidth(fineP)));
      float fine=clayNoise(fineP);
      diffuseColor.rgb*=1.0+.055*(broad-.5)+.018*aa*(fine-.5);
   `;
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+noiseGLSL)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+pigment);
 };
 material.customProgramCacheKey=()=> 'smooth-clay-161-'+style;
}
