// Animated articulated figure, drawn as inline SVG from a pose description (see js/poses.js).
// Angles are in degrees: 0 = towards the right of the screen, 90 = up, 180 = left, 270 = down.

const LEN = { spine: 24, head: 10, ua: 12, fa: 11, hand: 5, th: 17, sh: 16, ft: 6 };
const HEAD_R = 5.5;
const FLOOR = 78;
const W = { torso: 8, leg: 6, arm: 4.6 };
const C = { bg: '#12100e', near: '#f1e9dd', far: '#7a7166', prop: '#2b2722', line: '#453e36', hl: '#e8703a' };

const step = ([x, y], a, len) => [x + len * Math.cos((a * Math.PI) / 180), y - len * Math.sin((a * Math.PI) / 180)];
const mirror = (arr) => arr.map((a, i) => (i < 3 ? 180 - a : a));
const ease = (t) => t * t * (3 - 2 * t);
const f = (n) => Math.round(n * 10) / 10;

/** Fill in defaults so that two poses can be interpolated field by field. */
function normalize(p) {
  const front = p.v === 'f';
  const arm = (a) => [a[0], a[1], a[2] ?? a[1], a[3] ?? 1];
  const leg = (l) => [l[0], l[1], l[2] ?? (front ? 270 : 0), l[3] ?? 1, l[4] ?? 1];
  const aR = arm(p.aR ?? [270, 270]);
  const lR = leg(p.lR ?? [270, 270]);
  return {
    front,
    x: p.x ?? 80,
    y: p.y ?? null,
    s: p.s ?? 90,
    h: p.h ?? p.s ?? 90,
    ts: p.ts ?? 1,
    b: p.b ?? 0,
    sw: p.sw ?? (front ? 9 : 0),
    hw: p.hw ?? (front ? 5 : 0),
    pa: p.pa ?? 90,
    nose: p.nose ?? 0,
    face: p.face ?? 1,
    aR,
    aL: p.aL ? arm(p.aL) : front ? mirror(aR) : aR,
    lR,
    lL: p.lL ? leg(p.lL) : front ? mirror(lR) : lR,
  };
}

function lerp(a, b, t) {
  const out = { front: a.front };
  for (const k of Object.keys(a)) {
    if (k === 'front') continue;
    if (Array.isArray(a[k])) out[k] = a[k].map((v, i) => v + (b[k][i] - v) * t);
    else if (a[k] === null || b[k] === null) out[k] = null;
    else out[k] = a[k] + (b[k] - a[k]) * t;
  }
  return out;
}

/** Joint positions for a normalized pose; rests the figure on the floor unless y is given. */
function joints(n) {
  const J = {};
  J.pelvis = [n.x, n.y ?? 0];
  J.chest = step(J.pelvis, n.s, LEN.spine * n.ts);
  J.spine = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
    const on = [J.pelvis[0] + (J.chest[0] - J.pelvis[0]) * t, J.pelvis[1] + (J.chest[1] - J.pelvis[1]) * t];
    return step(on, n.s + 90, n.b * 4 * t * (1 - t));
  });
  J.head = step(J.chest, n.h, LEN.head * (n.front ? Math.max(-1, Math.min(1, n.ts)) : 1));
  J.neck = step(J.chest, n.h, 4.5 * (n.front ? Math.max(-1, Math.min(1, n.ts)) : 1));
  J.nose = n.front ? step(J.head, n.h - 90, n.nose * 4) : step(J.head, n.h - 90 * n.face, HEAD_R * 0.9);
  for (const [side, sign, a, l] of [['R', -1, n.aR, n.lR], ['L', 1, n.aL, n.lL]]) {
    const sho = step(J.chest, n.s + 90 * sign, n.sw);
    const elbow = step(sho, a[0], LEN.ua * a[3]);
    const wrist = step(elbow, a[1], LEN.fa * a[3]);
    const hip = step(J.pelvis, n.pa + 90 * sign, n.hw);
    const knee = step(hip, l[0], LEN.th * l[3]);
    const ankle = step(knee, l[1], LEN.sh * l[4]);
    Object.assign(J, {
      [`sho${side}`]: sho,
      [`elbow${side}`]: elbow,
      [`wrist${side}`]: wrist,
      [`tip${side}`]: step(wrist, a[2], LEN.hand),
      [`hip${side}`]: hip,
      [`knee${side}`]: knee,
      [`ankle${side}`]: ankle,
      [`toe${side}`]: step(ankle, l[2], LEN.ft * (n.front ? 0.6 : 1)),
    });
  }
  if (n.y === null) {
    let low = -Infinity;
    for (const [name, p] of Object.entries(J)) {
      if (name === 'spine' || name === 'nose' || name === 'neck') continue;
      const r = name === 'head' ? HEAD_R : name === 'pelvis' ? W.torso / 2 : /^(sho|elbow|wrist|tip)/.test(name) ? W.arm / 2 : W.leg / 2;
      low = Math.max(low, p[1] + r);
    }
    const dy = FLOOR - low;
    for (const [name, p] of Object.entries(J)) {
      if (name === 'spine') p.forEach((q) => (q[1] += dy));
      else p[1] += dy;
    }
  }
  return J;
}

const armPts = (s) => [`sho${s}`, `elbow${s}`, `wrist${s}`, `tip${s}`];
const legPts = (s) => [`hip${s}`, `knee${s}`, `ankle${s}`, `toe${s}`];

/** What to draw, back to front. */
function shapes(front) {
  const far = front ? C.near : C.far;
  const list = front
    ? [
        { pts: legPts('L'), w: W.leg, c: C.near },
        { pts: legPts('R'), w: W.leg, c: C.near },
        { pts: ['spine'], w: W.torso, c: C.near },
        { pts: ['shoL', 'shoR'], w: W.arm, c: C.near, plain: true },
        { pts: ['hipL', 'hipR'], w: W.leg, c: C.near, plain: true },
        { pts: armPts('L'), w: W.arm, c: C.near },
        { pts: armPts('R'), w: W.arm, c: C.near },
      ]
    : [
        { pts: legPts('L'), w: W.leg, c: far },
        { pts: armPts('L'), w: W.arm, c: far },
        { pts: ['spine'], w: W.torso, c: C.near },
        { pts: legPts('R'), w: W.leg, c: C.near },
        { pts: armPts('R'), w: W.arm, c: C.near },
      ];
  list.push({ dot: 'head', r: HEAD_R, c: C.near }, { dot: 'nose', r: 1.4, c: C.bg, plain: true });
  return list;
}

const HIGHLIGHTS = {
  thR: { pts: ['hipR', 'kneeR'], w: W.leg },
  thL: { pts: ['hipL', 'kneeL'], w: W.leg },
  shR: { pts: ['kneeR', 'ankleR'], w: W.leg },
  shL: { pts: ['kneeL', 'ankleL'], w: W.leg },
  ftR: { pts: ['ankleR', 'toeR'], w: W.leg },
  uaR: { pts: ['shoR', 'elbowR'], w: W.arm },
  uaL: { pts: ['shoL', 'elbowL'], w: W.arm },
  faR: { pts: ['elbowR', 'wristR', 'tipR'], w: W.arm },
  spine: { pts: ['spine'], w: W.torso },
  lowback: { pts: ['spine'], w: W.torso, slice: [0, 4] },
  upback: { pts: ['spine'], w: W.torso, slice: [2, 6] },
  neck: { pts: ['chest', 'neck'], w: 5 },
  pelvis: { dot: 'pelvis', r: 5 },
  shoR: { dot: 'shoR', r: 4 },
  shoL: { dot: 'shoL', r: 4 },
  wristR: { dot: 'wristR', r: 3.3 },
  ankleR: { dot: 'ankleR', r: 3.8 },
  ankleL: { dot: 'ankleL', r: 3.8 },
};

function pointsOf(J, shape) {
  let pts = shape.pts.flatMap((name) => (name === 'spine' ? J.spine : [J[name]]));
  if (shape.slice) pts = pts.slice(...shape.slice);
  return pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
}

function props(pose, E) {
  const out = [];
  const rect = (x, y, w, h, c = C.prop, r = 1.5) =>
    `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${c}"/>`;
  if (pose.top) out.push(rect(12, 6, 136, 74, C.prop, 8));
  if (pose.wallBack) out.push(rect(20, 4, 120, 74, C.prop, 3));
  if (pose.wall != null) out.push(rect(pose.wall, 4, 5, 74, C.line));
  if (pose.bed) out.push(rect(pose.bed[0], 58, pose.bed[1] - pose.bed[0], 20, C.line, 3));
  if (pose.step) out.push(rect(pose.step[0], FLOOR - pose.step[2], pose.step[1] - pose.step[0], pose.step[2], C.line));
  if (pose.chair != null) {
    const cx = pose.chair === true ? E.pelvis[0] : pose.chair;
    const y = pose.chair === true ? E.pelvis[1] + W.torso / 2 : 62;
    out.push(rect(cx - 10, y, 23, 3, C.line), rect(cx - 10, y, 2.5, FLOOR - y, C.line), rect(cx + 10.5, y, 2.5, FLOOR - y, C.line));
    if (!pose.stool) out.push(rect(cx - 10, y - 24, 2.5, 25, C.line));
  }
  if (pose.chairF) {
    const y = E.pelvis[1] + W.torso / 2;
    out.push(rect(E.pelvis[0] - 14, y, 28, 3, C.line), rect(E.pelvis[0] - 14, y, 2.5, FLOOR - y, C.line), rect(E.pelvis[0] + 11.5, y, 2.5, FLOOR - y, C.line));
  }
  if (!pose.top) out.push(`<line x1="6" y1="${FLOOR}" x2="154" y2="${FLOOR}" stroke="${C.line}" stroke-width="1.5" stroke-linecap="round"/>`);
  return out.join('');
}

/**
 * SVG markup for a pose. `pose.from` overrides give the starting position;
 * the figure moves into the pose, holds it and comes back (or swings back and forth with `loop`).
 * `pose.seq` lists further positions to chain in a continuous loop instead.
 */
export function figureSvg(pose, { animate = true, at = 1 } = {}) {
  const end = normalize(pose);
  const start = normalize({ ...pose, ...(pose.from ?? {}) });
  const E = joints(end);

  // Timeline: `times` (0..1) and the joint positions at each of them.
  const N = 8;
  let times = [];
  let poses = [];
  const seq = pose.seq ? [end, ...pose.seq.map((o) => normalize({ ...pose, ...o }))] : null;
  const moving = animate && Boolean(pose.from || seq);
  if (seq) {
    // Chain of positions; the last one should match the first so that the loop is seamless.
    const K = seq.length - 1;
    for (let k = 0; k < K; k++) {
      for (let i = k ? 1 : 0; i <= N; i++) {
        times.push((k + i / N) / K);
        poses.push(joints(lerp(seq[k], seq[k + 1], pose.lin ? i / N : ease(i / N))));
      }
    }
    if (!moving) poses = [joints(lerp(seq[0], seq[1], at))];
  } else {
    const frames = [];
    if (pose.loop) {
      for (let i = 0; i <= N; i++) frames.push([(i / N) * 0.5, ease(i / N)]);
      for (let i = 1; i <= N; i++) frames.push([0.5 + (i / N) * 0.5, ease(1 - i / N)]);
    } else {
      frames.push([0, 0]);
      for (let i = 0; i <= N; i++) frames.push([0.08 + (i / N) * 0.24, ease(i / N)]);
      for (let i = 0; i <= N; i++) frames.push([0.82 + (i / N) * 0.15, ease(1 - i / N)]);
      frames.push([1, 0]);
    }
    times = frames.map(([t]) => t);
    poses = moving ? frames.map(([, t]) => joints(lerp(start, end, t))) : [joints(lerp(start, end, at))];
  }
  const dur = pose.dur ?? (seq ? (seq.length - 1) * 1.1 : pose.loop ? 3 : 5);
  const keyTimes = times.map((t) => f(t * 1000) / 1000).join(';');
  const anim = (attr, values) =>
    moving ? `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" keyTimes="${keyTimes}" values="${values.join(';')}"/>` : '';

  const poly = (shape, color, width, extra = '') => {
    const values = poses.map((J) => pointsOf(J, shape));
    return `<polyline points="${values[0]}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}>${anim('points', values)}</polyline>`;
  };
  const dot = (name, r, color, extra = '') =>
    `<circle cx="${f(poses[0][name][0])}" cy="${f(poses[0][name][1])}" r="${r}" fill="${color}"${extra}>${anim('cx', poses.map((J) => f(J[name][0])))}${anim('cy', poses.map((J) => f(J[name][1])))}</circle>`;

  const body = shapes(end.front)
    .map((shape) => {
      if (shape.dot) return (shape.plain ? '' : dot(shape.dot, shape.r + 1.3, C.bg)) + dot(shape.dot, shape.r, shape.c);
      return (shape.plain ? '' : poly(shape, pose.top || pose.wallBack ? C.prop : C.bg, shape.w + 2.6)) + poly(shape, shape.c, shape.w);
    })
    .join('');

  const pulse = animate ? '<animate attributeName="opacity" dur="1.4s" repeatCount="indefinite" values="1;0.5;1"/>' : '';
  const glow = (pose.hl ?? [])
    .map((name) => {
      const h = HIGHLIGHTS[name];
      if (!h) return '';
      return h.dot ? dot(h.dot, h.r, C.hl) : poly(h, C.hl, h.w);
    })
    .join('');

  return `<svg class="figure" viewBox="0 -6 160 96" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${props(pose, E)}${body}<g>${pulse}${glow}</g></svg>`;
}
