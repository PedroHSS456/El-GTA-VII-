// Chão molhado: poças, reflexo plano e as lâmpadas que só acendem à noite.
import * as THREE from 'three';
import { env } from './env.js';

const GROUND = 0.02; // altura do asfalto
const empty = new THREE.DataTexture(new Uint8Array(4), 1, 1);
empty.needsUpdate = true;
export const wet = {
  amount: { value: 0 }, time: { value: 0 }, lamps: { value: 0 },
  map: { value: empty }, matrix: { value: new THREE.Matrix4() }, mirror: { value: 0 },
};

export function wetInject(s) {
  Object.assign(s.uniforms, { wetAmount: wet.amount, wetTime: wet.time, reflMap: wet.map, reflMatrix: wet.matrix, reflOn: wet.mirror });
  s.vertexShader = 'varying vec3 wW, wN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwW = position; wN = normal;');
  s.fragmentShader = `uniform float wetAmount, wetTime, reflOn; uniform sampler2D reflMap; uniform mat4 reflMatrix; varying vec3 wW, wN;
    float wHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float wNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(wHash(i), wHash(i+vec2(1,0)), f.x), mix(wHash(i+vec2(0,1)), wHash(i+vec2(1,1)), f.x), f.y); }
    // anéis das gotas batendo na água
    vec2 wRipple(vec2 p){
      vec2 cell = floor(p), f = fract(p) - .5; float h = wHash(cell), t = fract(wetTime * 1.3 + h);
      vec2 d = f - (vec2(h, wHash(cell + 7.)) - .5) * .5; float r = length(d);
      return d / max(r, .001) * sin((r - t * .4) * 55.) * smoothstep(.07, 0., abs(r - t * .4)) * (1. - t);
    }
  ` + s.fragmentShader.replace('#include <opaque_fragment>', `
    if (wetAmount > .01 && wN.y > .9 && wW.y < .25) {
      vec3 base = diffuseColor.rgb;
      float soil = step(base.r * .97, base.g) * step(base.b * 1.15, base.g); // grama e mato encharcam, mas quase não empoçam
      float n = wNoise(wW.xz * .33) * .7 + wNoise(wW.xz * 1.1) * .3;
      float pud = smoothstep(.66, .72, n) * wetAmount * (1. - soil * .85);
      outgoingLight *= 1. - wetAmount * .18 - pud * .12;
      vec3 eye = normalize(cameraPosition - wW);
      float fres = .04 + .96 * pow(1. - clamp(eye.y, 0., 1.), 4.);
      if (reflOn > .5 && wW.y < .08) {
        vec2 rip = wRipple(wW.xz * 2.2) + wRipple(wW.xz * 3.1 + 17.);
        vec4 q = reflMatrix * vec4(wW, 1.);
        vec2 uv = q.xy / q.w + rip * .006 * pud;
        vec2 o = vec2(.003, .011) * (1. - pud); // fora da poça o reflexo borra
        vec3 ref = (texture2D(reflMap, uv).rgb * 2. + texture2D(reflMap, uv + o).rgb + texture2D(reflMap, uv - o).rgb) * .25;
        outgoingLight = mix(outgoingLight, ref * .95, clamp(pud * (.4 + fres * .55) + wetAmount * (1. - soil) * (.06 + fres * .3), 0., .9));
      }
    }
    #include <opaque_fragment>`);
}

// de dia, janelas e letreiros viram vidro apagado; vaga-lumes somem
export function lampInject(s) {
  s.uniforms.lamps = wet.lamps;
  s.fragmentShader = 'uniform float lamps;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 k = vColor.rgb;
    if (lamps < .5 && k.g > k.r && k.b < k.g * .5) discard;
    float l = dot(k, vec3(.3, .5, .2));
    vec3 off = k.r > k.g * 3. ? k * .45 : mix(vec3(l), k, .15) * vec3(.2, .25, .32);
    diffuseColor.rgb = mix(off, k * diffuse, lamps);`);
}

// mar e pântano: espelho com ondas
export function waterMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0x1d5a66 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { wetTime: wet.time, reflMap: wet.map, reflMatrix: wet.matrix, reflOn: wet.mirror, skyLow: env.low });
    s.vertexShader = 'varying vec3 wW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwW = position;');
    s.fragmentShader = `uniform float wetTime, reflOn; uniform sampler2D reflMap; uniform mat4 reflMatrix; uniform vec3 skyLow; varying vec3 wW;
    ` + s.fragmentShader.replace('#include <opaque_fragment>', `
      float t = wetTime;
      vec2 wave = vec2(sin(wW.x * .9 + t * 1.3) + sin(wW.z * 1.7 - t * 1.1) * .6, cos(wW.z * .7 + t) + cos((wW.x + wW.z) * 1.3 + t * 1.6) * .6);
      vec3 eye = normalize(cameraPosition - wW);
      float f = .12 + .88 * pow(1. - clamp(eye.y, 0., 1.), 3.);
      vec3 ref = skyLow;
      if (reflOn > .5) { vec4 q = reflMatrix * vec4(wW, 1.); ref = texture2D(reflMap, q.xy / q.w + wave * .006).rgb; }
      outgoingLight = mix(outgoingLight, ref, f);
      #include <opaque_fragment>`);
  };
  return m;
}

export class Reflection {
  constructor() {
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.camera = new THREE.PerspectiveCamera();
    this.v = new THREE.Vector3(); this.point = new THREE.Vector3(); this.plane = new THREE.Plane(); this.clip = new THREE.Vector4(); this.q = new THREE.Vector4(); this.size = new THREE.Vector2();
  }

  off() { wet.mirror.value = 0; wet.map.value = empty; }

  // desenha o mundo visto "por baixo do chão"
  render(renderer, scene, camera, scale, hide, follow) {
    renderer.getDrawingBufferSize(this.size).multiplyScalar(scale).floor();
    if (this.target.width !== this.size.x || this.target.height !== this.size.y) this.target.setSize(this.size.x, this.size.y);
    const c = this.camera, v = this.v;
    camera.updateMatrixWorld();
    c.position.set(camera.position.x, 2 * GROUND - camera.position.y, camera.position.z);
    c.up.set(0, 1, 0).applyQuaternion(camera.quaternion); c.up.y *= -1;
    camera.getWorldDirection(v); v.y *= -1;
    c.lookAt(v.add(c.position));
    c.updateMatrixWorld();
    c.projectionMatrix.copy(camera.projectionMatrix);
    wet.matrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // corta tudo que está abaixo do chão (plano oblíquo)
    this.plane.setFromNormalAndCoplanarPoint(v.set(0, 1, 0), this.point.set(0, GROUND, 0)).applyMatrix4(c.matrixWorldInverse);
    const p = c.projectionMatrix.elements, k = this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant);
    this.q.set((Math.sign(k.x) + p[8]) / p[0], (Math.sign(k.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    k.multiplyScalar(2 / k.dot(this.q));
    p[2] = k.x; p[6] = k.y; p[10] = k.z + 0.997; p[14] = k.w;

    this.off();
    const shown = hide.filter((o) => o.visible);
    for (const o of shown) o.visible = false;
    follow.position.copy(c.position); follow.updateMatrixWorld(true);
    renderer.setRenderTarget(this.target); renderer.render(scene, c);
    follow.position.copy(camera.position);
    for (const o of shown) o.visible = true;
    wet.map.value = this.target.texture; wet.mirror.value = 1;
  }
}
