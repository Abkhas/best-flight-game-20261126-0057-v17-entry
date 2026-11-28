// plane.js — CANYON LINE v17 bush plane (fresh, my own).
// A high-wing Cessna Caravan-like bush plane, white/orange livery, tundra
// tyres, prop disc VISIBLE and spinning. Built from DISTINCT parts with
// CORRECT proportions — SCALE it, never stretch it. Not a red block, not
// broken, not a dark silhouette.
import * as THREE from 'three';

export function buildPlane() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xf2f0ea });
  const orange = new THREE.MeshLambertMaterial({ color: 0xe06a1e });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1c2733 });
  const glass = new THREE.MeshLambertMaterial({ color: 0x1e3a52, emissive: 0x0e2233 });
  const tyre = new THREE.MeshLambertMaterial({ color: 0x181818 });

  // Fuselage: cylinder along z (nose +z) + nose cone + tail cone.
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.15, 9, 14), white);
  fus.rotation.x = Math.PI / 2;
  g.add(fus);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.0, 14), white);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 5.5;
  g.add(nose);
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.6, 14), white);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.z = -5.8;
  g.add(tailCone);

  // Orange cheatline stripe along each side.
  for (const s of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 8.2), orange);
    stripe.position.set(s * 1.32, -0.1, 0.2);
    g.add(stripe);
  }

  // Windshield + side windows (dark glass, sunlit).
  const shield = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 0.5), glass);
  shield.position.set(0, 0.75, 3.6);
  shield.rotation.x = -0.35;
  g.add(shield);
  for (const s of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 1.6), glass);
    win.position.set(s * 1.3, 0.55, 2.2);
    g.add(win);
  }

  // Cargo door (slightly darker panel, left side).
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 1.4), new THREE.MeshLambertMaterial({ color: 0xd8d2c4 }));
  door.position.set(-1.34, -0.15, -0.6);
  g.add(door);

  // High wing (white) + orange tips.
  const wing = new THREE.Mesh(new THREE.BoxGeometry(13, 0.28, 2.4), white);
  wing.position.set(0, 1.65, 0.6);
  g.add(wing);
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 2.4), orange);
    tip.position.set(s * 6.0, 1.65, 0.6);
    g.add(tip);
    // Wing struts (fuselage side up to the wing).
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.3), white);
    strut.position.set(s * 1.25, 0.5, 0.6);
    strut.rotation.z = s * 0.5;
    g.add(strut);
  }

  // Tail: vertical stabilizer (orange) + horizontal stabilizer (white, orange tips).
  const vstab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 2.0), orange);
  vstab.position.set(0, 1.4, -6.2);
  vstab.rotation.x = 0.25;
  g.add(vstab);
  const hstab = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 1.4), white);
  hstab.position.set(0, 0.7, -6.4);
  g.add(hstab);
  for (const s of [-1, 1]) {
    const htip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 1.4), orange);
    htip.position.set(s * 2.1, 0.7, -6.4);
    g.add(htip);
  }

  // Prop: a semi-transparent spinning disc + spinner cone (nose +z).
  const prop = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 32),
    new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.32, side: THREE.DoubleSide }),
  );
  prop.position.set(0, 0, 6.6);
  g.add(prop);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 12), orange);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.set(0, 0, 6.7);
  g.add(spinner);
  // Two prop blades (visible through the disc at low speed).
  for (let i = 0; i < 2; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 0.08), dark);
    blade.position.set(0, 0, 6.55);
    blade.rotation.z = i * Math.PI / 2;
    g.add(blade);
  }

  // Tundra tyres (big, dark) + struts + tail wheel.
  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.38, 10, 18), tyre);
    wheel.position.set(s * 1.25, -1.9, 1.6);
    wheel.rotation.y = Math.PI / 2;
    g.add(wheel);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 0.25), dark);
    strut.position.set(s * 1.25, -1.1, 1.6);
    g.add(strut);
  }
  const tailWheel = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.18, 8, 14), tyre);
  tailWheel.position.set(0, -1.5, -5.2);
  tailWheel.rotation.y = Math.PI / 2;
  g.add(tailWheel);

  return { group: g, prop };
}
