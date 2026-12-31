// Pós-processamento leve para celular: bloom das luzes, raios de sol volumétricos e correção de cor.
// Na qualidade "Baixa" nada disso roda.
import * as THREE from 'three';
import { SSAO } from './ssao.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false });
const target = (opt = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...opt });

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.ssao = new SSAO(renderer);
    this.main = target({ depthBuffer: true, samples: 0, depthTexture: new THREE.DepthTexture(4, 4) });
    this.historyA = target(); this.historyB = target();
    this.historyRead = this.historyA; this.historyWrite = this.historyB;
    this.historyValid = false; this.previousViewProjection = new THREE.Matrix4();
    this.currentViewProjection = new THREE.Matrix4();
    this.light = target();
    this.a = target(); this.b = target(); this.c = target(); this.d = target(); this.rays = target();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.scene = new THREE.Scene(); this.scene.add(this.quad);

    this.blur = pass(`uniform sampler2D map; uniform vec2 step;
      void main(){ vec3 c = texture2D(map, vUv).rgb * .227;
        c += (texture2D(map, vUv + step*1.385).rgb + texture2D(map, vUv - step*1.385).rgb) * .316;
        c += (texture2D(map, vUv + step*3.23).rgb + texture2D(map, vUv - step*3.23).rgb) * .07;
        gl_FragColor = vec4(c, 1.); }`, { map: { value: null }, step: { value: new THREE.Vector2() } });

    this.bright = pass(`uniform sampler2D map; uniform float limit;
      void main(){ vec3 c = texture2D(map, vUv).rgb;
        float m = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c * smoothstep(limit, limit + .8, m), 1.); }`, { map: { value: this.main.texture }, limit: { value: 1 } });

    // marcha em direção ao sol somando só o céu visível (o que não tem geometria na frente)
    this.shaft = pass(`uniform sampler2D depth; uniform vec2 sun; uniform float aspect; uniform int steps;
      void main(){ vec2 d = (sun - vUv) / float(steps); vec2 p = vUv + d * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); float sum = 0., w = 1., fade = pow(.91, 16. / float(steps));
        for (int i = 0; i < 24; i++) { if (i >= steps) break; p += d;
          float sky = step(0.99999, texture2D(depth, p).r);
          vec2 q = (p - sun) * vec2(aspect, 1.);
          sum += sky * w * exp(-dot(q, q) * 14.); w *= fade; }
        gl_FragColor = vec4(vec3(sum / (float(steps) * .5)), 1.); }`, { depth: { value: this.main.depthTexture }, sun: { value: new THREE.Vector2() }, aspect: { value: 1 }, steps: { value: 16 } });

    
    this.temporal = pass(`uniform sampler2D currentFrame, historyFrame, depthFrame;
      uniform mat4 inverseProjection, cameraWorld, previousViewProjection;
      uniform vec2 resolution;
      uniform float historyValid, strength;
      void main() {
        vec4 current = texture2D(currentFrame, vUv);
        if (historyValid < 0.5) { gl_FragColor = current; return; }
        float depth = texture2D(depthFrame, vUv).r;
        if (depth >= 0.999999) { gl_FragColor = current; return; }
        vec4 clip = vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
        vec4 viewPos = inverseProjection * clip;
        viewPos /= max(abs(viewPos.w), 0.000001);
        vec4 worldPos = cameraWorld * viewPos;
        vec4 previousClip = previousViewProjection * worldPos;
        if (previousClip.w <= 0.000001) { gl_FragColor = current; return; }
        vec2 previousUv = previousClip.xy / previousClip.w * 0.5 + 0.5;
        if (previousUv.x < 0.001 || previousUv.x > 0.999 ||
            previousUv.y < 0.001 || previousUv.y > 0.999) {
          gl_FragColor = current; return;
        }
        vec3 lo = current.rgb, hi = current.rgb;
        vec2 px = 1.0 / resolution;
        for (int x = -1; x <= 1; x++) {
          for (int y = -1; y <= 1; y++) {
            vec3 sampleColor = texture2D(currentFrame,
              clamp(vUv + vec2(float(x), float(y)) * px, vec2(0.0), vec2(1.0))).rgb;
            lo = min(lo, sampleColor); hi = max(hi, sampleColor);
          }
        }
        vec3 history = texture2D(historyFrame, previousUv).rgb;
        history = clamp(history, lo, hi);
        gl_FragColor = vec4(mix(current.rgb, history, strength), current.a);
      }`,
      { currentFrame: { value: null }, historyFrame: { value: null }, depthFrame: { value: this.main.depthTexture },
        inverseProjection: { value: new THREE.Matrix4() }, cameraWorld: { value: new THREE.Matrix4() },
        previousViewProjection: { value: new THREE.Matrix4() }, resolution: { value: new THREE.Vector2(1, 1) },
        historyValid: { value: 0 }, strength: { value: 0.82 } });

    this.final = pass(`uniform sampler2D map, bloomA, bloomB, rays; uniform vec3 sunColor, shadowTint, lightTint; uniform vec2 px, motion; uniform float fxaa;
      uniform float bloom, shaft, sat, time, grade, wide, aoStrength; uniform sampler2D aoMap; uniform int taps;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
      float luma(vec3 c){ return dot(c / (1. + c), vec3(.299, .587, .114)); }
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        float ambientOcclusion = texture2D(aoMap, vUv).r;
        c *= mix(1.0, ambientOcclusion, aoStrength);
        if (fxaa > .5) { // suaviza só onde há degrau
          float m = luma(c), nw = luma(texture2D(map, vUv + px*vec2(-1,-1)).rgb), ne = luma(texture2D(map, vUv + px*vec2(1,-1)).rgb),
            sw = luma(texture2D(map, vUv + px*vec2(-1,1)).rgb), se = luma(texture2D(map, vUv + px*vec2(1,1)).rgb);
          float lo = min(m, min(min(nw,ne), min(sw,se))), hi = max(m, max(max(nw,ne), max(sw,se)));
          if (hi - lo > .05) {
            vec2 dir = vec2((sw+se) - (nw+ne), (nw+sw) - (ne+se));
            dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + .03), -3., 3.) * px;
            c = (texture2D(map, vUv + dir*.17).rgb + texture2D(map, vUv - dir*.17).rgb + texture2D(map, vUv + dir*.5).rgb + texture2D(map, vUv - dir*.5).rgb) * .25;
          }
        }
        if (dot(motion, motion) > 1e-6) {
          for (int i = 1; i < 10; i++) { if (i >= taps) break; c += texture2D(map, vUv + motion * (float(i) / float(taps - 1) - .5)).rgb; }
          c /= float(taps);
        }
        c += (texture2D(bloomA, vUv).rgb * .75 + texture2D(bloomB, vUv).rgb * wide) * bloom;
        c += (texture2D(rays, vUv + px*3.).r + texture2D(rays, vUv - px*3.).r + texture2D(rays, vUv + px*vec2(3,-3)).r + texture2D(rays, vUv + px*vec2(-3,3)).r) * .25 * sunColor * shaft;
        c = aces(c * 1.12);
        float l = dot(c, vec3(.2126, .7152, .0722));
        c = mix(vec3(l), c, mix(1., sat, grade));
        c *= mix(vec3(1.), mix(shadowTint, lightTint, smoothstep(0., .75, l)), grade);
        c = pow(max(c, 0.), vec3(1. / 2.2));
        c = mix(c, c*c*(3. - 2.*c), .18 * grade);
        vec2 v = vUv - .5; c *= 1. - dot(v, v) * .42 * grade;
        c += (fract(sin(dot(vUv * 913. + time, vec2(12.99, 78.23))) * 43758.5) - .5) * .016 * grade;
        gl_FragColor = vec4(c, 1.); }`, {
      map: { value: this.main.texture }, bloomA: { value: this.a.texture }, bloomB: { value: this.c.texture }, rays: { value: this.rays.texture },
      sunColor: { value: new THREE.Color() }, shadowTint: { value: new THREE.Color() }, lightTint: { value: new THREE.Color() },
      grade: { value: 1 }, wide: { value: 1 }, taps: { value: 6 }, px: { value: new THREE.Vector2() }, motion: { value: new THREE.Vector2() }, fxaa: { value: 0 }, bloom: { value: 1 }, shaft: { value: 0 }, sat: { value: 1 }, time: { value: 0 }, aoMap: { value: null }, aoStrength: { value: 0 },
    });
    // caminho curto: com os efeitos desligados, só ajusta a cor (um acesso à textura por pixel)
    this.lite = pass(`uniform sampler2D map;
      void main(){ vec3 x = texture2D(map, vUv).rgb * 1.12;
        x = clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.);
        gl_FragColor = vec4(pow(x, vec3(1. / 2.2)), 1.); }`, { map: { value: this.main.texture } });
    this.tmp = new THREE.Vector3(); this.size = new THREE.Vector2();
  }

  setSamples(n) { if (this.main.samples !== n) { this.main.samples = n; this.main.dispose(); } }

  dispose() { this.ssao.dispose(); }

  setSSAOQuality(q) { this.ssao.setQuality(q); }
  setSSAOIntensity(v) { this.ssao.setIntensity(v); }
  setSSAORadius(v) { this.ssao.setRadius(v); }

  resize() {
    this.renderer.getDrawingBufferSize(this.size);
    const w = this.size.x, h = this.size.y;
    this.main.setSize(w, h);
    this.ssao.resize();
    for (const t of [this.light, this.a, this.b, this.rays]) t.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2));
    this.historyA.setSize(w, h); this.historyB.setSize(w, h);
    this.temporal.uniforms.resolution.value.set(w, h);
    this.historyValid = false; this.temporal.uniforms.historyValid.value = 0;
    for (const t of [this.c, this.d]) t.setSize(Math.max(2, w >> 3), Math.max(2, h >> 3));
    this.shaft.uniforms.aspect.value = w / h;
    this.final.uniforms.px.value.set(1 / w, 1 / h);
  }

  draw(material, out) { this.quad.material = material; this.renderer.setRenderTarget(out); this.renderer.render(this.scene, this.camera); }

  gauss(src, tmp, out) {
    const u = this.blur.uniforms;
    u.map.value = src.texture; u.step.value.set(1 / tmp.width, 0); this.draw(this.blur, tmp);
    u.map.value = tmp.texture; u.step.value.set(0, 1 / out.height); this.draw(this.blur, out);
  }

  render(scene, camera, sky, time, fx) {
    const r = this.renderer;
    r.setRenderTarget(this.main); r.render(scene, camera);
    let sceneTexture = this.main.texture;
    const aoTexture = this.ssao.render(this.main.depthTexture, camera);
    this.final.uniforms.aoMap.value = aoTexture || this.main.texture;
    this.final.uniforms.aoStrength.value = aoTexture ? 0.72 : 0;
    if (!aoTexture && !fx.temporal && !fx.bloom && !fx.rays && !fx.grading && !fx.blur && fx.aa !== 1) { this.historyValid = false; this.draw(this.lite, null); return; }
    if (fx.temporal) {
      camera.updateMatrixWorld(true);
      this.currentViewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const tu = this.temporal.uniforms;
      tu.currentFrame.value = this.main.texture;
      tu.historyFrame.value = this.historyRead.texture;
      tu.depthFrame.value = this.main.depthTexture;
      tu.inverseProjection.value.copy(camera.projectionMatrix).invert();
      tu.cameraWorld.value.copy(camera.matrixWorld);
      tu.previousViewProjection.value.copy(this.previousViewProjection);
      tu.historyValid.value = this.historyValid ? 1 : 0;
      tu.strength.value = 0.82;
      this.draw(this.temporal, this.historyWrite);
      const swap = this.historyRead; this.historyRead = this.historyWrite; this.historyWrite = swap;
      this.previousViewProjection.copy(this.currentViewProjection);
      this.historyValid = true;
      sceneTexture = this.historyRead.texture;
    } else {
      this.historyValid = false;
      this.temporal.uniforms.historyValid.value = 0;
    }
    this.bright.uniforms.map.value = sceneTexture;
    this.final.uniforms.map.value = sceneTexture;

    // separa só o que brilha, em baixa resolução
    if (fx.bloom) {
      this.bright.uniforms.limit.value = 1.15 - sky.lamps * 0.62;
      this.draw(this.bright, this.light);
      this.gauss(this.light, this.b, this.a);
      if (fx.bloom > 1) this.gauss(this.a, this.d, this.c); // halo largo só no médio e alto
      if (fx.bloom > 2) this.gauss(this.c, this.d, this.c);
    }

    // posição do sol na tela
    camera.updateMatrixWorld();
    const p = this.tmp.copy(sky.sunDir).multiplyScalar(300).add(camera.position).project(camera);
    const facing = p.z < 1 ? Math.max(0, 1 - Math.hypot(p.x, p.y) / 2.2) : 0;
    const u = this.final.uniforms, strength = fx.rays ? facing * sky.shaft : 0;
    u.shaft.value = strength;
    if (strength > 0.01) { this.shaft.uniforms.sun.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); this.draw(this.shaft, this.rays); }

    const night = sky.night, warm = sky.golden;
    u.sunColor.value.copy(sky.sun.color);
    u.fxaa.value = fx.aa === 1 ? 1 : 0;
    u.bloom.value = [0, 0.75, 1, 1.2][fx.bloom] * (0.2 + sky.lamps * 0.34);
    u.wide.value = fx.bloom > 1 ? 1 : 0;
    u.taps.value = [2, 4, 6, 10][fx.blur];
    this.shaft.uniforms.steps.value = [8, 8, 16, 24][fx.rays];
    u.grade.value = [0, 0.6, 1, 1.35][fx.grading];
    u.sat.value = 1.08 + warm * 0.12 - sky.rain * 0.25;
    // sombras azul-petróleo e luzes quentes: o "filme" do jogo
    u.shadowTint.value.setRGB(0.92 - night * 0.08, 0.99, 1.1 + night * 0.08);
    u.lightTint.value.setRGB(1.06 + warm * 0.06, 1.0, 0.93 - warm * 0.05);
    u.time.value = time % 10;
    this.draw(this.final, null);
  }
}
