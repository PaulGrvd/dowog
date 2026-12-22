// One animated pose per exercise, for js/figure.js.
// Angles in degrees: 0 = right, 90 = up, 180 = left, 270 = down. Side views face right.
//   v: 'f'  front view (R = right of the screen)      top: seen from above (on a mat)
//   s  spine   h  head   b  spine curve   ts  spine length (front view: leaning towards the viewer)
//   aR / aL  [upper arm, forearm, hand, scale]             lR / lL  [thigh, shin, foot, thigh scale, shin scale]
//   sw  shoulder width   nose / face  where the head looks   hl  highlighted parts
//   from  the starting position (fields that differ)   loop  back-and-forth instead of hold
//   seq  further positions chained in a loop (the last one must equal the pose itself)   lin  constant speed

const stand = { x: 80, s: 90, aR: [268, 272], lR: [270, 270, 0] };
const standF = { v: 'f', x: 80, s: 90, aR: [288, 274], aL: [252, 266], lR: [278, 270, 300] };
const chair = { x: 72, s: 90, aR: [280, 330], lR: [0, 270, 0], chair: true };
const sit = { x: 62, s: 90, aR: [280, 300], lR: [0, 0, 90] };
const quad = { x: 62, s: 14, h: 25, aR: [270, 270], lR: [270, 180, 180] };
const heels = { x: 72, s: 90, aR: [285, 300], lR: [340, 180, 180] };
const supine = { x: 80, s: 180, h: 180, aR: [5, 0], lR: [0, 0, 80] };
const prone = { x: 78, s: 0, h: 0, aR: [185, 180], lR: [180, 180, 180] };
const lunge = { x: 76, s: 90, aR: [262, 300], lR: [20, 270, 0], lL: [217, 180, 180] };

const deepSquat = { v: 'f', x: 80, s: 90, aR: [300, 170, 90, 0.8], aL: [240, 10, 90, 0.8], lR: [20, 275, 300, 0.75, 0.9], lL: [160, 265, 240, 0.75, 0.9] };

const STRETCHES = {
  // ---------- Cou ----------
  'neck-tilt': { ...standF, h: 58, aR: [82, 168], hl: ['neck'], from: { h: 90, aR: [288, 274] } },
  'neck-rot': { ...standF, nose: 1, hl: ['neck'], from: { nose: 0 } },
  'neck-levator': { ...standF, h: 66, nose: 0.8, aR: [80, 165], hl: ['neck'], from: { h: 90, nose: 0, aR: [288, 274] } },
  'neck-flex': { ...chair, h: 50, aR: [42, 150], hl: ['neck'], from: { h: 90, aR: [70, 155] } },
  'neck-scalene': { ...standF, h: 120, nose: -0.3, aR: [262, 150], hl: ['neck'], from: { h: 90, nose: 0 } },

  // ---------- Épaules ----------
  'sh-cross': { ...standF, aR: [186, 180], aL: [278, 25], hl: ['shoR'], from: { aR: [288, 274], aL: [252, 266] } },
  'sh-pec-wall': { ...standF, x: 72, wall: 92, aR: [0, 90], sw: 4, nose: -0.9, hl: ['shoR'], from: { sw: 7, nose: 0 } },
  'sh-triceps': { ...standF, aR: [95, 250], aL: [100, 20], hl: ['uaR'], from: { aR: [288, 274], aL: [252, 266] } },
  'sh-puppy': { ...quad, x: 56, s: -24, h: -5, aR: [355, 0], hl: ['shoR', 'upback'], from: { s: 14, h: 25, aR: [270, 270] } },
  'sh-chair-prayer': { ...quad, x: 48, s: -8, h: -40, aR: [18, 115], chair: 86, stool: true, hl: ['shoR', 'upback'], from: { s: 6, h: 0 } },
  'sh-clasp-fold': { ...stand, s: -50, h: -75, aR: [105, 100], hl: ['shoR'], from: { s: 90, h: 90, aR: [248, 252] } },
  'sh-sleeper': { top: true, x: 92, y: 46, s: 180, h: 180, lR: [70, 340, 60], aR: [90, 12], aL: [72, 28], hl: ['shoR'], from: { aR: [90, 78], aL: [72, 66] } },
  'sh-ext-seated': { ...sit, x: 70, s: 112, h: 100, aR: [232, 250, 180], lR: [25, 320, 20], hl: ['shoR'], from: { s: 96, h: 92, aR: [250, 262, 180] } },

  // ---------- Haut du dos ----------
  'th-openbook': { top: true, x: 92, y: 48, s: 180, h: 180, lR: [90, 0, 80], aL: [90, 90], aR: [270, 270], face: -0.6, hl: ['upback'], from: { aR: [90, 90], face: 1 } },
  'th-thread': { ...quad, x: 58, s: -27, h: -8, aL: [352, 0], aR: [188, 180], hl: ['upback', 'shoR'], from: { s: 14, h: 25, aL: [270, 270], aR: [270, 270] } },
  'th-catcow': { ...quad, b: 6, h: -25, hl: ['spine'], loop: true, dur: 4.5, from: { b: -5, h: 50 } },
  'th-twist-seated': { ...sit, lR: [62, 292, 0], lL: [0, 0, 90], sw: 6, face: -0.2, aR: [248, 262], aL: [335, 345], hl: ['upback'], from: { sw: 0, face: 1, aR: [280, 300], aL: [300, 330] } },
  'th-ext-chair': { ...chair, s: 100, b: -6, h: 128, aR: [70, 172], hl: ['upback'], from: { s: 90, b: 0, h: 90, aR: [58, 160] } },
  'th-quad-rot': { ...quad, sw: -5, face: 0.1, aR: [96, 252], hl: ['upback'], from: { sw: 0, face: 1, aR: [292, 112] } },

  // ---------- Poignets ----------
  'wr-flexors': { ...stand, aR: [0, 0, 105], aL: [12, 356], hl: ['wristR', 'faR'], from: { aR: [0, 0, 0], aL: [268, 272] } },
  'wr-extensors': { ...stand, aR: [0, 0, 265], aL: [350, 2], hl: ['wristR', 'faR'], from: { aR: [0, 0, 0], aL: [268, 272] } },
  'wr-prayer': { ...standF, aR: [290, 180, 90], aL: [250, 0, 90], hl: ['wristR'], from: { aR: [270, 140, 90], aL: [270, 40, 90] } },
  'wr-quad-rev': { ...quad, x: 56, aR: [287, 287, 180], lR: [252, 180, 180], hl: ['wristR', 'faR'], from: { x: 62, aR: [270, 270, 180], lR: [270, 180, 180] } },
  'wr-quad-back': { ...quad, x: 58, aR: [281, 281, 180], lR: [258, 180, 180], hl: ['wristR', 'faR'], from: { x: 62, aR: [270, 270, 180], lR: [270, 180, 180] } },

  // ---------- Bas du dos ----------
  'lb-child': { ...heels, x: 60, s: -4, b: 5, h: -25, aR: [4, 0], lR: [355, 180, 180], hl: ['lowback'], from: { s: 90, b: 0, h: 90, aR: [285, 300], lR: [340, 180, 180] } },
  'lb-knees-chest': { ...supine, b: 3, lR: [125, 5, 80], aR: [45, 18], hl: ['lowback'], from: { b: 0, lR: [60, 300, 0], aR: [5, 0] } },
  'lb-twist': { v: 'f', top: true, x: 92, y: 46, s: 180, h: 180, pa: 180, aR: [90, 90], aL: [270, 270], lL: [0, 0, 0], lR: [292, 10, 0], nose: 0.9, hl: ['lowback', 'pelvis'], from: { lR: [0, 0, 0], nose: 0 } },
  'lb-sphinx': { ...prone, x: 70, s: 25, b: -5, h: 62, aR: [300, 0], hl: ['lowback'], from: { s: 3, b: 0, h: 5, aR: [335, 0] } },
  'lb-ql': { v: 'f', top: true, x: 106, y: 48, s: 180, h: 178, pa: 180, b: -5, aR: [150, 152], aL: [166, 160], lR: [172, 0, 0, 0.9, 0.9], lL: [188, 0, 0, 0.9, 0.9], hl: ['lowback'], from: { b: 0, aR: [176, 178], aL: [184, 182] } },
  'lb-cobra': { ...prone, x: 66, s: 46, b: -7, h: 78, aR: [308, 290], hl: ['lowback'], from: { s: 3, b: 0, h: 5, aR: [195, 330] } },
  'lb-ragdoll': { ...stand, x: 70, s: -64, b: 6, h: -85, aR: [270, 266], lR: [282, 256, 0], hl: ['lowback'], from: { s: 90, b: 0, h: 90, aR: [268, 272], lR: [270, 270, 0] } },

  // ---------- Fléchisseurs de hanche ----------
  'hip-lunge': { ...lunge, hl: ['thL'], from: { lR: [0, 270, 0], lL: [250, 180, 180] } },
  'hip-standing': { ...stand, aR: [262, 300], lR: [300, 265, 0], lL: [238, 250, 320], hl: ['thL'], from: { lR: [270, 270, 0], lL: [270, 270, 0] } },
  'hip-thomas': { x: 98, y: 55, s: 180, h: 180, bed: [28, 100], lR: [125, 350, 80], aR: [42, 15], lL: [332, 275, 350], hl: ['thL'], from: { lL: [20, 285, 350] } },
  'hip-lunge-reach': { ...lunge, s: 100, aL: [96, 100], hl: ['thL'], from: { s: 90, aL: [262, 300] } },
  'hip-lizard': { x: 72, s: 20, h: 25, aR: [282, 350], lR: [35, 265, 0], lL: [200, 185, 180], hl: ['thL', 'pelvis'], from: { s: 45, h: 50, aR: [276, 270] } },
  'hip-couch': { x: 80, wall: 62, s: 90, aR: [300, 340], lR: [10, 270, 0], lL: [235, 90, 90], hl: ['thL'], from: { s: 48, h: 60, aR: [282, 275] } },

  // ---------- Fessiers ----------
  'gl-fig4': { ...supine, lL: [115, 5, 80], lR: [98, 335, 60, 1, 0.5], aR: [50, 25], hl: ['pelvis'], from: { lL: [60, 300, 0], lR: [78, 335, 60, 1, 0.5], aR: [5, 0] } },
  'gl-fig4-chair': { v: 'f', x: 80, s: 90, ts: 0.68, chairF: true, lL: [268, 270, 270, 0.3], lR: [335, 183, 200, 0.9, 0.9], aR: [300, 250], aL: [240, 290], hl: ['pelvis'], from: { ts: 1 } },
  'gl-knee-cross': { ...supine, lR: [132, 10, 80], lL: [0, 0, 80], aR: [48, 20], hl: ['pelvis'], from: { lR: [60, 300, 0], aR: [5, 0] } },
  'gl-pigeon': { x: 80, s: 15, h: 10, aR: [10, 0], lL: [180, 180, 180], lR: [0, 200, 180, 0.7, 0.6], hl: ['pelvis'], from: { s: 80, h: 85, aR: [290, 275] } },
  'gl-9090': { v: 'f', x: 80, s: 90, ts: 0.7, lR: [355, 275, 0, 1, 0.35], lL: [185, 200, 180, 1, 0.5], aR: [285, 280], aL: [255, 260], hl: ['pelvis'], from: { ts: 1 } },
  'gl-shoelace': { v: 'f', x: 80, s: 90, ts: 0.66, lR: [262, 185, 180, 0.3, 0.8], lL: [278, 355, 0, 0.3, 0.8], aR: [285, 280], aL: [255, 260], hl: ['pelvis'], from: { ts: 1 } },

  // ---------- Ischio-jambiers ----------
  'hs-supine': { ...supine, lR: [100, 100, 190], lL: [0, 0, 80], aR: [68, 84], hl: ['thR'], from: { lR: [45, 45, 135], aR: [30, 40] } },
  'hs-fold-soft': { ...stand, x: 70, s: -62, h: -78, aR: [270, 268], lR: [266, 264, 0], hl: ['thR'], from: { lR: [292, 248, 0] } },
  'hs-janu': { ...sit, s: 34, b: 4, h: 15, aR: [338, 350], lR: [0, 0, 90], lL: [330, 200, 180, 0.6, 0.5], hl: ['thR'], from: { s: 90, b: 0, h: 90, aR: [280, 300] } },
  'hs-half-split': { x: 60, s: 20, b: 2, h: 10, aR: [282, 275], lL: [262, 180, 180], lR: [330, 330, 70], hl: ['thR'], from: { s: 80, b: 0, h: 85 } },
  'hs-seated-fold': { ...sit, s: 30, b: 5, h: 8, aR: [344, 352], hl: ['thR'], from: { s: 90, b: 0, h: 90, aR: [280, 300] } },
  'hs-pyramid': { ...stand, x: 72, s: -58, h: -70, aR: [270, 270], lR: [290, 290, 0], lL: [250, 250, 0], hl: ['thR'], from: { s: 90, h: 90 } },
  'hs-wide-fold': { ...standF, ts: -0.75, lR: [305, 305, 330], aR: [275, 270], aL: [265, 270], hl: ['thR', 'thL'], from: { ts: 1, aR: [285, 275], aL: [255, 265] } },
  'hs-front-split': { x: 70, s: 82, aR: [276, 270], lR: [343, 343, 60], lL: [215, 185, 180], hl: ['thR'], from: { lR: [330, 330, 70], lL: [262, 180, 180] } },

  // ---------- Quadriceps ----------
  'qd-standing': { ...stand, aR: [254, 264], lL: [270, 270, 0], lR: [260, 110, 150], hl: ['thR'], from: { aR: [268, 272], lR: [270, 270, 0] } },
  'qd-side': { top: true, x: 86, y: 44, s: 180, h: 180, lL: [12, 345, 60], lR: [348, 195, 200], aR: [330, 340], aL: [100, 170], hl: ['thR'], from: { lR: [12, 345, 60], aR: [350, 0] } },
  'qd-prone': { ...prone, lL: [180, 180, 180], lR: [180, 38, 60], aR: [166, 170], hl: ['thR'], from: { lR: [180, 95, 90] } },
  'qd-lunge-grab': { ...lunge, lL: [217, 62, 60], aL: [248, 238], hl: ['thL'], from: { lL: [217, 180, 180], aL: [262, 300] } },
  'qd-hero': { ...heels, lR: [352, 180, 180], hl: ['thR'], from: { lR: [270, 180, 180] } },
  'qd-hero-reclined': { ...heels, x: 86, s: 150, h: 140, aR: [258, 180], lR: [352, 180, 180], hl: ['thR'], from: { s: 90, h: 90, aR: [285, 300] } },

  // ---------- Adducteurs ----------
  'ad-butterfly': { v: 'f', x: 80, s: 90, lR: [354, 190, 180, 0.9, 0.75], aR: [292, 250], aL: [248, 290], hl: ['thR', 'thL'], from: { lR: [22, 216, 180, 0.9, 0.75] } },
  'ad-kneeling': { v: 'f', x: 74, s: 90, ts: 0.25, aR: [276, 272, 270, 0.72], aL: [264, 268, 270, 0.72], lL: [270, 270, 270, 0.75, 0.1], lR: [336, 336, 0], hl: ['thR'], from: { aR: [276, 272, 270, 0.95], aL: [264, 268, 270, 0.95], lL: [270, 270, 270, 1, 0.1], lR: [324, 324, 0] } },
  'ad-wall': { v: 'f', wallBack: true, x: 80, y: 68, s: 270, ts: 0.2, aR: [0, 0], aL: [180, 180], lR: [55, 55, 90], hl: ['thR', 'thL'], from: { lR: [84, 84, 90] } },
  'ad-frog': { v: 'f', x: 80, s: 90, ts: 0.2, aR: [275, 270, 270], aL: [265, 270, 270], lR: [352, 270, 270, 1, 0.2], hl: ['thR', 'thL'], from: { lR: [318, 270, 270, 1, 0.2] } },
  'ad-cossack': { v: 'f', x: 88, s: 90, aR: [300, 250], aL: [240, 290], lR: [350, 262, 290], lL: [215, 215, 100], hl: ['thL'], from: { x: 80, lR: [300, 300, 330], lL: [240, 240, 210] } },
  'ad-straddle': { v: 'f', x: 80, s: 90, ts: 0.5, aR: [262, 275], aL: [278, 265], lR: [356, 356, 60], hl: ['thR', 'thL'], from: { ts: 1, aR: [285, 280], aL: [255, 260] } },
  'ad-straddle-side': { v: 'f', x: 80, s: 38, h: 30, aR: [352, 352], aL: [62, 30], lR: [356, 356, 60], hl: ['thR'], from: { s: 90, h: 90, aR: [285, 280], aL: [255, 260] } },
  'ad-happy-baby': { ...supine, lR: [125, 88, 180], aR: [72, 84], hl: ['pelvis', 'thR'], from: { lR: [60, 300, 0], aR: [5, 0] } },
  'ad-supine-butterfly': { v: 'f', top: true, x: 86, y: 46, s: 180, h: 180, pa: 180, aR: [40, 40], aL: [-40, -40], lR: [38, 305, 0, 0.9, 0.9], lL: [-38, 55, 0, 0.9, 0.9], hl: ['thR', 'thL'], from: { lR: [8, 352, 0, 0.6, 0.6], lL: [-8, 8, 0, 0.6, 0.6] } },
  'ad-half-frog': { v: 'f', top: true, x: 88, y: 48, s: 180, h: 180, pa: 180, aR: [120, 185], aL: [240, 175], lL: [0, 0, 0], lR: [82, 0, 0], hl: ['thR', 'pelvis'], from: { lR: [10, 0, 0] } },
  'ad-deep-squat': { ...deepSquat, hl: ['thR', 'thL'], from: { lR: [55, 280, 290, 0.5, 0.9], lL: [125, 260, 250, 0.5, 0.9] } },

  // ---------- Mollets & chevilles ----------
  'an-calf-wall': { x: 64, wall: 96, s: 75, h: 80, aR: [10, 10, 90], lR: [305, 262, 0], lL: [240, 240, 0], hl: ['shL'], from: { s: 86, h: 88, lR: [285, 265, 0], lL: [262, 262, 0] } },
  'an-soleus': { x: 64, wall: 96, s: 75, h: 80, aR: [10, 10, 90], lR: [303, 262, 0], lL: [255, 232, 0], hl: ['shL'], from: { lR: [305, 262, 0], lL: [240, 240, 0] } },
  'an-step': { ...stand, x: 66, y: 40.5, step: [68, 112, 4], wall: 108, aR: [335, 5, 90], lR: [270, 270, 25], hl: ['shR'], from: { y: 38, lR: [270, 270, 0] } },
  'an-knee-wall': { x: 76, wall: 104, s: 90, aR: [300, 340], lL: [262, 180, 180], lR: [355, 245, 0], hl: ['shR', 'ankleR'], from: { x: 70, lR: [5, 270, 0] } },
  'an-squat': { x: 76, s: 66, h: 80, aR: [318, 62], lR: [28, 252, 0], hl: ['shR', 'ankleR'], from: { s: 90, h: 90, aR: [268, 272], lR: [270, 270, 0] } },
  'an-downdog': { x: 66, s: 320, h: 320, aR: [320, 320], lR: [254, 246, 340], lL: [264, 234, 325], hl: ['shR', 'shL'], loop: true, dur: 3, from: { lR: [264, 234, 325], lL: [254, 246, 340] } },
  'an-toes': { ...heels, lR: [345, 176, 270], hl: ['ankleR', 'ftR'], from: { lR: [298, 178, 270] } },
};

const standL = { ...stand, lL: [270, 270, 0] };
const squat = { x: 76, s: 66, h: 80, aR: [318, 62], lR: [28, 252, 0], lL: [28, 252, 0] };

// Activation moves: continuous back-and-forth or chained positions.
const ACTIVATIONS = {
  'act-neck-arcs': { ...standF, h: 58, hl: ['neck'], seq: [{ h: 90 }, { h: 122 }, { h: 90 }, {}] },
  'act-neck-turns': { ...standF, nose: 1, hl: ['neck'], seq: [{ nose: 0 }, { nose: -1 }, { nose: 0 }, {}] },
  'act-arm-circles': { ...stand, aR: [270, 270, 270, 0.78], hl: ['shoR'], lin: true, dur: 2.4, seq: [{ aR: [360, 360, 360, 0.78] }, { aR: [450, 450, 450, 0.78] }, { aR: [540, 540, 540, 0.78] }, { aR: [630, 630, 630, 0.78] }] },
  'act-pass-through': { ...stand, aR: [-50, -50, -50, 0.78], hl: ['shoR'], loop: true, dur: 3.4, from: { aR: [232, 232, 232, 0.78] } },
  'act-scap-pushup': { ...quad, b: 4, aR: [270, 270, 270, 1], hl: ['upback', 'shoR'], loop: true, dur: 2.4, from: { b: -4, s: 8, aR: [270, 270, 270, 0.84] } },
  'act-trunk-twist': { ...standF, aR: [305, 235], aL: [235, 305], hl: ['upback'], seq: [{ sw: 3.5, nose: 1 }, {}, { sw: 3.5, nose: -1 }, {}] },
  'act-quad-rot': { ...STRETCHES['th-quad-rot'], loop: true, dur: 3.4 },
  'act-wrist-circles': { ...standF, aR: [290, 180, 90], aL: [250, 0, 90], hl: ['wristR'], lin: true, dur: 2.4, seq: [{ aR: [290, 180, 180], aL: [250, 0, 180] }, { aR: [290, 180, 270], aL: [250, 0, 270] }, { aR: [290, 180, 360], aL: [250, 0, 360] }, { aR: [290, 180, 450], aL: [250, 0, 450] }] },
  'act-wrist-rocks': { ...quad, x: 68, aR: [254, 254, 0], lR: [287, 180, 180], hl: ['wristR', 'faR'], loop: true, dur: 2.6, from: { x: 62, aR: [270, 270, 0], lR: [270, 180, 180] } },
  'act-catcow': { ...STRETCHES['th-catcow'], dur: 3, hl: ['lowback'] },
  'act-side-bends': { ...standF, hl: ['spine'], dur: 5, seq: [{ s: 70, h: 62, aL: [76, 46, 46, 0.8] }, {}, { s: 110, h: 118, aR: [104, 134, 134, 0.8] }, {}] },
  'act-lunge-twist': { x: 72, s: 30, h: 48, face: 0.3, aL: [276, 276], aR: [92, 92], lR: [35, 265, 0], lL: [200, 185, 180], hl: ['upback', 'thL'], loop: true, dur: 3.6, from: { h: 35, face: 1, aR: [286, 345] } },
  'act-hip-circles': { ...quad, lL: [270, 180, 180], lR: [292, 196, 196], hl: ['pelvis', 'thR'], lin: true, dur: 3, seq: [{ lR: [275, 180, 180, 0.5] }, { lR: [244, 164, 164] }, { lR: [270, 180, 180] }, {}] },
  'act-high-knees': { ...standL, hl: ['pelvis'], seq: [{ lR: [10, 270, 0], aR: [300, 20] }, {}, { lL: [10, 270, 0], aR: [300, 20] }, {}] },
  'act-hip-gate': { ...standF, lL: [262, 270, 240], hl: ['pelvis', 'thR'], dur: 3, seq: [{ lR: [280, 270, 270, 0.3, 0.9] }, { lR: [352, 268, 270, 1, 0.9] }, {}] },
  'act-fire-hydrant': { ...quad, lL: [270, 180, 180], lR: [278, 180, 180, 0.3], hl: ['pelvis', 'thR'], loop: true, dur: 2.4, from: { lR: [270, 180, 180] } },
  'act-frog-rocks': { ...STRETCHES['ad-frog'], loop: true, dur: 3 },
  'act-squat-open': { ...deepSquat, hl: ['thR', 'thL'], seq: [{ lR: [4, 275, 300, 0.9, 0.9] }, {}, { lL: [176, 265, 240, 0.9, 0.9] }, {}] },
  'act-bridge': { ...supine, s: 197, aR: [0, 0], lR: [15, 300, 0], hl: ['pelvis'], loop: true, dur: 3, from: { s: 180, lR: [35, 311, 0] } },
  'act-9090-switch': { v: 'f', x: 80, s: 90, aR: [318, 285], aL: [222, 255], lR: [55, 290, 270, 1, 1], lL: [125, 250, 270, 1, 1], hl: ['pelvis'], dur: 5,
    seq: [{ lR: [-7, 180, 270, 1, 0.4], lL: [-20, 180, 270, 0.6, 1] }, {}, { lL: [187, 360, 270, 1, 0.4], lR: [200, 360, 270, 0.6, 1] }, {}] },
  'act-leg-swing': { ...standL, aR: [215, 200], lR: [322, 322, 52], hl: ['thR'], loop: true, dur: 2, from: { lR: [234, 226, 316] } },
  'act-inchworm': { x: 90, s: 15, h: 20, aR: [270, 270], lR: [195, 195, 270], hl: ['thR'], loop: true, dur: 5, from: { x: 60, s: -60, h: -75, lR: [268, 266, 0] } },
  'act-good-morning': { ...stand, x: 74, s: 15, h: 25, aR: [-40, 75], lR: [262, 275, 0], hl: ['thR'], loop: true, dur: 3.4, from: { x: 80, s: 90, h: 90, aR: [35, 150], lR: [270, 270, 0] } },
  'act-reverse-lunge': { ...standL, aR: [250, 320], hl: ['thR'], dur: 5, seq: [{ lR: [10, 270, 0], lL: [230, 176, 260] }, {}, { lL: [10, 270, 0], lR: [230, 176, 260] }, {}] },
  'act-heel-pull': { ...standL, hl: ['thR'], seq: [{ lR: [260, 110, 150], aR: [254, 264] }, {}, { lL: [260, 110, 150], aR: [254, 264] }, {}] },
  'act-side-swing': { ...standF, lL: [262, 270, 240], lR: [322, 322, 340], hl: ['thR'], loop: true, dur: 2, from: { lR: [250, 250, 250] } },
  'act-cossack': { v: 'f', x: 80, s: 90, aR: [300, 250], aL: [240, 290], lR: [300, 300, 330], lL: [240, 240, 210], hl: ['thR', 'thL'], dur: 5,
    seq: [{ x: 88, lR: [350, 262, 290], lL: [215, 215, 210] }, {}, { x: 72, lL: [190, 278, 250], lR: [325, 325, 330] }, {}] },
  'act-squat-pry': { ...squat, hl: ['ankleR', 'shR'], seq: [{ lR: [16, 238, 0] }, {}, { lL: [16, 238, 0] }, {}] },
  'act-ankle-rocks': { ...STRETCHES['an-knee-wall'], loop: true, dur: 2.6 },
  'act-pedal-dog': { ...STRETCHES['an-downdog'], dur: 2 },
  'act-pogo': { ...stand, y: 34, aR: [262, 290], lR: [270, 270, 318], hl: ['shR'], loop: true, dur: 0.7, from: { y: 42, lR: [270, 270, 0] } },
};

export const POSES = { ...STRETCHES, ...ACTIVATIONS };
