// world.js — CANYON LINE v17 canyon world (fresh, my own).
// The whole bet: red/orange canyon walls with LAYERED ROCK STRATA —
// horizontal colour bands (rust, ochre, cream, deep red) + shadows in the
// folds — naturally textured, high contrast, reads at contact-sheet size.
// Water read as flat in v16; alpine terrain read as flat in v13/v14. Rock
// strata has BUILT-IN texture: no flat plane can hide in it.
import * as THREE from 'three';

// Strata palette, bottom band first. Strong light/dark alternation so the
// bands read as stripes at contact-sheet size, not as one wash.
const STRATA = [
  0x7a2a18, // deep red
  0xb4552d, // rust
  0xe8c88a, // cream (light — the contrast band)
  0x8a2f1d, // deep red
  0xd08a3e, // ochre
  0xc98f4e, // sand
  0x6e2412, // darkest red
  0xd89a4a, // ochre light
  0xeac88e, // cream
];

function makeDustTexture() {
  // Vertical gradient + darker streaks: a dust wall, warm orange, with the
  // sun catching its top edge. Drawn on an offscreen canvas.
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.0, '#a84a12');
  grad.addColorStop(0.45, '#d06a20');
  grad.addColorStop(0.8, '#e88a38');
  grad.addColorStop(1.0, '#f6b268');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 256);
  // darker horizontal streaks (dust bands)
  g.fillStyle = 'rgba(120,50,10,0.35)';
  for (let i = 0; i < 9; i++) {
    const y = 20 + i * 26 + Math.random() * 10;
    g.fillRect(0, y, 64, 4 + Math.random() * 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCloud(scene, x, y, z, s) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  const grp = new THREE.Group();
  const blobs = [[0, 0, 0, 1], [1.1, -0.15, 0.3, 0.7], [-1.0, -0.2, -0.2, 0.75], [0.4, 0.35, -0.4, 0.6], [-0.5, 0.3, 0.4, 0.55]];
  for (const [bx, by, bz, r] of blobs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    m.position.set(bx, by, bz);
    m.scale.y = 0.45;
    grp.add(m);
  }
  grp.position.set(x, y, z);
  grp.scale.setScalar(s);
  scene.add(grp);
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x86c8ef); // bright blue sky
  scene.fog = new THREE.Fog(0xf2c184, 1500, 5200); // golden-hour haze

  // Warm golden-hour sun: high, slightly behind-left of the camera, so the
  // aircraft is lit from ABOVE and from the CAMERA side — never backlit.
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.0);
  sun.position.set(-350, 520, 420);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xbfd9e8, 0xc98a4a, 0.9));
  scene.add(new THREE.AmbientLight(0xffe8cc, 0.4));

  // Canyon floor (sand).
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(760, 5600),
    new THREE.MeshLambertMaterial({ color: 0xd9b078 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 150);
  scene.add(floor);

  // Thin bright river along the canyon floor centre.
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 5600),
    new THREE.MeshLambertMaterial({ color: 0x3a9bc4, emissive: 0x1a5a78 }),
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.4, 150);
  scene.add(river);

  // Sun-glitter path on the river (bright quads, denser near the cover z).
  const glitterMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 150; i++) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(2 + Math.random() * 3, 6 + Math.random() * 10), glitterMat);
    g.rotation.x = -Math.PI / 2;
    g.rotation.z = (Math.random() - 0.5) * 0.6;
    g.position.set((Math.random() - 0.5) * 34, 0.7, 400 + (Math.random() - 0.5) * 1700);
    scene.add(g);
  }

  // Canyon walls — stacked strata bands with a stepped profile (each band
  // juts out a different amount, so the wall face reads as layered rock
  // with shadows in the folds, not as a flat coloured plane).
  for (const side of [-1, 1]) {
    let y = 0;
    for (let i = 0; i < 9; i++) {
      const h = 26 + (i % 3) * 4;
      const depth = 64 + ((i * 7) % 18);
      const jut = (i % 2 === 0 ? 0 : -10) + ((i * 13) % 12);
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(depth, h, 5600),
        new THREE.MeshLambertMaterial({ color: STRATA[i % STRATA.length] }),
      );
      band.position.set(side * (250 + jut), y + h / 2, 150);
      scene.add(band);
      y += h;
    }
    // Rock outcrops jutting from the wall (depth cues).
    for (let k = 0; k < 5; k++) {
      const rock = new THREE.Mesh(
        new THREE.BoxGeometry(18 + Math.random() * 22, 14 + Math.random() * 18, 30 + Math.random() * 40),
        new THREE.MeshLambertMaterial({ color: STRATA[(k * 3 + 1) % STRATA.length] }),
      );
      rock.position.set(side * (215 - Math.random() * 12), 30 + k * 42, -800 + k * 620 + Math.random() * 200);
      rock.rotation.y = (Math.random() - 0.5) * 0.4;
      scene.add(rock);
    }
  }

  // Dirt strip (the landing): brown rectangle + white threshold bars.
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 500),
    new THREE.MeshLambertMaterial({ color: 0x8a6a3e }),
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.15, 1200);
  scene.add(strip);
  for (const dz of [-240, 240]) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.4, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    bar.position.set(0, 0.3, 1200 + dz);
    scene.add(bar);
  }

  // Settlement (STOP 1): adobe buildings, warm, one with a medical cross.
  const adobe = [0xc98f5e, 0xb87a45, 0xd9a06a, 0xa86a3a];
  const setZ = -200, setX = 70;
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(14 + Math.random() * 10, 7 + Math.random() * 6, 12 + Math.random() * 8),
      new THREE.MeshLambertMaterial({ color: adobe[i % adobe.length] }),
    );
    b.position.set(setX + (Math.random() - 0.5) * 70, b.geometry.parameters.height / 2, setZ + (Math.random() - 0.5) * 90);
    b.rotation.y = (Math.random() - 0.5) * 0.5;
    scene.add(b);
  }
  // Medical cross on the clinic (white box + red cross bars).
  const clinic = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 12), new THREE.MeshLambertMaterial({ color: 0xe8d8b0 }));
  clinic.position.set(setX - 20, 4.5, setZ - 30);
  scene.add(clinic);
  const crossMat = new THREE.MeshBasicMaterial({ color: 0xc02020 });
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5, 0.6), crossMat);
  crossV.position.set(setX - 20, 11.5, setZ - 23.5);
  scene.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 0.6), crossMat);
  crossH.position.set(setX - 20, 11.5, setZ - 23.5);
  scene.add(crossH);
  // Fuel drums + survey tower.
  const drumMat = new THREE.MeshLambertMaterial({ color: 0x30405a });
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3.2, 10), drumMat);
    d.position.set(setX + 30 + i * 3.4, 1.6, setZ + 40);
    scene.add(d);
  }
  const tower = new THREE.Mesh(new THREE.BoxGeometry(2, 26, 2), new THREE.MeshLambertMaterial({ color: 0x8a6a3e }));
  tower.position.set(setX + 45, 13, setZ - 50);
  scene.add(tower);

  // Green shrubs on the canyon floor (a touch of contrast).
  const shrubMat = new THREE.MeshLambertMaterial({ color: 0x4a7a3a });
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(2 + Math.random() * 2, 4 + Math.random() * 3, 7), shrubMat);
    s.position.set((Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 140), 2, -1000 + Math.random() * 2600);
    scene.add(s);
  }

  // Dust storm front — a distant ORANGE WALL ringing the horizon (a
  // cylinder, so it reads as a deadline visual from every camera angle).
  // Warm, never dark: the sun catches its top edge. TALL (600 m) so it
  // rises above the canyon rim and reads from inside the canyon.
  const dust = new THREE.Mesh(
    new THREE.CylinderGeometry(2800, 2800, 600, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: makeDustTexture(), transparent: true, opacity: 1.0, side: THREE.BackSide, fog: false }),
  );
  dust.position.set(0, 300, 150);
  scene.add(dust);

  // Dust cloud closing down the canyon — a big orange plume on the horizon
  // at the far end of the canyon (the cover camera looks down the canyon,
  // so this is the deadline visual the cover actually shows).
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xe07a28, transparent: true, opacity: 0.85, fog: false });
  const dustMat2 = new THREE.MeshBasicMaterial({ color: 0xf09a48, transparent: true, opacity: 0.8, fog: false });
  for (let i = 0; i < 14; i++) {
    const r = 55 + Math.random() * 70;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), i % 2 === 0 ? dustMat : dustMat2);
    m.position.set((Math.random() - 0.5) * 380, 90 + Math.random() * 160, -1500 + (Math.random() - 0.5) * 220);
    m.scale.y = 0.55;
    scene.add(m);
  }

  // Cumulus clouds (bright, puffy).
  makeCloud(scene, -320, 420, -600, 42);
  makeCloud(scene, 380, 480, 200, 55);
  makeCloud(scene, -100, 520, 900, 48);
  makeCloud(scene, 420, 400, -1400, 38);
  makeCloud(scene, -420, 460, 1400, 50);
  makeCloud(scene, 120, 440, -2000, 44);
}
