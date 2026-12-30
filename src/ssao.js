// SSAO compacto para o pipeline de pós-processamento existente.
// Amostragem em espaço de tela + blur bilateral, compatível com GLSL ES 1.00.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export class SSAO {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = true;
    this.quality = 'medium';
    this.intensity = 1.25;
    this.radius = 3.0;
    this.size = new THREE.Vector2();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.aoRT = this.makeTarget();
    this.blurRT = this.makeTarget();
    this.aoMaterial = new THREE.ShaderMaterial({
      uniforms: {
        depthMap: { value: null }, resolution: { value: new THREE.Vector2(1, 1) },
        nearPlane: { value: 0.1 }, farPlane: { value: 900 },
        radius: { value: this.radius }, intensity: { value: this.intensity },
        samples: { value: 8 }
      },
      vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D depthMap;
        uniform vec2 resolution;
        uniform float nearPlane, farPlane, radius, intensity;
        uniform int samples;
        varying vec2 vUv;
        float linearDepth(float d) {
          return (nearPlane * farPlane) / max(farPlane - d * (farPlane - nearPlane), 0.0001);
        }
        void main() {
          float centerRaw = texture2D(depthMap, vUv).r;
          if (centerRaw >= 0.99999) { gl_FragColor = vec4(1.0); return; }
          float center = linearDepth(centerRaw);
          vec2 px = 1.0 / resolution;
          float occ = 0.0;
          float weight = 0.0;
          for (int i = 0; i < 12; i++) {
            if (i >= samples) break;
            float angle = float(i) * 2.399963;
            float ring = 0.55 + 0.45 * mod(float(i), 3.0) / 2.0;
            vec2 offset = vec2(cos(angle), sin(angle)) * px * radius * ring;
            vec2 uv = clamp(vUv + offset, vec2(0.001), vec2(0.999));
            float raw = texture2D(depthMap, uv).r;
            float sampleZ = linearDepth(raw);
            float delta = center - sampleZ;
            float rangeWeight = 1.0 - smoothstep(0.0, max(center * 0.18, 0.08), abs(delta));
            float nearer = step(0.025, delta) * rangeWeight;
            occ += nearer;
            weight += 1.0;
          }
          float ao = 1.0 - (occ / max(weight, 1.0)) * intensity;
          ao = clamp(ao, 0.35, 1.0);
          gl_FragColor = vec4(vec3(ao), 1.0);
        }`
    });
    this.blurMaterial = new THREE.ShaderMaterial({
      uniforms: {
        aoMap: { value: this.aoRT.texture }, depthMap: { value: null },
        resolution: { value: new THREE.Vector2(1, 1) }
      },
      vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D aoMap, depthMap;
        uniform vec2 resolution;
        varying vec2 vUv;
        void main() {
          float centerD = texture2D(depthMap, vUv).r;
          float centerAO = texture2D(aoMap, vUv).r;
          vec2 px = 1.0 / resolution;
          vec4 sum = vec4(centerAO, 0.0, 0.0, 0.0);
          float wsum = 1.0;
          for (int i = 0; i < 4; i++) {
            vec2 dir = i == 0 ? vec2(1.0,0.0) : i == 1 ? vec2(-1.0,0.0) : i == 2 ? vec2(0.0,1.0) : vec2(0.0,-1.0);
            vec2 uv = clamp(vUv + dir * px * 1.5, vec2(0.001), vec2(0.999));
            float d = texture2D(depthMap, uv).r;
            float a = texture2D(aoMap, uv).r;
            float w = exp(-abs(d - centerD) * 180.0);
            sum.x += a * w;
            wsum += w;
          }
          float result = sum.x / wsum;
          gl_FragColor = vec4(vec3(result), 1.0);
        }`
    });
    this.resize();
  }

  makeTarget() {
    return new THREE.WebGLRenderTarget(2, 2, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat, type: THREE.UnsignedByteType,
      depthBuffer: false, stencilBuffer: false
    });
  }

  setQuality(q) {
    this.quality = q;
    const values = { off: [false, 0, 0], low: [true, 3, 0.8], medium: [true, 5, 1], high: [true, 12, 1.25] };
    const v = values[q] || values.medium;
    this.enabled = v[0];
    if (!this.enabled) return;
    this.aoMaterial.uniforms.samples.value = v[1];
    this.intensity = v[2];
    this.aoMaterial.uniforms.intensity.value = this.intensity;
  }

  setIntensity(v) {
    this.intensity = THREE.MathUtils.clamp(v, 0, 2.5);
    this.aoMaterial.uniforms.intensity.value = this.intensity;
  }
  setRadius(v) {
    this.radius = THREE.MathUtils.clamp(v, 1, 8);
    this.aoMaterial.uniforms.radius.value = this.radius;
  }

  resize() {
    this.renderer.getDrawingBufferSize(this.size);
    const q = this.quality === 'high' ? 2 : 3, w = Math.max(2, Math.floor(this.size.x / q));
    const h = Math.max(2, Math.floor(this.size.y / q));
    this.aoRT.setSize(w, h);
    this.blurRT.setSize(w, h);
    this.aoMaterial.uniforms.resolution.value.set(this.size.x, this.size.y);
    this.blurMaterial.uniforms.resolution.value.set(w, h);
  }

  render(depthTexture, camera) {
    if (!this.enabled || !depthTexture) return null;
    const r = this.renderer;
    const prev = r.getRenderTarget();
    const u = this.aoMaterial.uniforms;
    u.depthMap.value = depthTexture;
    u.nearPlane.value = camera.near;
    u.farPlane.value = camera.far;
    this.quad.material = this.aoMaterial;
    r.setRenderTarget(this.aoRT);
    r.clear();
    r.render(this.scene, this.camera);
    this.blurMaterial.uniforms.aoMap.value = this.aoRT.texture;
    this.blurMaterial.uniforms.depthMap.value = depthTexture;
    this.quad.material = this.blurMaterial;
    r.setRenderTarget(this.blurRT);
    r.clear();
    r.render(this.scene, this.camera);
    r.setRenderTarget(prev);
    return this.blurRT.texture;
  }

  dispose() {
    this.aoRT.dispose(); this.blurRT.dispose();
    this.aoMaterial.dispose(); this.blurMaterial.dispose();
    this.quad.geometry.dispose();
  }
}
export default SSAO;
