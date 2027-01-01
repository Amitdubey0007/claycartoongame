import assert from 'node:assert/strict';
import * as T from 'three';
import {applyClayFinish} from '../src/game/clayFinish.ts';
for(const mode of ['clay','water'] as const){
 const mat=new T.MeshStandardMaterial();
 applyClayFinish(mat,mode);
 const standard=T.ShaderLib.standard;
 const shader={...standard,uniforms:{...standard.uniforms}};
 mat.onBeforeCompile(shader,{} as T.WebGLRenderer);
 assert.ok(shader.vertexShader.includes('vClaySurface=position'));
 assert.ok(shader.fragmentShader.includes('float clayNoise'));
 assert.equal(shader.fragmentShader.includes('foreground(heroView)'),mode==='clay');
 assert.equal(shader.fragmentShader.includes('pattern<reveal'),mode==='clay');
 assert.ok(shader.fragmentShader.includes('#include <color_fragment>'));
 assert.ok(!shader.fragmentShader.includes('float ridge='));
 assert.ok(!shader.fragmentShader.includes('dFdx(relief)'));
 assert.equal(shader.fragmentShader.split('#include <normal_fragment_maps>').length,standard.fragmentShader.split('#include <normal_fragment_maps>').length);
 assert.equal(mat.customProgramCacheKey(),'soft-clay-310-'+mode);
 assert.equal(shader.fragmentShader.includes('float velvet='),mode==='clay');
 if(mode==='clay')assert.ok(shader.fragmentShader.includes('if(clayDetail>.8)pores='));
}
console.log('Clay and water use smooth 3D pigment without periodic raised ridges.');
