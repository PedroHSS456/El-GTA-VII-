import * as THREE from 'three';

// Sistema independente de pbr.js. Usa materiais nativos do Three.js para manter
// compatibilidade com o pipeline de iluminação já existente no jogo.
export class PBRMaterialSystem {
  constructor(renderer, opts = {}) {
    this.renderer = renderer;
    this.assetPath = opts.assetPath || 'assets/materials/';
    this.maxAnisotropy = opts.maxAnisotropy || renderer?.capabilities?.getMaxAnisotropy?.() || 1;
    this.defaultEnvMap = opts.defaultEnvMap || null;
    this.materials = new Map();
    this.textureCache = new Map();
    this._texturePromises = new Map();
    this._time = 0;
    this._wetness = 0;
    this._emissiveGlobalScale = 1;
    this._whiteTex = this._solidTexture(255, 255, 255, 255);
    this._blackTex = this._solidTexture(0, 0, 0, 255);
    this._normalTex = this._solidTexture(128, 128, 255, 255);
  }

  _solidTexture(r, g, b, a) {
    const tex = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1, THREE.RGBAFormat);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  _loadTexture(file, kind = 'data') {
    if (!file) return Promise.resolve(null);
    if (this.textureCache.has(file)) return Promise.resolve(this.textureCache.get(file));
    if (this._texturePromises.has(file)) return this._texturePromises.get(file);
    const promise = new Promise((resolve) => {
      const loader = new THREE.TextureLoader();
      loader.setPath(this.assetPath);
      loader.load(file, (texture) => {
        texture.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = Math.min(4, this.maxAnisotropy);
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        this.textureCache.set(file, texture);
        resolve(texture);
      }, undefined, (error) => {
        console.warn('[MaterialSystem] Textura indisponível:', file, error);
        resolve(kind === 'normal' ? this._normalTex : kind === 'emissive' ? this._blackTex : this._whiteTex);
      });
    });
    this._texturePromises.set(file, promise);
    return promise;
  }

  async create(cfg = {}) {
    if (!cfg.name) throw new Error('Material precisa de um nome.');
    if (this.materials.has(cfg.name)) return this.materials.get(cfg.name);
    const c = { type: 'physical', color: 0xffffff, metalness: 0, roughness: 0.5,
      emissive: 0x000000, emissiveIntensity: 0, wetnessScale: 0,
      wetRoughness: 0.12, wetMetalness: 0.85, ...cfg };
    const [map, normalMap, roughnessMap, metalnessMap, emissiveMap, aoMap] = await Promise.all([
      this._loadTexture(c.map, 'color'),
      this._loadTexture(c.normalMap, 'normal'),
      this._loadTexture(c.roughnessMap),
      this._loadTexture(c.metalnessMap),
      this._loadTexture(c.emissiveMap, 'emissive'),
      this._loadTexture(c.aoMap),
    ]);
    const Physical = c.type === 'physical' && THREE.MeshPhysicalMaterial;
    const Material = Physical || THREE.MeshStandardMaterial;
    const options = {
      name: c.name, color: c.color, metalness: c.metalness, roughness: c.roughness,
      map, normalMap, roughnessMap, metalnessMap, emissive: c.emissive,
      emissiveIntensity: c.emissiveIntensity * this._emissiveGlobalScale,
      emissiveMap, aoMap, aoMapIntensity: c.aoMapIntensity ?? 1,
      side: c.side ?? THREE.FrontSide, alphaTest: c.alphaTest ?? 0,
      transparent: !!c.transparent, depthWrite: c.depthWrite ?? true,
      vertexColors: !!c.vertexColors, envMap: this.defaultEnvMap,
      envMapIntensity: c.envMapIntensity ?? 1,
    };
    if (Physical) Object.assign(options, {
      clearcoat: c.clearcoat ?? 0, clearcoatRoughness: c.clearcoatRoughness ?? 0,
      sheen: c.sheen ?? 0, sheenColor: c.sheenColor ?? 0xffffff,
      sheenRoughness: c.sheenRoughness ?? 0.5,
      transmission: c.transmission ?? 0, thickness: c.thickness ?? 0,
      ior: c.ior ?? 1.5, iridescence: c.iridescence ?? 0,
      iridescenceIOR: c.iridescenceIOR ?? 1.3,
      iridescenceThicknessRange: c.iridescenceThicknessRange || [100, 400],
    });
    const material = new Material(options);
    material.userData = { ...(material.userData || {}), materialSystem: true, cfg: c,
      baseEmissiveIntensity: c.emissiveIntensity, baseRoughness: c.roughness,
      baseMetalness: c.metalness };
    this.materials.set(c.name, material);
    return material;
  }

  async createFromPreset(preset, overrides = {}) {
    const base = typeof preset === 'function' ? preset() : preset;
    return this.create({ ...base, ...overrides });
  }

  async cloneMaterial(name, overrides = {}) {
    const original = this.materials.get(name);
    if (!original) throw new Error('Material não existe: ' + name);
    const cfg = { ...original.userData.cfg, ...overrides, name: overrides.name || name + '_clone_' + Date.now() };
    return this.create(cfg);
  }

  update(dt) {
    this._time += Math.max(0, dt || 0);
    for (const material of this.materials.values()) {
      const data = material.userData;
      material.emissiveIntensity = data.baseEmissiveIntensity * this._emissiveGlobalScale;
      const cfg = data.cfg;
      const wet = THREE.MathUtils.clamp(this._wetness * (cfg.wetnessScale ?? 0), 0, 1);
      material.roughness = THREE.MathUtils.lerp(data.baseRoughness, cfg.wetRoughness ?? 0.12, wet);
      material.metalness = THREE.MathUtils.lerp(data.baseMetalness, cfg.wetMetalness ?? 0.85, wet);
    }
  }

  setWetness(value) { this._wetness = THREE.MathUtils.clamp(Number(value) || 0, 0, 1); }
  setEmissiveGlobalScale(value) { this._emissiveGlobalScale = THREE.MathUtils.clamp(Number(value) || 0, 0, 1); }
  getWetness() { return this._wetness; }
  getEmissiveGlobalScale() { return this._emissiveGlobalScale; }
  get(name) { return this.materials.get(name); }
  list() { return Array.from(this.materials.keys()); }

  remove(name) {
    const material = this.materials.get(name);
    if (!material) return false;
    material.dispose();
    this.materials.delete(name);
    return true;
  }

  dispose() {
    for (const material of this.materials.values()) material.dispose();
    for (const texture of this.textureCache.values()) texture.dispose();
    this.materials.clear();
    this.textureCache.clear();
    this._texturePromises.clear();
    this._whiteTex.dispose();
    this._blackTex.dispose();
    this._normalTex.dispose();
  }

  static Presets = {
    carPaint: (color = 0xff2200) => ({ name: 'car_paint_' + color.toString(16), type: 'physical', color, metalness: 0.92, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04, wetnessScale: 0.8, wetRoughness: 0.035, wetMetalness: 0.98 }),
    carPearl: (color = 0xffffff) => ({ name: 'car_pearl_' + color.toString(16), type: 'physical', color, metalness: 0.78, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.35, iridescenceThicknessRange: [200, 600], wetnessScale: 0.7 }),
    carGlass: () => ({ name: 'car_glass', type: 'physical', color: 0x172735, roughness: 0.08, transmission: 0.65, thickness: 0.25, ior: 1.52, transparent: true, depthWrite: false }),
    tire: () => ({ name: 'tire_rubber', type: 'standard', color: 0x171717, roughness: 0.92, normalMap: 'tire_normal.png', roughnessMap: 'tire_rough.png', wetnessScale: 0.45, wetRoughness: 0.48 }),
    chrome: () => ({ name: 'chrome', type: 'physical', color: 0xe8edf2, metalness: 1, roughness: 0.08, clearcoat: 0.35 }),
    plasticInterior: (color = 0x222222) => ({ name: 'plastic_' + color.toString(16), type: 'standard', color, roughness: 0.72 }),
    fabric: (color = 0x332211) => ({ name: 'fabric_' + color.toString(16), type: 'physical', color, roughness: 0.94, sheen: 0.45, sheenRoughness: 0.45 }),
    brushedMetal: () => ({ name: 'brushed_metal', type: 'physical', color: 0xc4c9ce, metalness: 0.88, roughness: 0.32, normalMap: 'brushed_normal.png', roughnessMap: 'brushed_rough.png' }),
    emissiveStrong: (color = 0xff6600, intensity = 5) => ({ name: 'emissive_' + color.toString(16), type: 'physical', color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: 0.8 }),
    skin: (color = 0xffccaa) => ({ name: 'skin_' + color.toString(16), type: 'physical', color, roughness: 0.48, sheen: 0.12, sheenColor: 0xffaa88, wetnessScale: 0.25 }),
    asphalt: () => ({ name: 'asphalt', type: 'standard', color: 0x45454a, roughness: 0.94, normalMap: 'asphalt_normal.png', roughnessMap: 'asphalt_rough.png', aoMap: 'asphalt_ao.png', wetnessScale: 1, wetRoughness: 0.28 }),
    concrete: () => ({ name: 'concrete', type: 'standard', color: 0x99958e, roughness: 0.86, normalMap: 'concrete_normal.png', roughnessMap: 'concrete_rough.png', wetnessScale: 0.8, wetRoughness: 0.4 }),
    rustedMetal: () => ({ name: 'rusted_metal', type: 'standard', color: 0x884c2d, metalness: 0.55, roughness: 0.82, normalMap: 'rust_normal.png', roughnessMap: 'rust_rough.png', wetnessScale: 0.5 }),
    waterPuddle: () => ({ name: 'water_puddle', type: 'physical', color: 0x243d50, metalness: 0.12, roughness: 0.045, clearcoat: 1, clearcoatRoughness: 0.02 }),
    neonSign: (color = 0xff00ff, intensity = 8) => ({ name: 'neon_' + color.toString(16), type: 'physical', color: 0x080808, emissive: color, emissiveIntensity: intensity, roughness: 0.8 }),
    headlight: (color = 0xffffee, intensity = 7) => ({ name: 'headlight_' + color.toString(16), type: 'physical', color: 0x080808, emissive: color, emissiveIntensity: intensity, roughness: 0.15, clearcoat: 1 }),
    taillight: (intensity = 6) => ({ name: 'taillight_' + intensity, type: 'physical', color: 0x080808, emissive: 0xff160c, emissiveIntensity: intensity, roughness: 0.2, clearcoat: 1 }),
    signRetro: () => ({ name: 'sign_retro', type: 'physical', color: 0xffffff, roughness: 0.82, emissive: 0x777777, emissiveIntensity: 0.25 }),
    foliage: (color = 0x448822) => ({ name: 'foliage_' + color.toString(16), type: 'standard', color, roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.5, wetnessScale: 0.4 }),
    treeBark: () => ({ name: 'tree_bark', type: 'standard', color: 0x443322, roughness: 0.96, normalMap: 'bark_normal.png', wetnessScale: 0.65 }),
    sand: () => ({ name: 'sand', type: 'standard', color: 0xddccaa, roughness: 1, normalMap: 'sand_normal.png', wetnessScale: 0.5, wetRoughness: 0.62 }),
    grassBlade: (color = 0x66aa33) => ({ name: 'grass_' + color.toString(16), type: 'standard', color, roughness: 0.88, side: THREE.DoubleSide, alphaTest: 0.3, wetnessScale: 0.4 }),
  };
}

export default PBRMaterialSystem;
