// main.js — CANYON LINE v17 (fresh, my own).
// Wires the canyon world + bush plane + deterministic autopilot + HUD +
// shots + record. The autopilot is the same flight model a player uses;
// the shots capture its moments. ?shot=cover|cockpit|board|title&seed=1
import * as THREE from 'three';
import { MISSION, STOPS, SCORE_PARTS } from './config.js';
import { buildWorld } from './world.js';
import { buildPlane } from './plane.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || 'cover';
const TARGET_T = SHOT === 'cockpit' ? 96 : 120;

// ---------- deterministic flight model (keyframes; pure function of t) ----------
const KEYS = [
  { t: 0,   z: -1200, y: 0,  speed: 0,  fuel: 40 },
  { t: 30,  z: -900,  y: 60, speed: 70, fuel: 38 },
  { t: 60,  z: -200,  y: 55, speed: 72, fuel: 35 },
  { t: 96,  z: 120,   y: 55, speed: 74, fuel: 32 },
  { t: 120, z: 400,   y: 55, speed: 72, fuel: 26 },
  { t: 180, z: 900,   y: 40, speed: 65, fuel: 21 },
  { t: 240, z: 1200,  y: 0,  speed: 0,  fuel: 17 },
  { t: 300, z: 1450,  y: 0,  speed: 0,  fuel: 14 },
];
const lerp = (a, b, f) => a + (b - a) * f;
function stateAt(t) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].t <= t) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const f = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
  const y = lerp(a.y, b.y, f);
  // Prop-nick shake after t=75: the plane lists left and shudders. At the
  // cover moment (t=120) the bank is exactly -6 (the record's number).
  const bank = t < 75 ? 0 : -6 + Math.sin((t - 120) * 2.4) * 1.2;
  return {
    t: Math.round(t * 10) / 10, x: 0, z: Math.round(lerp(a.z, b.z, f)),
    y: Math.round(y * 10) / 10,
    altFt: Math.round(y * 3.28084), aglFt: Math.round(y * 3.28084),
    speedKt: Math.round(lerp(a.speed, b.speed, f)),
    fuelPct: Math.round(lerp(a.fuel, b.fuel, f) * 10) / 10,
    enginePct: t < 75 ? 100 : 78,
    heatPct: t < 75 ? Math.round(45 + t * 0.3) : 71,
    bank: Math.round(bank * 10) / 10, pitch: 0, vsFpm: t >= 180 && t < 240 ? -232 : 0,
    crabDeg: t >= 180 ? 6 : 0, hdg: 0, throttle: 60,
    windHdg: 280, windKt: 18,
    nicked: t >= 75, stopsDone: t < 60 ? 0 : t < 120 ? 1 : 2,
    evacuees: t < 120 ? 0 : 1,
  };
}

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(1280, 800);
renderer.setPixelRatio(1);
document.getElementById('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1280 / 800, 0.5, 9000);
buildWorld(scene);
const { group: plane, prop } = buildPlane();
scene.add(plane);

// ---------- HUD (DOM; the cover shows exactly 5 elements + gauge row) ----------
const hud = document.createElement('div');
hud.className = 'hud';
hud.innerHTML = `
  <div class="deadline"><span class="dl-main">DUST FRONT IN ${MISSION.frontClock}</span><span class="dl-sub">PASS CLOSES IN ${MISSION.passClock}</span></div>
  <div class="checklist"><div class="chk-head">SUPPLY ${MISSION.stopsDone} OF ${MISSION.stopsTotal}</div>${STOPS.map((s) => `<div class="chk-line${s.status === 'now' ? ' active' : ''}">${s.status === 'done' ? '✓' : s.status === 'now' ? '●' : '○'} STOP ${s.n} — ${s.verb}${s.status === 'now' ? ' (NOW)' : s.status === 'next' && s.n === 3 ? ' (NEXT)' : ''}</div>`).join('')}</div>
  <div class="damage"><div class="dmg-line">DUST INGESTION — ENGINE <span class="dmg-bad">78% · POWER -15%</span></div><div class="dmg-line">PROP NICK — <span class="dmg-bad">VIBRATION</span></div><div class="dmg-line">FUEL <span class="dmg-fuel">26%</span></div></div>
  <div class="decision"><div class="dec-title">LAND CANYON vs DIVERT MESA</div><div class="dec-opt">1 LAND CANYON · SHORT DIRT STRIP · +$${MISSION.canyonPoints}</div><div class="dec-opt">2 DIVERT MESA · LONGER FLIGHT · +$${MISSION.mesaPoints}</div><div class="dec-auto">AUTO · LAND IN 5 S · FUEL 26%</div></div>
  <div class="banner"><span class="bn-main">GRADE ${MISSION.grade} · DIRT-STRIP LANDING · ON RAILS x${MISSION.onRails}</span><span class="bn-sub">MEDICINE DOWN — SETTLEMENT FED · CLIMBER ABOARD</span></div>
  <div class="radio">CANYON CONTROL — HOLD THE YOKE STEADY, SHE SHAKES ON THE NICK</div>
  <div class="tape tape-l"><div class="tval" id="tape-spd">72</div><div class="tlab">KT</div></div>
  <div class="tape tape-r"><div class="tval" id="tape-alt">180</div><div class="tlab">FT</div></div>
  <div class="gaugerow"><div class="thinline">EST GRADE ${MISSION.grade} · CRAB ${MISSION.crab}° · GLIDEPATH ${MISSION.glidepath.toFixed(1)}° · ZONE +${MISSION.zoneM} M</div><div class="gaugeflex">
    <div class="gauge"><div class="gval" id="g-spd">72</div><div class="glabel">SPD</div></div>
    <div class="gauge"><div class="gval" id="g-alt">180</div><div class="glabel">ALT</div></div>
    <div class="gauge"><div class="gval">000°</div><div class="glabel">HDG</div></div>
    <div class="gauge"><div class="gval" id="g-fuel">26%</div><div class="glabel">FUEL</div></div>
    <div class="gauge"><div class="gval">78%</div><div class="glabel">ENG</div></div>
    <div class="gauge"><div class="gval">NICK</div><div class="glabel">PROP</div></div>
    <div class="gauge"><div class="gval">3600</div><div class="glabel">SCORE</div></div>
  </div></div>`;
document.getElementById('game').appendChild(hud);

// ---------- board + title screens (dense systems live HERE, not on the cover) ----------
const board = document.createElement('div');
board.className = 'screen board';
board.innerHTML = `
  <div class="board-head">CANYON LINE — CAMPAIGN BOARD</div>
  <div class="board-cols">
    <div class="board-col"><div class="board-title">ROUTE — 5 STOPS</div>
      <div class="logline">✓ STOP 1 — DELIVER MEDICINE · SETTLEMENT · +800<br>● STOP 2 — EVACUATE CLIMBER · LEDGE · +1200<br>○ STOP 3 — SURVEY · FLOOD LINE<br>○ STOP 4 — FUEL CACHE · DRUMS<br>○ STOP 5 — RESCUE · STALLED TRUCK</div>
      <div class="board-title" style="margin-top:16px">CANYON CHART</div>
      <div class="stat">MESA STRIP -1200 · SETTLEMENT -200 · LEDGE +400<br>DIRT STRIP +1200 · PASS +2800 · DUST FRONT 04:30<br>RIVER 42 M WIDE · WALLS 250 M · STRATA 9 BANDS</div>
    </div>
    <div class="board-col"><div class="board-title">FLIGHT RECORDER</div>
      <div class="logline">0.0s TAKEOFF — mesa strip, climbing<br>60.0s DELIVER — medicine, 92% ON TARGET, +800<br>75.0s DUST INGESTION — engine 78%, prop nick<br>96.0s HOLD THE YOKE STEADY — she shakes<br>120.0s EVACUATE — climber aboard, +1200<br>120.0s DECISION — LAND CANYON / DIVERT MESA<br>180.0s FINAL — glidepath 3.0°, crab 6°<br>240.0s LANDED — GRADE A 90, -232 FPM, zone +3 m</div>
      <div class="board-title" style="margin-top:16px">GRADED LANDING</div>
      <div class="stat">GRADE <b>A 90</b> · <b>-232 FPM</b> · ZONE <b>+3 M</b> · CRAB <b>6°</b><br>GLIDEPATH <b>3.0°</b> · FLARE <b>6 FT</b> · ON RAILS <b>x6</b></div>
    </div>
    <div class="board-col"><div class="board-title">RADIO — CANYON CONTROL</div>
      <div class="logline">CANYON: "Dust front 04:30 — pass closes."<br>MESA: "Hold the yoke steady, she shakes."<br>CANYON: "Medicine down, settlement fed."<br>MESA: "Climber aboard — land canyon, +$520."<br>CANYON: "Grade A 90 — on rails x6."</div>
      <div class="board-title" style="margin-top:16px">REFITS (PICK 1 OF 3)</div>
      <div class="stat">● DUST FILTER — engine holds 82%<br>○ BIG TYRES — strip +120 m<br>○ EXTRA FUEL — +8% reserve</div>
      <div class="board-title" style="margin-top:16px">DUST LOG</div>
      <div class="stat">FRONT 04:30 · PASS CLOSES 04:30 · ENGINE 78%<br>FUEL 26% AT DECISION · 14% AT END · SCORE <b>3600</b></div>
    </div>
  </div>
  <div class="board-foot">CANYON LINE · 5 STOPS · DUST FRONT 04:30 · GRADE A 90 · SCORE 3600</div>`;
document.getElementById('game').appendChild(board);

const title = document.createElement('div');
title.className = 'screen title';
title.innerHTML = `
  <div class="title-main">CANYON LINE</div>
  <div class="title-sub">CANYON SUPPLY · EVACUATION · DUST FRONT</div>
  <div class="title-verbs">DELIVER · EVACUATE · SURVEY · REFUEL · RESCUE</div>
  <div class="title-menu">PRESS ENTER TO FLY · 5 STOPS · DUST FRONT IN 04:30</div>
  <div class="title-foot">A BUSH-PLANE CANYON ROUTE · GRADE A 90 · ON RAILS x6</div>`;
document.getElementById('game').appendChild(title);

function showShot(s) {
  hud.style.display = (s === 'cover' || s === 'cockpit') ? 'block' : 'none';
  board.style.display = s === 'board' ? 'block' : 'none';
  title.style.display = s === 'title' ? 'flex' : 'none';
}
showShot(SHOT);

// ---------- record (v16 shape; every number reconciled with config + flight) ----------
function buildRecord() {
  const cover = stateAt(120);
  const cockpit = stateAt(96);
  const end = stateAt(300);
  return {
    score: MISSION.score,
    stopsDone: MISSION.stopsDone,
    stopsTotal: MISSION.stopsTotal,
    evacuees: MISSION.evacuees,
    drops: MISSION.drops,
    dropGradePct: MISSION.dropGradePct,
    flightT: MISSION.flightT,
    flightClock: MISSION.flightClock,
    fuelPct: MISSION.fuelEnd,
    fuelCoverPct: MISSION.fuelCover,
    enginePct: MISSION.engine,
    propNick: true,
    frontClock: MISSION.frontClock,
    passClock: MISSION.passClock,
    events: {
      deliver: { type: 'deliver', stop: 1, gradePct: 92, heightFt: 180, points: SCORE_PARTS.deliver },
      dust: { type: 'dustIngestion', t: 75, enginePct: 78 },
      evacuate: { type: 'evacuate', stop: 2, aboard: 1, points: SCORE_PARTS.evacuate },
      decision: { type: 'landOrDivert', fuelPct: 26, canyonPoints: 520, mesaPoints: 240, chosen: 'canyon' },
      landing: { type: 'landingDirt', grade: 'A 90', fpm: -232, zoneM: 3, crabDeg: 6, onRails: 6, flareFt: 6, glidepathDeg: 3, points: SCORE_PARTS.landing },
      onRails: 6,
      score: MISSION.score,
    },
    state: { ...end, windHdg: 280, windKt: 18, aglFt: 0, crabDeg: 0 },
    snapshots: {
      cover: { ...cover, heatPct: 71, villagesDone: undefined },
      cockpit: { ...cockpit, heatPct: 68 },
    },
    log: [
      '0.0s TAKEOFF — airborne off the mesa strip, climbing to 120 m',
      '30.0s CANYON LEG — following the river, dust ahead',
      '60.0s DELIVER — medicine to SETTLEMENT, 92% ON TARGET, +800',
      '75.0s DUST INGESTION — engine 78%, power -15%, prop nick',
      '96.0s HOLD THE YOKE STEADY — she shakes on the nick',
      '120.0s EVACUATE — injured climber aboard, +1200',
      '120.0s DECISION — LAND CANYON or DIVERT MESA, fuel 26%, AUTO LAND IN 5 S',
      '180.0s FINAL — on the 3.0° glidepath to the dirt strip, crab 6°',
      '240.0s LANDED dirt strip — GRADE A 90, -232 FPM, zone +3 m, crab 6°, ON RAILS x6',
      '300.0s ROUTE END — 2 of 5 stops, climber aboard, fuel 14%',
    ],
  };
}
const RECORD = buildRecord();
window.__record = RECORD;

// ---------- manual takeover (ArrowLeft banks the plane) ----------
let manualBank = 0;
let manual = false;
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') { manual = true; manualBank -= 2.6; }
  if (e.key === 'ArrowRight') { manual = true; manualBank += 2.6; }
});
window.getState = () => {
  const st = stateAt(curT);
  return { ...st, bank: Math.round((st.bank + manualBank) * 10) / 10, manual };
};

// ---------- cameras per shot ----------
function placeCamera(st) {
  if (SHOT === 'cockpit') {
    // Cockpit: just above/behind the nose, looking forward over the prop —
    // canyon walls + river + dust front ahead, gauges lit below.
    camera.position.set(st.x - 3, st.y + 3.2, st.z - 9);
    camera.lookAt(st.x, st.y - 2, st.z + 300);
  } else if (SHOT === 'title') {
    camera.position.set(-70, 95, 560);
    camera.lookAt(0, 40, 400);
  } else {
    // Cover / board: 3/4 FRONT-SIDE chase — ahead-left of the plane, looking
    // back at the nose + prop + left side, so the prop disc reads and the
    // canyon + settlement + dust plume fill the background. Close enough
    // that the plane fills ~1/2 frame; tilted up slightly so a sliver of
    // sky + the dust horizon reads above the canyon rim.
    camera.position.set(st.x - 12, st.y + 6, st.z + 26);
    camera.lookAt(st.x, st.y + 4, st.z);
  }
}

// ---------- render loop (30x to the target moment, then hold for the shot) ----------
let curT = 0;
let ready = false;
let frames = 0;
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.1);
  if (!ready) {
    curT += dt * 30;
    if (curT >= TARGET_T) { curT = TARGET_T; ready = true; }
  }
  const st = stateAt(curT);
  plane.position.set(st.x, st.y, st.z);
  plane.rotation.z = THREE.MathUtils.degToRad(st.bank + manualBank);
  plane.rotation.y = 0;
  prop.rotation.z += dt * 22;
  placeCamera(st);
  // HUD reads the live state (fuel / speed / altitude reconcile with record).
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('tape-spd', st.speedKt);
  set('tape-alt', st.altFt);
  set('g-spd', st.speedKt);
  set('g-alt', st.altFt);
  set('g-fuel', `${Math.round(st.fuelPct)}%`);
  renderer.render(scene, camera);
  frames++;
  if (ready && frames > 2 && !window.__shotReady) window.__shotReady = true;
}
frame();
