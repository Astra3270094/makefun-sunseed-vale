// Sunseed Vale world layout: landmarks, the eight lanterns, the road graph
// the golden route is planned over, villagers and the colour palette.
// Coordinates: x east, z south, metres. The vale is 440 x 440.

export const WORLD = { size: 440, waterY: 0.55, bound: 208 };

export const PALETTE = {
  grass: 0x77b25e, grassDark: 0x55883f, meadow: 0x9cc96e, sand: 0xe8d29a,
  dirt: 0xb98a56, rock: 0x8d8a94, snow: 0xf4f7fb, pine: 0x2f6b46,
  leaf: 0x4e9a4a, autumn: 0xe08a3c, cherry: 0xf2a7c3, water: 0x3d8fa8,
  cream: 0xf3e5c8, timber: 0x7a5230, roofRed: 0xb5502f, roofTeal: 0x2e7d7b,
  roofPlum: 0x7a4a7d, gold: 0xffc95e, lantern: 0xffb84d,
};

export const LANDMARKS = [
  { id: 'village',   name: 'Emberlight Village', icon: '⌂', x: 0,    z: 55,   r: 36 },
  { id: 'harbor',    name: 'Gullhaven Harbor',   icon: '⚓', x: 55,   z: 148,  r: 30 },
  { id: 'lighthouse',name: 'Gullhaven Lighthouse',icon: '♜', x: 128,  z: 136,  r: 26 },
  { id: 'windmill',  name: 'Windmill Hill',      icon: '✿', x: -105, z: -5,   r: 30 },
  { id: 'lake',      name: 'Mirror Lake',        icon: '≈', x: -118, z: 80,   r: 44 },
  { id: 'castle',    name: 'Highkeep Castle',    icon: '♞', x: 28,   z: -138, r: 38 },
  { id: 'grove',     name: 'Autumn Grove',       icon: '🍂', x: 118,  z: -62,  r: 34 },
  { id: 'shrine',    name: 'Shrine of First Light', icon: '✦', x: 132, z: 18,  r: 30 },
  { id: 'farm',      name: 'Sunfield Farm',      icon: '☀', x: 82,   z: 64,   r: 36 },
  { id: 'pinewatch', name: 'Pinewatch',          icon: '♣', x: -142, z: -92,  r: 32 },
  { id: 'cherry',    name: 'Cherry Hollow',      icon: '❀', x: -62,  z: -76,  r: 30 },
  { id: 'bridge',    name: 'Old Stone Bridge',   icon: '⌒', x: 80,   z: 26,   r: 24 },
];

// The eight quest lanterns, spread so the route crosses the whole vale:
// coast, lake, forest, mountain, grove and shrine.
export const LANTERNS = [
  { id: 'village',   name: 'Emberlight Village lantern', x: 6,    z: 48 },
  { id: 'windmill',  name: 'Windmill Hill lantern',      x: -98,  z: 4 },
  { id: 'lake',      name: 'Mirror Lake lantern',        x: -84,  z: 96 },
  { id: 'pinewatch', name: 'Pinewatch lantern',          x: -138, z: -86 },
  { id: 'castle',    name: 'Highkeep Castle lantern',    x: 36,   z: -130 },
  { id: 'grove',     name: 'Autumn Grove lantern',       x: 112,  z: -56 },
  { id: 'shrine',    name: 'Shrine of First Light lantern', x: 126, z: 24 },
  { id: 'lighthouse',name: 'Gullhaven Lighthouse lantern', x: 121, z: 130 },
];

// Road graph nodes; edges carry the curve points the dirt road is painted
// along and the golden route dots follow.
export const ROAD_NODES = {
  village: [0, 55], south: [18, 105], harbor: [52, 144], lighthouse: [121, 130],
  west: [-52, 38], windmill: [-98, 4], lake: [-84, 96], north: [-8, -30],
  castle: [30, -128], east: [48, 34], bridge: [80, 26], shrine: [126, 24],
  farm: [80, 60], grove: [112, -56], cherry: [-62, -72], pinewatch: [-138, -86],
  start: [10, 88], coast: [90, 142], pass: [70, -104],
};

export const ROAD_EDGES = [
  ['start', 'village', [[6, 74], [2, 64]]],
  ['village', 'south', [[8, 76], [14, 92]]],
  ['south', 'harbor', [[30, 122], [42, 136]]],
  ['harbor', 'coast', [[70, 148]]],
  ['coast', 'lighthouse', [[104, 138]]],
  ['village', 'west', [[-24, 48], [-40, 42]]],
  ['west', 'windmill', [[-72, 24], [-88, 12]]],
  ['west', 'lake', [[-64, 62], [-76, 82]]],
  ['village', 'north', [[-6, 24], [-8, -2]]],
  ['north', 'castle', [[0, -66], [12, -100]]],
  ['village', 'east', [[24, 44], [38, 38]]],
  ['east', 'bridge', [[64, 30]]],
  ['bridge', 'shrine', [[96, 22], [112, 22]]],
  ['east', 'farm', [[62, 52]]],
  ['farm', 'coast', [[86, 96], [90, 122]]],
  ['bridge', 'grove', [[88, -8], [100, -34]]],
  ['grove', 'pass', [[94, -84]]],
  ['pass', 'castle', [[50, -120]]],
  ['windmill', 'cherry', [[-84, -34], [-72, -56]]],
  ['cherry', 'pinewatch', [[-96, -84], [-118, -88]]],
  ['north', 'cherry', [[-32, -52]]],
  ['lake', 'south', [[-48, 112], [-12, 112]]],
];

// The river runs from the northern peaks, under the Old Stone Bridge,
// to the sea south of Sunfield Farm.
export const RIVER = [[52, -205], [62, -168], [58, -138], [70, -104], [66, -72], [78, -44], [76, -14], [82, 12], [80, 26], [86, 52], [84, 82], [94, 112], [92, 142], [102, 172], [104, 208]];

// Flat building plots blended into the heightfield: [x, z, radius, height].
export const FLATS = [
  [0, 55, 40, 3.4], [52, 144, 30, 2.4], [128, 136, 22, 4.6], [-105, -5, 24, 13.5],
  [28, -138, 34, 17.5], [132, 18, 24, 5.2], [82, 64, 34, 3.8], [118, -62, 26, 6.4],
  [-142, -92, 22, 9.5], [-62, -76, 24, 7.5], [-84, 96, 16, 2.6], [10, 88, 18, 3.2],
  [80, 26, 16, 3.0],
];

export const VILLAGERS = [
  { name: 'Maren the Lantern-Keeper', x: 4, z: 58, cloak: 0xb5502f, hat: 0xf3e5c8, wander: 7,
    lines: ['Eight lanterns, keeper, and every road in the vale lit again by festival night.',
            'Start with ours in the plaza — then follow the golden route on your map.',
            'The sail-cart by the well is yours. She is faster than she looks.'] },
  { name: 'Tobin the Miller', x: -100, z: 10, cloak: 0x2e7d7b, hat: 0xe8d29a, wander: 6,
    lines: ['Windmill Hill sees the whole vale on a clear day. Castle, lake, lighthouse — all of it.',
            'Mind the pines past Cherry Hollow. The Pinewatch lantern has been dark for years.'] },
  { name: 'Sella the Fisher', x: 48, z: 140, cloak: 0x3d6fa8, hat: 0xf2a7c3, wander: 8,
    lines: ['Gulls say the lighthouse lantern went out the night the fog came in.',
            'Light it and every boat in Gullhaven will cheer you home.'] },
  { name: 'Old Bram', x: -80, z: 100, cloak: 0x7a4a7d, hat: 0x8d8a94, wander: 5,
    lines: ['Mirror Lake holds the sky so still, the fish get dizzy.',
            'Sit a moment. Then go light our lantern, eh?'] },
  { name: 'Wren of the Grove', x: 114, z: -50, cloak: 0xe08a3c, hat: 0x55883f, wander: 9,
    lines: ['The grove turns gold a month before anywhere else. We like showing off.',
            'Sun shards hide where the road bends. Keep your eyes open, keeper.'] },
  { name: 'Captain Ysolde', x: 34, z: -124, cloak: 0x44546e, hat: 0xffc95e, wander: 6,
    lines: ['Highkeep has watched these roads for two hundred years.',
            'Light the castle lantern and the whole north will know the festival is coming.'] },
];

export const PLAYER_START = { x: 10, z: 88, yaw: Math.PI }; // facing north, toward the village
