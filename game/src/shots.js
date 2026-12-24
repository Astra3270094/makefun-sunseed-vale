// Screenshot presets (?shot=vista|map|village|night): real moments of
// the game staged for the camera — the vale at golden hour, the parchment
// map, the village market, and a night crossing of the Old Stone Bridge.
export const SHOTS = {
  vista: {
    x: -56, z: 36, heading: 1.85, camYaw: 1.62, pitch: 0.3, dist: 19,
    hour: 15.6, lit: ['windmill', 'lake'], shards: 5, cartAt: [-49.5, 33.5, 1.7],
  },
  map: {
    x: -14, z: 74, heading: 2.8, camYaw: 0.5, pitch: 0.5, dist: 22,
    hour: 10.4, lit: ['village', 'lake', 'windmill'], shards: 9, map: true,
    cartAt: [-9, 78, 2.6],
  },
  village: {
    x: 7.5, z: 56.5, heading: -1.35, camYaw: -1.45, pitch: 0.36, dist: 13.5,
    hour: 16.4, lit: ['village'], shards: 3, cartAt: [13, 66, -0.6],
    dialogue: ['Maren the Lantern-Keeper',
      'Eight lanterns, keeper, and every road in the vale lit again by festival night. ' +
      'The sail-cart by the well is yours — she is faster than she looks.'],
  },
  night: {
    x: 79, z: 26, heading: 1.57, camYaw: 1.32, pitch: 0.3, dist: 16.5,
    hour: 20.65, lit: ['village', 'windmill', 'lake', 'grove', 'shrine'],
    shards: 14, mount: true,
    toast: ['The Old Stone Bridge', 'Five lanterns lit — the shrine crystal answers'],
  },
};
