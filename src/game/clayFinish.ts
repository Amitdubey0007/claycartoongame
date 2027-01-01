import { Vector3, type MeshStandardMaterial } from 'three';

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

// View-space subject positions. Dither only foreground fragments around
// the sightline, even when a forest shares one instanced material.
export const heroView={value:new Vector3()};
export const foeView={value:new Vector3()};
const revealGLSL=`
uniform vec3 heroView,foeView;
float foreground(vec3 subject){
  if(subject.z>=-1.5)return 0.;
  float t=vViewPosition.z/(-subject.z);
  vec2 delta=vViewPosition.xy+subject.xy*t;
  float radius=.18+1.46*t;
  return (1.-smoothstep(radius*.62,radius,length(delta)))*
         smoothstep(1.18,1.65,-subject.z-vViewPosition.z);
}
`;
export const clayDetail={value:1};
export const clayWetness={value:0};

export function applyClayFinish(material: MeshStandardMaterial, style:'clay'|'water'='clay') {
 material.onBeforeCompile=shader=>{
   if(style==='clay'){
    shader.uniforms.heroView=heroView;shader.uniforms.foeView=foeView;
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',revealGLSL+`
void main() {
  float reveal=max(foreground(heroView),foreground(foeView));
  // A combatant may stand inside the other subject's sightline.
  if(reveal>0. && length(vViewPosition+heroView)>1.34 &&
      (foeView.z>=0. || length(vViewPosition+foeView)>1.55)){
    float pattern=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    if(pattern<reveal*.88)discard;
  }`);
   }
   shader.uniforms.clayDetail=clayDetail;shader.uniforms.clayWetness=clayWetness;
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
      float fine=.5;
      if(clayDetail>.01)fine=clayNoise(fineP);
      diffuseColor.rgb*=1.0+.086*(broad-.5)+.025*aa*(fine-.5);
      // Small, isolated thumb-smoothed patches. No concentric bump ridges or hard lines.
      float pressed=0.;
      if(clayDetail>.01){
        pressed=smoothstep(.69,.92,clayNoise(vClaySurface*2.7+vec3(7.,2.,14.)));
        float pores=.5;
        if(clayDetail>.8)pores=clayNoise(vClaySurface*35.0+vec3(3.,17.,5.));
        float feather=1.-smoothstep(.2,.9,length(fwidth(vClaySurface*35.)));
        diffuseColor.rgb*=1.0+clayDetail*feather*(.022*(pores-.5)-.038*pressed);
      }
      diffuseColor.rgb*=1.-clayWetness*.055;
   `;
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float clayDetail,clayWetness;\n'+noiseGLSL)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+pigment);
   if(style==='clay')shader.fragmentShader=shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        // Soft waxy edge response in view space. Preserve dark pigments and
        // avoid outlining small triangles in the distance.
        vec3 clayView=normalize(vViewPosition);
        float grazing=1.0-clamp(dot(normal,clayView),0.,1.);
        float upper=clamp(.42+.53*normal.y-.21*normal.x,0.,1.);
        float velvet=grazing*grazing*upper*(.055+.085*clayDetail);
        vec3 waxColor=sqrt(max(diffuseColor.rgb,vec3(0.)));
        // A soft backlit rim on rolled edges, cooler on wet clay.
        vec3 rimTint=mix(vec3(1.,.89,.73),vec3(.72,.9,1.),clayWetness);
        float scatter=1.+.34*aa*(1.-pressed);
        outgoingLight+=rimTint*waxColor*velvet*scatter;
        outgoingLight+=diffuseColor.rgb*vec3(.028,.014,.009)*max(0.,-normal.y);
        #include <opaque_fragment>`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+clayDetail*(.035*aa*(fine-.5)-.06*pressed)-clayWetness*.17,.44,1.);');
 };
 material.customProgramCacheKey=()=> 'soft-clay-310-'+style;
}
