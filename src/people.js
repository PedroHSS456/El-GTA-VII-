// Pessoas: modelo articulado com poucas peças e geometrias compartilhadas.
import * as THREE from 'three';

const geo = {
  head: new THREE.SphereGeometry(0.15, 10, 8), hair: new THREE.SphereGeometry(0.165, 10, 6, 0, 6.29, 0, 1.75),
  torso: new THREE.CylinderGeometry(0.23, 0.17, 0.6, 8).scale(1, 1, 0.65), hips: new THREE.CylinderGeometry(0.17, 0.18, 0.18, 8).scale(1, 1, 0.7),
  leg: new THREE.CylinderGeometry(0.085, 0.065, 0.82, 6).translate(0, -0.41, 0), shoe: new THREE.BoxGeometry(0.14, 0.09, 0.27).translate(0, -0.85, 0.05),
  arm: new THREE.CylinderGeometry(0.065, 0.05, 0.58, 6).translate(0, -0.29, 0), hand: new THREE.SphereGeometry(0.058, 6, 5).translate(0, -0.62, 0),
  nose: new THREE.BoxGeometry(0.035, 0.05, 0.05), eye: new THREE.BoxGeometry(0.028, 0.022, 0.02), neck: new THREE.CylinderGeometry(0.06, 0.06, 0.09, 6),
};
const mats = new Map();
const mat = (c) => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);

export function person([shirt, pants, skin, hair]) {
  const g = new THREE.Group();
  const add = (parent, k, c, x, y, z) => { const m = new THREE.Mesh(geo[k], mat(c)); m.position.set(x, y, z); parent.add(m); return m; };
  const limb = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); return p; };
  add(g, 'torso', shirt, 0, 1.2, 0); add(g, 'hips', pants, 0, 0.93, 0); add(g, 'neck', skin, 0, 1.53, 0);
  add(g, 'head', skin, 0, 1.68, 0); add(g, 'hair', hair, 0, 1.7, -0.012).rotation.x = -0.35; add(g, 'nose', skin, 0, 1.66, 0.155);
  for (const x of [-0.055, 0.055]) add(g, 'eye', '#1d1c22', x, 1.71, 0.142);
  const legs = [-0.1, 0.1].map((x) => { const p = limb(x, 0.9); add(p, 'leg', pants, 0, 0, 0); add(p, 'shoe', '#2b2a33', 0, 0, 0); return p; });
  const arms = [-0.29, 0.29].map((x) => { const p = limb(x, 1.45); add(p, 'arm', shirt, 0, 0, 0); add(p, 'hand', skin, 0, 0, 0); p.rotation.z = x * 0.3; return p; });
  g.traverse((o) => { o.castShadow = false; });
  g.userData.walk = (phase, amount) => {
    const s = Math.sin(phase) * 0.6 * amount;
    legs[0].rotation.x = s; legs[1].rotation.x = -s; arms[0].rotation.x = -s * 0.8; arms[1].rotation.x = s * 0.8;
  };
  return g;
}

export const randomLook = (r) => [r.pick(['#ff4d6d', '#27b4c9', '#ffb52e', '#f4f4f2', '#3fae6a', '#8d5cf0', '#d9534f', '#2f3440']), r.pick(['#2f4a6d', '#2b2a33', '#7a5c46', '#b9b3a8', '#44484f']), r.pick(['#f0c7a4', '#d5a07a', '#b97f5e', '#8d5a3f', '#5e3b29']), r.pick(['#2a1d18', '#1d1c22', '#6b4a3a', '#c9a14a', '#b9bcc2', '#8a3b2a'])];
