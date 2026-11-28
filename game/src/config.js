// config.js — CANYON LINE v17 mission constants (fresh, my own).
// Every number here is shared by the flight model, the HUD, and the record,
// so cover / HUD / log / record.json can never disagree.
export const MISSION = {
  title: 'CANYON LINE',
  subtitle: 'CANYON SUPPLY · EVACUATION · DUST FRONT',
  stopsTotal: 5,
  stopsDone: 2,
  evacuees: 1,
  drops: 1,
  dropGradePct: 92,
  dropHeightFt: 180,
  score: 3600,
  flightT: 300,
  flightClock: '05:00',
  fuelEnd: 14,
  fuelCover: 26,
  engine: 78,
  frontClock: '04:30',
  passClock: '04:30',
  grade: 'A 90',
  crab: 6,
  glidepath: 3.0,
  zoneM: 3,
  onRails: 6,
  flareFt: 6,
  fpm: -232,
  coverT: 120,
  coverAltFt: 180,
  coverAglFt: 180,
  coverSpeedKt: 72,
  coverBank: -6,
  windHdg: 280,
  windKt: 18,
  canyonPoints: 520,
  mesaPoints: 240,
};

export const STOPS = [
  { n: 1, verb: 'DELIVER MEDICINE', status: 'done' },
  { n: 2, verb: 'EVACUATE CLIMBER', status: 'now' },
  { n: 3, verb: 'SURVEY', status: 'next' },
  { n: 4, verb: 'FUEL CACHE', status: 'next' },
  { n: 5, verb: 'RESCUE', status: 'next' },
];

// Score breakdown (must sum to MISSION.score):
// deliver 800 + evacuate 1200 + landing 1200 + on-rails bonus 200 + fuel bonus 200
export const SCORE_PARTS = { deliver: 800, evacuate: 1200, landing: 1200, onRails: 200, fuel: 200 };
