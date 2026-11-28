// GOBBLE RUN — tuning and stage palettes.
// Every number that shapes how the game feels lives here, so tuning never
// means touching game logic. Distances are meters; the world scrolls at
// 48 px per meter and the turkey stays glued near x = 380 px.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  groundY: 560,
  pxPerMeter: 48,
  turkeyScreenX: 380,
  totalDistance: 1000,
  baseSpeed: 7.0, // m/s, the turkey's steady run
  sprintSpeed: 10.5, // m/s while Shift is held and stamina lasts
  staminaMax: 100,
  staminaDrain: 34, // per second of sprinting
  staminaRegen: 20, // per second while not sprinting
  sprintMin: 15, // stamina needed to start a sprint
  lives: 3,
  gravity: 2600, // px/s^2
  jumpVelocity: -980, // px/s, about 0.75 s of air
  farmerStartGap: 14, // meters behind the turkey at the start
  farmerCatchGap: 1.0, // meters — closer than this and the run ends
  farmerComfortGap: 9.5, // meters the farmer settles at when all is calm
  invulnerableSeconds: 1.6, // flashing grace period after a hit
  knifeTelegraphSeconds: 0.95, // warning before a falling knife lands
  knifeSafeFirstMeters: 100, // no falling knives in the first 100 m
  hideSafeSeconds: 3.2, // hiding stays safe this long before the farmer checks
  cornScore: 50,
  distanceScorePerMeter: 10,
};

// One palette per stage, deliberately far apart so four screenshots read as
// four different places: bright farmyard, warm barn, hot kitchen, dark woods.
export const STAGES = [
  {
    from: 0,
    name: 'THE FARMYARD',
    skyTop: '#ffe9a8', skyBottom: '#ffd76e',
    ground: '#8fce5a', groundDark: '#6db33f',
    hill: '#a5d977', accent: '#e8a13a', prop: '#c98d4e',
  },
  {
    from: 250,
    name: 'THE BARN',
    skyTop: '#ffd9a0', skyBottom: '#f7b267',
    ground: '#b07a3f', groundDark: '#8a5a28',
    hill: '#c98d4e', accent: '#c96f2e', prop: '#7c4a21',
  },
  {
    from: 500,
    name: 'THE KITCHEN',
    skyTop: '#ffb08a', skyBottom: '#f77f4d',
    ground: '#9c4a2f', groundDark: '#7c3620',
    hill: '#b85c38', accent: '#e8542f', prop: '#5f2a18',
  },
  {
    from: 750,
    name: 'THE WOODS',
    skyTop: '#9fc98f', skyBottom: '#5d8a52',
    ground: '#3f6b34', groundDark: '#2e5230',
    hill: '#2c4a28', accent: '#d8b13a', prop: '#1f3a20',
  },
];

export function stageAt(distance) {
  let found = STAGES[0];
  for (const stage of STAGES) if (distance >= stage.from) found = stage;
  return found;
}

export function stageIndexAt(distance) {
  let index = 0;
  STAGES.forEach((stage, i) => { if (distance >= stage.from) index = i; });
  return index;
}
