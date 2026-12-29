// Ruído procedural aplicado a chão, fachadas, objetos e carros.
export const NOISE_GLSL = `
  float gHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float gNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(gHash(i), gHash(i+vec3(1,0,0)), f.x), mix(gHash(i+vec3(0,1,0)), gHash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(gHash(i+vec3(0,0,1)), gHash(i+vec3(1,0,1)), f.x), mix(gHash(i+vec3(0,1,1)), gHash(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float gGrime(vec3 p){ return .64 + .42 * gNoise(p * .55) + .2 * gNoise(p * 2.6) + .12 * gNoise(p * 11.); }
`;

export function noiseInject(s) {
  s.vertexShader = 'varying vec3 nW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      nW = (instanceMatrix * vec4(position, 1.)).xyz;
    #else
      nW = (modelMatrix * vec4(position, 1.)).xyz;
    #endif`);
  // carros em movimento: o ruído acompanha a peça, não o mundo
  s.fragmentShader = 'varying vec3 nW;\n' + NOISE_GLSL + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= gGrime(nW);');
}
