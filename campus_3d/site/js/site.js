// Everything specific to this campus. Positions are metres from campus.origin: +x east, +z south.

export const SITE = {
  name: 'NUML',
  city: 'Islamabad',
  timeZone: 'Asia/Karachi',
  utcOffset: 5,
  lat: 33.6672,
  lon: 73.049,
  storePrefix: 'numl3d.',
  // Where Walk starts (just inside Gate 1, the main gate on Khayaban-e-Johar), and the point it faces
  spawn: [235.5, 70],
  spawnFace: [218, 39],
  // Centre of the slow orbit behind the title screen
  titleOrbit: [150, 20, 18],
};

// Campus gates, from Google Maps: the main gate is Gate 1 on Khayaban-e-Johar
export const GATES = {
  'Gate 1': [240.6, 76.3],
  'Gate 2': [157.8, 136.8],
  'Gate 3': [-261.8, 83.1],
};

// The area the full map (M) shows, in metres
export const MAP_VIEW = { x: -350, z: -345, s: 730 };

// Day of year for each season button, and how the live clock picks a season (month * 100 + day)
export const SEASONS = {
  spring: { doy: 75, label: 'mid-March', from: 215 },
  summer: { doy: 166, label: 'mid-June', from: 501 },
  fall: { doy: 305, label: 'early November', from: 1001 },
  winter: { doy: 15, label: 'mid-January', from: 1201 },
};

// Camera presets: [camera position, look-at point], y in metres above the ground
export const VIEWS = {
  'Gate 1': [
    [300, 40, 140],
    [200, 4, 20],
  ],
  'NUML Campus': [
    [360, 260, 300],
    [0, 0, -20],
  ],
  'Academic Blocks': [
    [210, 70, 110],
    [90, 8, -10],
  ],
  'Sir Syed Library': [
    [0, 40, 70],
    [50, 6, -5],
  ],
  'Ibn-e-Khaldun Block': [
    [-60, 60, 110],
    [-150, 8, 20],
  ],
  'Sports Grounds': [
    [-60, 60, 10],
    [-160, 0, -75],
  ],
  Hostels: [
    [140, 90, -230],
    [230, 8, -100],
  ],
  'Nallah Lai': [
    [420, 120, 60],
    [300, 0, -110],
  ],
  'H-9 Sector': [
    [900, 420, 700],
    [100, 0, 0],
  ],
  Overview: [
  [480, 300, 520],
  [0, 5, -20],
],
};

// Passport stamps: a building name, or a spot { x, z, r } to walk into
export const LANDMARKS = [
  ['Gate 1', { x: GATES['Gate 1'][0], z: GATES['Gate 1'][1], r: 14 }, 'The main gate, on Khayaban-e-Johar.'],
  ['Gate 2', { x: GATES['Gate 2'][0], z: GATES['Gate 2'][1], r: 14 }, 'By the Jinnah Block.'],
  ['Gate 3', { x: GATES['Gate 3'][0], z: GATES['Gate 3'][1], r: 14 }, 'On Street 5.'],
  ['Jinnah Block', 'Jinnah Block', 'The administration block, in front of Gate 2.'],
  ['Student Resource Center', 'Student Resource Center', 'By Gate 2, facing the Jinnah Block garden.'],
  ['Sir Syed Library', 'Sir Syed Library', ''],
  ['Rumi Block', 'Rumi Block', ''],
  ['Ghazali Block', 'Ghazali Block', 'Faculty of Engineering and Computer Science.'],
  ['Salam Block', 'Salam Block', 'Home of the Jinnah Auditorium.'],
  ['Ghalib Block', 'Ghalib Block', ''],
  ['NUML Masjid', 'NUML Masjid', ''],
  ['NUML Main Cafe', 'NUML Main Cafe', 'Chai break.'],
  ['Quality Enhancement Cell', 'Quality Enhancement Cell', ''],
  [
    'Ibn-e-Khaldun Block',
    'Ibn-e-Khaldun Block',
    'Faculty of Management Sciences and the Confucius Institute.',
  ],
  ['Johar Block', 'Johar Block', 'Faculty of Social Sciences.'],
  [
    'Anaaj Cafe',
    'Anaaj Cafe',
    'The Students Facilitation Center, on the food street between Johar and Iqbal blocks.',
  ],
  ['Iqbal Block', 'Iqbal Block', 'English Department.'],
  ['Ibn Rushd Block', 'Ibn Rushd Block', ''],
  ['NUML Gymnasium', 'NUML Gymnasium', ''],
  ['Girls Hostel Gate', { x: -91.5, z: -98.5, r: 8 }, 'Residents only.'],
  ['Boys Hostel', 'Boys Hostel', ''],
  ['Foreigners Hostel', 'Foreigners Hostel', ''],
  ['Ibn-e-Khaldun Ground', { x: -75, z: -15, r: 22 }, ''],
  ['Ghazali Block Ground', { x: 30, z: 45, r: 25 }, ''],
  ['Cricket Ground', { x: -200, z: -75, r: 35 }, 'Cricket and football.'],
  ['Nallah Lai', { x: 310, z: -100, r: 30 }, 'The stream along the north-east of campus.'],
];

// Guided tour: [title, caption, x, height of look point, z, orbit radius, camera height, start angle, building name]
export const TOUR = [
  ['NUML, Islamabad', 'National University of Modern Languages, H-9.', 0, 0, -20, 320, 190, 2.3],
  ['Gate 1', 'The main gate, on Khayaban-e-Johar.', 240, 2, 76, 60, 25, 0.9],
  ['Jinnah Block', '', 0, 0, 0, 80, 35, 1.2, 'Jinnah Block'],
  ['Academic Blocks', 'Rumi, Salam and Ghalib blocks.', 120, 8, -30, 120, 55, 1.4],
  ['Sir Syed Library', '', 0, 0, 0, 70, 30, 2.2, 'Sir Syed Library'],
  ['Ibn-e-Khaldun Block', '', 0, 0, 0, 90, 40, 2.6, 'Ibn-e-Khaldun Block'],
  ['Hostels', '', 230, 8, -100, 110, 50, 3.4],
  ['Nallah Lai', 'The stream along the north-east of campus.', 310, 0, -100, 120, 60, 0.4],
];

// Named zones for the place readout: [name, subtitle, x, z, radius]
export const ZONES = [
  ['Gate 1', 'NUML main gate', ...GATES['Gate 1'], 18],
  ['Gate 2', 'NUML', ...GATES['Gate 2'], 16],
  ['Gate 3', 'NUML', ...GATES['Gate 3'], 16],
  ['Cricket Ground', 'H-9', -4, -84, 48],
  ['Cricket Ground', 'NUML', -200, -75, 45],
  ['Nallah Lai', 'H-9', 310, -100, 40],
  ['NUML', 'H-9, Islamabad', 0, -20, 280],
];

// Bike race: checkpoints just inside the touchlines of the football ground by the gymnasium
export const RACE = (() => {
  const [cx, cz, L, W, an] = [-200, -75.3, 88.8, 62.5, -0.46];
  const cps = [];
  for (let k = 0; k < 12; k++) {
    const t = -Math.PI / 2 + (k / 12) * Math.PI * 2;
    const u = Math.cos(t) * (L / 2 - 6);
    const v = Math.sin(t) * (W / 2 - 6);
    cps.push({ x: cx + u * Math.cos(an) - v * Math.sin(an), z: cz + u * Math.sin(an) + v * Math.cos(an) });
  }
  return { name: 'Ground Dash', cps };
})();
