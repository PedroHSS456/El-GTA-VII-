// Pós-processamento leve para celular: bloom das luzes, raios de sol volumétricos e correção de cor.
// Na qualidade "Baixa" nada disso roda.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false });
const target = (opt = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...opt });

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.main = target({ depthBuffer: true, samples: 0, depthTexture: new THREE.DepthTexture(4, 4) });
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
      void main(){ vec3 c = texture2D(map, vUv).rgb; float m = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c * clamp((m - limit) * 2.5, 0., 1.), 1.); }`, { map: { value: this.main.texture }, limit: { value: 1 } });

    // marcha em direção ao sol somando só o céu visível (o que não tem geometria na frente)
    this.shaft = pass(`uniform sampler2D depth; uniform vec2 sun; uniform float aspect;
      void main(){ vec2 d = (sun - vUv) / 16.; vec2 p = vUv; float sum = 0., w = 1.;
        for (int i = 0; i < 16; i++) { p += d;
          float sky = step(0.99999, texture2D(depth, p).r);
          vec2 q = (p - sun) * vec2(aspect, 1.);
          sum += sky * w * exp(-dot(q, q) * 14.); w *= .91; }
        gl_FragColor = vec4(vec3(sum / 8.), 1.); }`, { depth: { value: this.main.depthTexture }, sun: { value: new THREE.Vector2() }, aspect: { value: 1 } });

    this.final = pass(`uniform sampler2D map, bloomA, bloomB, rays; uniform vec3 sunColor, shadowTint, lightTint; uniform float bloom, shaft, sat, time, grade;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        c += (texture2D(bloomA, vUv).rgb * .75 + texture2D(bloomB, vUv).rgb) * bloom;
        c += texture2D(rays, vUv).r * sunColor * shaft;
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
      grade: { value: 1 }, bloom: { value: 1 }, shaft: { value: 0 }, sat: { value: 1 }, time: { value: 0 },
    });
    this.tmp = new THREE.Vector3(); this.size = new THREE.Vector2();
  }

  setSamples(n) { if (this.main.samples !== n) { this.main.samples = n; this.main.dispose(); } }

  resize() {
    this.renderer.getDrawingBufferSize(this.size);
    const w = this.size.x, h = this.size.y;
    this.main.setSize(w, h);
    for (const t of [this.light, this.a, this.b, this.rays]) t.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2));
    for (const t of [this.c, this.d]) t.setSize(Math.max(2, w >> 3), Math.max(2, h >> 3));
    this.shaft.uniforms.aspect.value = w / h;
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

    // separa só o que brilha, em baixa resolução
    if (fx.bloom) {
      this.bright.uniforms.limit.value = 0.98 - sky.night * 0.45;
      this.draw(this.bright, this.light);
      this.gauss(this.light, this.b, this.a);
      this.gauss(this.a, this.d, this.c);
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
    u.bloom.value = fx.bloom ? 0.22 + night * 0.4 : 0;
    u.grade.value = fx.grading ? 1 : 0;
    u.sat.value = 1.08 + warm * 0.12 - sky.rain * 0.25;
    // sombras azul-petróleo e luzes quentes: o "filme" do jogo
    u.shadowTint.value.setRGB(0.92 - night * 0.08, 0.99, 1.1 + night * 0.08);
    u.lightTint.value.setRGB(1.06 + warm * 0.06, 1.0, 0.93 - warm * 0.05);
    u.time.value = time % 10;
    this.draw(this.final, null);
  }
}
