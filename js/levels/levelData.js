/**
 * Declarative single-screen 1280x720 level definitions.
 * Both levels use a readable serpentine two-lane course so the entire track,
 * every bridge gap, switch pad, hazard, and finish gate fit on one screen.
 *
 * Physics reference (from config.js):
 * - Max jump height: ~87 px  (step-ups <= 70 px feel crisp and forgiving)
 * - Max flat run jump distance: ~198 px  (bridge gaps of 235-250 px require bridges)
 */

export const LEVELS = [
  {
    id: 1,
    name: 'Skyway Crossing',
    timeLimit: 55,
    killY: 745,
    spawn: { x: 64, y: 518 },
    finishGate: { x: 86, y: 204, w: 60, h: 96 },
    platforms: [
      // Lower lane (Left -> Right)
      { x: 24, y: 560, w: 196, h: 160, oneWay: false, label: 'START' },
      { x: 460, y: 560, w: 170, h: 160, oneWay: false },
      { x: 870, y: 560, w: 386, h: 160, oneWay: false },

      // Right climb staircase (65 px rise per step, one-way for smooth upward hops)
      { x: 1110, y: 495, w: 132, h: 20, oneWay: true },
      { x: 960, y: 430, w: 124, h: 20, oneWay: true },
      { x: 1090, y: 365, w: 140, h: 20, oneWay: true },

      // Upper lane (Right -> Left)
      { x: 810, y: 300, w: 270, h: 28, oneWay: false },
      { x: 52, y: 300, w: 508, h: 28, oneWay: false, label: 'FINISH' },
    ],
    bridges: [
      {
        id: 1,
        x: 220,
        y: 560,
        w: 240,
        h: 18,
        deployDir: 1,
        deployDuration: 0.2,
        activeDuration: 4.6,
        warningDuration: 1.3,
        cooldownDuration: 1.3,
        triggerZone: { x: 142, y: 546, w: 60, h: 14 },
      },
      {
        id: 2,
        x: 630,
        y: 560,
        w: 240,
        h: 18,
        deployDir: 1,
        deployDuration: 0.2,
        activeDuration: 4.3,
        warningDuration: 1.3,
        cooldownDuration: 1.4,
        triggerZone: { x: 552, y: 546, w: 60, h: 14 },
      },
      {
        id: 3,
        x: 560,
        y: 300,
        w: 250,
        h: 18,
        deployDir: -1,
        deployDuration: 0.22,
        activeDuration: 4.6,
        warningDuration: 1.3,
        cooldownDuration: 1.4,
        triggerZone: { x: 828, y: 286, w: 60, h: 14 },
      },
    ],
    collectibles: [
      // Bridge 1 arc
      { x: 295, y: 522, value: 100 },
      { x: 340, y: 496, value: 250, bonus: true },
      { x: 385, y: 522, value: 100 },

      // Bridge 2 arc
      { x: 705, y: 522, value: 100 },
      { x: 750, y: 496, value: 250, bonus: true },
      { x: 795, y: 522, value: 100 },

      // Climb line
      { x: 1175, y: 458, value: 100 },
      { x: 1022, y: 392, value: 100 },
      { x: 1160, y: 328, value: 100 },

      // Bridge 3 arc
      { x: 735, y: 262, value: 100 },
      { x: 685, y: 236, value: 250, bonus: true },
      { x: 635, y: 262, value: 100 },

      // Final sprint strip
      { x: 420, y: 264, value: 100 },
      { x: 310, y: 264, value: 100 },
      { x: 215, y: 264, value: 100 },
    ],
    hazards: [],
  },
  {
    id: 2,
    name: 'Overclock Foundry',
    timeLimit: 42,
    killY: 745,
    spawn: { x: 52, y: 538 },
    finishGate: { x: 66, y: 164, w: 60, h: 96 },
    platforms: [
      // Lower lane (tighter pads & slight step-up onto bridge 2)
      { x: 24, y: 580, w: 146, h: 140, oneWay: false, label: 'START' },
      { x: 405, y: 580, w: 145, h: 140, oneWay: false },
      { x: 800, y: 560, w: 456, h: 160, oneWay: false },

      // Right climb staircase (70 px rise per step)
      { x: 1110, y: 490, w: 135, h: 20, oneWay: true },
      { x: 950, y: 420, w: 130, h: 20, oneWay: true },
      { x: 1105, y: 350, w: 135, h: 20, oneWay: true },

      // Upper lane (4th bridge relay with patrol gate)
      { x: 885, y: 280, w: 200, h: 28, oneWay: false },
      { x: 480, y: 280, w: 170, h: 28, oneWay: false },
      { x: 34, y: 260, w: 201, h: 28, oneWay: false, label: 'FINISH' },
    ],
    bridges: [
      {
        id: 1,
        x: 170,
        y: 580,
        w: 235,
        h: 18,
        deployDir: 1,
        deployDuration: 0.17,
        activeDuration: 2.9,
        warningDuration: 1.0,
        cooldownDuration: 2.0,
        triggerZone: { x: 98, y: 566, w: 56, h: 14 },
      },
      {
        id: 2,
        x: 550,
        y: 560,
        w: 250,
        h: 18,
        deployDir: 1,
        deployDuration: 0.17,
        activeDuration: 2.7,
        warningDuration: 1.0,
        cooldownDuration: 2.1,
        triggerZone: { x: 478, y: 566, w: 56, h: 14 },
      },
      {
        id: 3,
        x: 650,
        y: 280,
        w: 235,
        h: 18,
        deployDir: -1,
        deployDuration: 0.16,
        activeDuration: 2.6,
        warningDuration: 0.9,
        cooldownDuration: 2.1,
        triggerZone: { x: 902, y: 266, w: 56, h: 14 },
      },
      {
        id: 4,
        x: 235,
        y: 260,
        w: 245,
        h: 18,
        deployDir: -1,
        deployDuration: 0.16,
        activeDuration: 2.5,
        warningDuration: 0.9,
        cooldownDuration: 2.2,
        triggerZone: { x: 498, y: 266, w: 56, h: 14 },
      },
    ],
    collectibles: [
      // Bridge 1
      { x: 245, y: 542, value: 100 },
      { x: 288, y: 514, value: 250, bonus: true },
      { x: 332, y: 542, value: 100 },

      // Bridge 2
      { x: 632, y: 520, value: 100 },
      { x: 675, y: 492, value: 250, bonus: true },
      { x: 720, y: 520, value: 100 },

      // Above lower patrol drone (rewards jumping over it)
      { x: 990, y: 472, value: 250, bonus: true },

      // Climb line
      { x: 1178, y: 454, value: 100 },
      { x: 1015, y: 382, value: 100 },
      { x: 1172, y: 312, value: 100 },

      // Bridge 3
      { x: 795, y: 242, value: 100 },
      { x: 765, y: 214, value: 250, bonus: true },
      { x: 725, y: 242, value: 100 },

      // Bridge 4
      { x: 400, y: 222, value: 100 },
      { x: 356, y: 194, value: 250, bonus: true },
      { x: 312, y: 222, value: 100 },
    ],
    hazards: [
      // Lower deck horizontal patrol drone
      {
        axis: 'x',
        x: 910,
        y: 534,
        minX: 880,
        maxX: 1090,
        speed: 122,
        radius: 15,
        dir: 1,
      },
      // Upper mid island vertical patrol drone (passes high enough to sprint under)
      {
        axis: 'y',
        x: 565,
        y: 175,
        minY: 148,
        maxY: 254,
        speed: 96,
        radius: 14,
        dir: 1,
      },
    ],
  },
];

export const LEVEL_COUNT = LEVELS.length;
