// 【ShootingStarMG60s.tsx】EP.03 射击之星 60s MG 正片：18 块 × 100 帧，锁 60s 实测 onset。
// 结构：序列先行（B1–B7）→ 3D 机制（B8–B10）→ A/B 双排原日K（B11–B15）→ 三开关（B16）→ 原日K 对照收尾（B17）→ 片尾钩子（B18）。
// 无人物、无弹幕；红涨绿跌按 OHLC 本色；OHLC 为构造示意、非统计口径。
import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {getTheme} from './tokens';
import {
  SEGMENT_A, SEGMENT_B, SHOOTING_STAR, PATTERN_INDEX, LEAD,
  bodyTop, bodyBottom, isUp, type Bar,
} from './data/bars';

const W = 1080;
const H = 1920;
const FPS = 30;
const DOWN3D = 0x3fb984;
const AMBER = 0xffb400;
const WHITE = 0xffffff;
const INK = '#F4F1EA';
const ACCENT = '#FFB400';
const MUTED = '#8A8F98';
const UP_HEX = '#E5534B';
const DOWN_HEX = '#3FB984';
const FONT = '"Microsoft YaHei","Source Han Sans SC","Noto Sans SC",sans-serif';
const MONO = '"Consolas","JetBrains Mono",monospace';
const T = (f: number) => f / FPS;

// 60s 实测 onset（每块取最强若干，归一化强度）
const HITS: {f: number; s: number}[] = [
  {f: 42, s: 0.67}, {f: 46, s: 0.67}, {f: 57, s: 1.00},
  {f: 114, s: 0.87}, {f: 157, s: 0.75}, {f: 160, s: 0.81}, {f: 171, s: 0.96},
  {f: 214, s: 0.74}, {f: 250, s: 0.57}, {f: 271, s: 0.77},
  {f: 321, s: 0.75}, {f: 328, s: 0.66}, {f: 371, s: 0.60}, {f: 385, s: 0.73},
  {f: 407, s: 0.77}, {f: 421, s: 0.81}, {f: 482, s: 0.76}, {f: 499, s: 0.67},
  {f: 514, s: 0.70}, {f: 550, s: 0.94}, {f: 557, s: 0.72}, {f: 596, s: 0.70},
  {f: 607, s: 0.71}, {f: 614, s: 0.65}, {f: 618, s: 0.86}, {f: 628, s: 0.78},
  {f: 710, s: 0.70}, {f: 732, s: 0.70}, {f: 778, s: 0.84}, {f: 800, s: 0.77},
  {f: 825, s: 0.85}, {f: 843, s: 0.66}, {f: 857, s: 0.69},
  {f: 971, s: 0.43}, {f: 982, s: 0.46}, {f: 1000, s: 0.61},
  {f: 1014, s: 0.72}, {f: 1053, s: 0.75}, {f: 1071, s: 0.88}, {f: 1085, s: 0.74},
  {f: 1110, s: 0.80}, {f: 1167, s: 0.78}, {f: 1178, s: 0.76},
  {f: 1271, s: 0.67}, {f: 1282, s: 0.76}, {f: 1293, s: 0.68},
  {f: 1303, s: 0.60}, {f: 1314, s: 0.48}, {f: 1339, s: 0.58},
  {f: 1414, s: 0.46}, {f: 1418, s: 0.52}, {f: 1429, s: 0.42},
  {f: 1507, s: 0.64}, {f: 1521, s: 0.64}, {f: 1528, s: 0.49}, {f: 1564, s: 0.51},
  {f: 1614, s: 0.72}, {f: 1678, s: 0.75},
  {f: 1700, s: 0.72}, {f: 1714, s: 0.49},
];

// ---------- 工具 ----------
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const outCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const outExpo = (x: number) => (clamp01(x) >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(x)));
const outBack = (x: number) => { const k = 1.7, u = clamp01(x) - 1; return 1 + (k + 1) * u * u * u + k * u * u; };
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const kf = (frame: number, pts: [number, number][]): number => {
  if (frame <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (frame <= pts[i][0]) {
      const [f0, v0] = pts[i - 1];
      const [f1, v1] = pts[i];
      return lerp(v0, v1, outCubic(clamp01((frame - f0) / (f1 - f0))));
    }
  }
  return pts[pts.length - 1][1];
};
const pulse = (t: number) => {
  let v = 0;
  for (const h of HITS) if (t >= T(h.f)) v = Math.max(v, h.s * Math.exp(-7 * (t - T(h.f))));
  return v;
};
const shake = (t: number) => {
  let v = 0;
  for (const h of HITS) if (t >= T(h.f)) v += h.s * Math.exp(-16 * (t - T(h.f))) * Math.sin((t - T(h.f)) * 180);
  return v;
};

// ---------- 数据派生（不写死数字） ----------
const SS_UP = SHOOTING_STAR.h - bodyTop(SHOOTING_STAR);
const SS_BODY = bodyTop(SHOOTING_STAR) - bodyBottom(SHOOTING_STAR);
const SS_LO = bodyBottom(SHOOTING_STAR) - SHOOTING_STAR.l;
const SS_RATIO = SS_UP / SS_BODY;
const A_NEXT = SEGMENT_A[PATTERN_INDEX + 1];
const B_NEXT = SEGMENT_B[PATTERN_INDEX + 1];
const A_PCT = ((A_NEXT.c - SHOOTING_STAR.c) / SHOOTING_STAR.c) * 100;
const B_PCT = ((B_NEXT.c - SHOOTING_STAR.c) / SHOOTING_STAR.c) * 100;

// 倒锤子：跌后同形（LEAD 镜像 + 形态纵向平移 −1.3，形状完全一致：上影 7 / 实体 1.5 / 下影 0.5）
const mirrorBar = (b: Bar): Bar => ({o: 200 - b.o, h: 200 - b.l, l: 200 - b.h, c: 200 - b.c});
const FALL_PATTERN: Bar = {...SHOOTING_STAR, o: 99.7, h: 106.7, l: 97.7, c: 98.2};
const FALL_SEQ: Bar[] = [...LEAD.map(mirrorBar), FALL_PATTERN];

// ---------- 2D 序列几何 ----------
const CH = {x0: 64, x1: 1016, y0: 592, y1: 1434};
const Y0 = 1350;
const PS = 24;
const yOf = (p: number) => Y0 - (p - 86) * PS;
const bx = (i: number) => 180 + i * 92;
const BODY_W = 44;
const SLOT_X = bx(PATTERN_INDEX); // 732

// ---------- 双排 / 对照几何 ----------
const CMP_S = 10;
const cbx = (i: number) => 136 + i * 100;
const cmpY = (p: number, base: number) => base - (p - 86) * CMP_S;

// ---------- 3D 几何（z=900 时 2D 槽位与 3D hero 对齐） ----------
const VIEW_HALF_H = Math.tan((38 / 2) * Math.PI / 180) * 900;
const VIEW_HALF_W = VIEW_HALF_H * (W / H);
const SLOT_CY = yOf((FALL_PATTERN.h + FALL_PATTERN.l) / 2);
const SLOT_WORLD = {
  x: ((SLOT_X - W / 2) / (W / 2)) * VIEW_HALF_W,
  y: ((H / 2 - SLOT_CY) / (H / 2)) * VIEW_HALF_H,
};
const HERO_UNIT = 48;
const HERO_MID = (SHOOTING_STAR.h + SHOOTING_STAR.l) / 2;
const hy = (p: number) => (p - HERO_MID) * HERO_UNIT;
const HERO_H = (SHOOTING_STAR.h - SHOOTING_STAR.l) * HERO_UNIT;
const SLOT_H_PX = (SHOOTING_STAR.h - SHOOTING_STAR.l) * PS;
const PX_PER_WORLD = (H / 2) / VIEW_HALF_H;
const HERO_SCALE_SLOT = (SLOT_H_PX / PX_PER_WORLD) / HERO_H;

// ---------- 3D 爆炸粒子 ----------
type Burst3D = {f: number; ax: number; ay: number; n: number; color: number; speed: number; life: number; seed: number; down?: number};
const BURSTS3D: Burst3D[] = [
  {f: 712, ax: 0, ay: 0, n: 150, color: DOWN3D, speed: 300, life: 1.0, seed: 31},
  {f: 712, ax: 0, ay: 0, n: 60, color: WHITE, speed: 200, life: 0.8, seed: 32},
  {f: 825, ax: 0, ay: hy(SHOOTING_STAR.h), n: 240, color: AMBER, speed: 360, life: 1.15, seed: 33, down: 130},
  {f: 825, ax: 0, ay: hy(SHOOTING_STAR.h), n: 140, color: DOWN3D, speed: 280, life: 1.0, seed: 34, down: 110},
  {f: 928, ax: 0, ay: hy((SHOOTING_STAR.h + bodyTop(SHOOTING_STAR)) / 2), n: 90, color: AMBER, speed: 220, life: 0.85, seed: 35},
  {f: 982, ax: 0, ay: hy(SHOOTING_STAR.h), n: 70, color: AMBER, speed: 200, life: 0.8, seed: 36},
];

// ---------- 2D 世界粒子 ----------
type BurstW = {f: number; x: number; y: number; n: number; speed: number; life: number; color: string; seed: number};
const BURSTS_W: BurstW[] = [
  {f: 57, x: SLOT_X, y: yOf(99.5), n: 26, speed: 95, life: 0.55, color: ACCENT, seed: 41},
  {f: 114, x: SLOT_X, y: yOf(108), n: 40, speed: 130, life: 0.60, color: ACCENT, seed: 42},
  {f: 328, x: bx(7), y: yOf(105), n: 36, speed: 120, life: 0.55, color: UP_HEX, seed: 43},
  {f: 550, x: bx(6), y: yOf(108), n: 110, speed: 260, life: 0.90, color: ACCENT, seed: 44},
  {f: 550, x: bx(6), y: yOf(101), n: 60, speed: 200, life: 0.80, color: UP_HEX, seed: 45},
  {f: 628, x: bx(6), y: yOf(106.7), n: 80, speed: 220, life: 0.85, color: ACCENT, seed: 46},
  {f: 1071, x: cbx(6), y: 1251, n: 60, speed: 180, life: 0.80, color: DOWN_HEX, seed: 47},
  {f: 1110, x: cbx(7), y: 740, n: 70, speed: 220, life: 0.85, color: UP_HEX, seed: 48},
  {f: 1282, x: cbx(8), y: 690, n: 140, speed: 300, life: 1.00, color: UP_HEX, seed: 49},
  {f: 1314, x: cbx(7), y: 1316, n: 150, speed: 320, life: 1.00, color: DOWN_HEX, seed: 50},
  {f: 1418, x: cbx(8), y: 1366, n: 100, speed: 260, life: 0.90, color: DOWN_HEX, seed: 51},
];

// ---------- 字幕（18 块 × 100 帧） ----------
const CUES: {s: string; c: string}[] = [
  {s: '', c: INK}, // B1 标题段：画面大字即标题
  {s: '见顶？', c: ACCENT},
  {s: '同一根K线', c: INK},
  {s: '两次相反结局', c: INK},
  {s: '上影 ≥ 2倍实体', c: ACCENT},
  {s: '涨后：射击之星', c: INK},
  {s: '跌后：倒锤子', c: INK},
  {s: '它只记一件事', c: INK},
  {s: '冲高，被砸回', c: INK},
  {s: '上影＝被拒绝的价格', c: ACCENT},
  {s: '换一段行情', c: ACCENT},
  {s: '收复上影', c: UP_HEX},
  {s: '只是换手', c: INK},
  {s: '跌破实体', c: DOWN_HEX},
  {s: '抛压兑现', c: DOWN_HEX},
  {s: '位置 → 次日 → 量', c: ACCENT},
  {s: '方向，藏在次日', c: ACCENT},
  {s: '', c: ACCENT}, // B18 钩子卡自带
];

// ---------- 2D 画布工具 ----------
const F = (sz: number, w = 700, mono = false) => `${w} ${sz}px ${mono ? MONO : FONT}`;
const line = (c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, col: string, lw: number, alpha = 1) => {
  c.save(); c.globalAlpha = c.globalAlpha * alpha; c.strokeStyle = col; c.lineWidth = lw;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
};
const txt = (c: CanvasRenderingContext2D, s: string, x: number, y: number, sz: number, col: string, align: CanvasTextAlign = 'left', w = 700, alpha = 1, mono = false, blur = 0) => {
  c.save(); c.globalAlpha = c.globalAlpha * alpha; c.fillStyle = col; c.font = F(sz, w, mono); c.textAlign = align;
  if (blur) { c.shadowColor = col; c.shadowBlur = blur; }
  c.fillText(s, x, y); c.restore();
};
const shatterText = (c: CanvasRenderingContext2D, s: string, x: number, y: number, sz: number, col: string, p: number, seed: number) => {
  c.save(); c.font = F(sz, 700); c.textAlign = 'center';
  const a0 = c.globalAlpha;
  let total = 0;
  for (const ch of s) total += c.measureText(ch).width;
  let xx = x - total / 2;
  for (let k = 0; k < s.length; k++) {
    const ch = s[k], wch = c.measureText(ch).width;
    const a = ((k * 71 + seed * 13) % 360) * Math.PI / 180;
    const r = 150 * outExpo(p) * (0.5 + ((k * 37) % 10) / 12);
    c.globalAlpha = a0 * (1 - outCubic(p));
    c.fillStyle = col;
    for (let j = 0; j < 5; j++) {
      const q = ((k * 17 + j * 29 + seed) % 100) / 100;
      const sx = xx + q * wch + Math.cos(a) * r * (1 + q);
      const sy = y - sz * 0.75 + q * sz * 0.85 + Math.sin(a) * r * (1 + q);
      const b = 4 + 6 * (1 - p);
      c.fillRect(sx, sy, b, b);
    }
    xx += wch;
  }
  c.restore();
};
// 单根日K：从开盘向收盘/影线生长，红涨绿跌按 OHLC 本色
const drawBar = (c: CanvasRenderingContext2D, b: Bar, x: number, ymap: (p: number) => number, w: number, q: number, alpha = 1) => {
  const col = isUp(b) ? UP_HEX : DOWN_HEX;
  const o = b.o;
  const cNow = o + (b.c - o) * q;
  const hNow = o + (b.h - o) * q;
  const lNow = o + (b.l - o) * q;
  c.save(); c.globalAlpha = c.globalAlpha * alpha;
  c.strokeStyle = col; c.fillStyle = col;
  c.lineWidth = Math.max(3, w * 0.13);
  c.beginPath(); c.moveTo(x, ymap(hNow)); c.lineTo(x, ymap(lNow)); c.stroke();
  const top = ymap(Math.max(o, cNow));
  const bot = ymap(Math.min(o, cNow));
  c.fillRect(x - w / 2, top, w, Math.max(3, bot - top));
  c.restore();
};
const rollNum = (v: number, startF: number, dur: number, dec: number, frame: number): string | null => {
  if (frame < startF) return null;
  const dt = (frame - startF) / FPS;
  const settle = clamp01(dt / 0.14);
  const jitter = settle < 1 ? (hash(frame * 11.3 + startF) - 0.5) * Math.abs(v) * 0.55 * (1 - settle) : 0;
  return (v * outExpo((dt - 0.02) / dur) + jitter).toFixed(dec);
};

// ---------- 2D 相机 ----------
type Cam = {s: number; fx: number; fy: number};
const camAt = (frame: number): Cam => {
  if (frame >= 100 && frame < 200) {
    const q = outCubic(clamp01((frame - 100) / 40));
    return {s: lerp(1, 1.08, q), fx: 540, fy: lerp(960, 1000, q)};
  }
  if (frame >= 200 && frame < 300) {
    const q = outExpo(clamp01((frame - 200) / 20));
    return {s: lerp(1.08, 1.85, q), fx: lerp(540, SLOT_X, q), fy: 1000};
  }
  if (frame >= 300 && frame < 400) {
    const q = outCubic(clamp01((frame - 300) / 12));
    return {s: lerp(1.85, 1, q), fx: lerp(SLOT_X, 540, q), fy: lerp(1000, 960, q)};
  }
  if (frame >= 400 && frame < 500) {
    const q = outExpo(clamp01((frame - 400) / 14));
    return {s: lerp(1, 2.15, q), fx: lerp(540, SLOT_X + 8, q), fy: lerp(960, 1000, q)};
  }
  if (frame >= 500 && frame < 700) {
    const q = outCubic(clamp01((frame - 500) / 14));
    return {s: lerp(2.15, 1.12, q), fx: lerp(SLOT_X + 8, 540, q), fy: lerp(1000, 980, q)};
  }
  if (frame >= 1000 && frame < 1600) {
    // 双排段不推近（保住卡标题与顶部大数字区），只做缓慢推进 + onset 冲击 punch
    const drift = outCubic(clamp01((frame - 1030) / 60));
    const p1 = frame >= 1282 ? Math.exp(-(frame - 1282) / 6) * 0.05 : 0;
    const p2 = frame >= 1314 ? Math.exp(-(frame - 1314) / 6) * 0.055 : 0;
    return {s: 1 + 0.05 * drift + p1 + p2, fx: 540, fy: 960 - 16 * drift};
  }
  return {s: 1, fx: 540, fy: 960};
};
const withCam = (c: CanvasRenderingContext2D, cam: Cam, fn: () => void) => {
  c.save();
  c.translate(W / 2, H / 2);
  c.scale(cam.s, cam.s);
  c.translate(-cam.fx, -cam.fy);
  fn();
  c.restore();
};
const toS = (cam: Cam, x: number, y: number): [number, number] => [
  W / 2 + (x - cam.fx) * cam.s,
  H / 2 + (y - cam.fy) * cam.s,
];

// ---------- 世界层：日K序列（B1–B7） ----------
const BAR_IN = [6, 14, 24, 34, 42, 46, 57];
const BAR_IN_6 = [512, 518, 524, 530, 536, 543, 550];
const BAR_IN_7 = [600, 605, 610, 615, 620, 624, 628];

const drawSeq = (c: CanvasRenderingContext2D, frame: number) => {
  c.fillStyle = 'rgba(20,22,26,0.92)';
  c.fillRect(CH.x0, CH.y0, CH.x1 - CH.x0, CH.y1 - CH.y0);
  c.strokeStyle = '#3A3F47'; c.lineWidth = 2;
  c.strokeRect(CH.x0, CH.y0, CH.x1 - CH.x0, CH.y1 - CH.y0);
  [90, 95, 100, 105, 110].forEach((p) => {
    const y = yOf(p);
    c.save(); c.strokeStyle = '#454B54'; c.lineWidth = 1.5; c.setLineDash([8, 10]); c.globalAlpha = 0.7;
    c.beginPath(); c.moveTo(CH.x0 + 8, y); c.lineTo(CH.x1 - 66, y); c.stroke(); c.restore();
    txt(c, String(p), CH.x1 - 18, y + 8, 22, MUTED, 'right', 500, 0.9, true);
  });
  txt(c, '日K · 构造示意', CH.x0 + 26, CH.y0 + 44, 24, MUTED, 'left', 500, 0.9);

  const pat = frame < 600 ? SHOOTING_STAR : FALL_PATTERN;

  if (frame < 500) {
    SEGMENT_A.forEach((b, i) => {
      if (i > 6 && frame < 300) return;
      let q = 0;
      if (i < 7) q = outCubic(clamp01((frame - BAR_IN[i]) / (i === 6 ? 12 : 9)));
      else if (i === 7) q = outCubic(clamp01((frame - 321) / 10));
      else q = outCubic(clamp01((frame - 371) / 12));
      if (q > 0) drawBar(c, b, bx(i), yOf, BODY_W, q);
    });
  } else if (frame < 600) {
    SEGMENT_A.slice(0, 7).forEach((b, i) => {
      const q = outCubic(clamp01((frame - BAR_IN_6[i]) / (i === 6 ? 12 : 8)));
      if (q > 0) drawBar(c, b, bx(i), yOf, BODY_W, q);
    });
    const a = outCubic(clamp01((frame - 516) / 10));
    if (a > 0) {
      txt(c, '上涨之后', CH.x0 + 40, 700, 34, UP_HEX, 'left', 700, a);
      txt(c, '前 6 根连续抬升', CH.x0 + 40, 738, 24, MUTED, 'left', 500, a);
    }
  } else {
    FALL_SEQ.forEach((b, i) => {
      const q = outCubic(clamp01((frame - BAR_IN_7[i]) / (i === 6 ? 12 : 8)));
      if (q > 0) drawBar(c, b, bx(i), yOf, BODY_W, q);
    });
    const a = outCubic(clamp01((frame - 604) / 10));
    if (a > 0) {
      txt(c, '下跌之后', CH.x0 + 40, 700, 34, DOWN_HEX, 'left', 700, a);
      txt(c, '同样的形状，叫倒锤子', CH.x0 + 40, 738, 24, MUTED, 'left', 500, a);
    }
  }

  const ring = (f: number, col: string, x: number, y: number) => {
    if (frame < f || frame >= f + 34) return;
    const dec = Math.exp(-(frame - f) / 7);
    c.save(); c.globalAlpha = 0.85 * dec; c.strokeStyle = col; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 24;
    c.beginPath(); c.arc(x, y, 56 + 70 * (1 - dec), 0, Math.PI * 2); c.stroke(); c.restore();
  };
  ring(57, ACCENT, SLOT_X, yOf(99.5));
  ring(550, ACCENT, SLOT_X, yOf(101));
  ring(628, ACCENT, SLOT_X, yOf(98.2));

  // 琥珀虚线框
  if (frame >= 98) {
    const hi = clamp01((frame - 98) / 6);
    const top = yOf(pat.h) - 18;
    const bot = yOf(pat.l) + 18;
    c.save(); c.globalAlpha = c.globalAlpha * hi; c.strokeStyle = ACCENT; c.lineWidth = 3; c.setLineDash([10, 8]);
    c.strokeRect(SLOT_X - 38, top, 76, bot - top);
    c.restore();
  }

  // 上影扫描高亮
  if (frame >= 104) {
    const q = outCubic(clamp01((frame - 104) / 10));
    const topY = yOf(pat.h), botY = yOf(bodyTop(pat));
    const curY = lerp(botY, topY, q);
    c.save(); c.fillStyle = 'rgba(255,180,0,0.20)'; c.fillRect(SLOT_X - 21, curY, 42, botY - curY);
    c.fillStyle = ACCENT; c.fillRect(SLOT_X - 27, curY - 2, 54, 4); c.restore();
  }

  // B4：A 的次日 +5.5%（f328）；B 的 -6.5% 绿箭头（f385）
  if (frame >= 328 && frame < 500) {
    const a = clamp01((frame - 328) / 8);
    txt(c, '+' + A_PCT.toFixed(1) + '%', bx(7), yOf(113.6), 32, UP_HEX, 'center', 800, a, false, 8);
  }
  if (frame >= 385 && frame < 500) {
    const q = outExpo(clamp01((frame - 385) / 10));
    const x = SLOT_X + 48;
    const yA = yOf(98.2);
    const yB = lerp(yA, yOf(92), q);
    c.save(); c.strokeStyle = DOWN_HEX; c.fillStyle = DOWN_HEX; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, yA); c.lineTo(x, yB); c.stroke();
    c.beginPath(); c.moveTo(x - 14, yB - 14); c.lineTo(x, yB); c.lineTo(x + 14, yB - 14); c.stroke();
    c.restore();
    if (q > 0.9) txt(c, B_PCT.toFixed(1) + '%', x + 14, (yA + yOf(92)) / 2 + 10, 34, DOWN_HEX, 'left', 800, clamp01((q - 0.9) / 0.1), false, 8);
  }
};

// ---------- 世界层：A/B 双排原日K（B11–B15） ----------
const DA_IN = [1000, 1003, 1006, 1009, 1012, 1015, 1018, 1100, 1200];
const DB_IN = [1040, 1043, 1046, 1049, 1052, 1055, 1058, 1300, 1400];

const drawDual = (c: CanvasRenderingContext2D, frame: number) => {
  const fade = frame >= 1500 ? 1 - clamp01((frame - 1500) / 16) : 1;
  if (fade <= 0.01) return;
  c.save();
  c.globalAlpha = fade;

  const card = (y: number, title: string, col: string, alpha: number, dy: number) => {
    if (alpha <= 0.01) return;
    c.save(); c.globalAlpha = c.globalAlpha * alpha; c.translate(0, dy);
    c.fillStyle = 'rgba(20,22,26,0.94)';
    c.fillRect(56, y, 968, 490);
    c.strokeStyle = '#3A3F47'; c.lineWidth = 2; c.strokeRect(56, y, 968, 490);
    c.restore();
    txt(c, title, 104, y + 62, 38, col, 'left', 700, alpha);
    line(c, 104, y + 84, 976, y + 84, '#3A3F47', 1.5, alpha);
  };
  const bIn = outCubic(clamp01((frame - 1040) / 10));
  card(470, 'A · 次日收复上影，继续上攻', UP_HEX, 1, 0);
  card(990, 'B · 次日跌破实体，转而下行', DOWN_HEX, bIn, 24 * (1 - bIn));

  const panel = (seq: Bar[], boxY: number, base: number, starts: number[], isA: boolean, alpha: number) => {
    if (alpha <= 0.01) return;
    c.save();
    c.translate(0, isA ? 0 : 24 * (1 - bIn));
    seq.forEach((b, i) => {
      const t0 = starts[i];
      if (frame < t0) return;
      const q = outCubic(clamp01((frame - t0) / (i >= 7 ? 14 : 8)));
      if (q <= 0) return;
      drawBar(c, b, cbx(i), (p) => cmpY(p, base), 34, q, alpha);
    });
    const x = cbx(PATTERN_INDEX);
    const hq = clamp01((frame - (isA ? 1016 : 1060)) / 8);
    if (hq > 0) {
      c.save(); c.globalAlpha = c.globalAlpha * alpha * hq; c.strokeStyle = ACCENT; c.lineWidth = 2.5; c.setLineDash([7, 6]);
      c.strokeRect(x - 26, cmpY(SHOOTING_STAR.h, base) - 8, 52, (SHOOTING_STAR.h - SHOOTING_STAR.l) * CMP_S + 16);
      c.restore();
      txt(c, '形态', x, boxY + 460, 22, ACCENT, 'center', 600, alpha * hq);
    }
    ([7, 8] as const).forEach((i) => {
      const q = outCubic(clamp01((frame - starts[i]) / 10));
      if (q > 0) txt(c, i === 7 ? '次日' : '再日', cbx(i), boxY + 460, 22, MUTED, 'center', 600, alpha * q);
    });
    c.restore();
  };
  panel(SEGMENT_A, 470, 930, DA_IN, true, 1);
  panel(SEGMENT_B, 990, 1386, DB_IN, false, bIn);

  // A 卡：次日收盘 105 收复线（B12）
  if (frame >= 1108 && frame < 1500) {
    const q = clamp01((frame - 1108) / 8);
    const y = cmpY(105, 930);
    line(c, 640, y, 1010, y, UP_HEX, 2, q);
    txt(c, '次日收 105 · 收复上影 1/2 以上', 110, y - 12, 20, UP_HEX, 'left', 600, q);
  }
  // A 卡：上影顶 108 越过线（B13）
  if (frame >= 1240 && frame < 1500) {
    const q = clamp01((frame - 1240) / 8);
    const y = cmpY(108, 930);
    line(c, 640, y, 1010, y, ACCENT, 2, q);
    txt(c, '越过上影顶 108', 110, y - 12, 20, ACCENT, 'left', 600, q);
  }
  // B 卡：实体下沿 99 跌破线（B14）
  if (frame >= 1306 && frame < 1500) {
    const q = clamp01((frame - 1306) / 8);
    const y = cmpY(99, 1386);
    line(c, 640, y, 1010, y, DOWN_HEX, 2, q);
    txt(c, '跌破实体下沿 99', 110, y + 28, 20, DOWN_HEX, 'left', 600, q);
  }
  c.restore();
};

// ---------- 世界层：2D 粒子 ----------
const drawBurstsW = (c: CanvasRenderingContext2D, t: number, frame: number) => {
  void frame;
  for (const b of BURSTS_W) {
    const dt = t - T(b.f);
    if (dt < 0 || dt > b.life) continue;
    const q = dt / b.life;
    const cx = b.x, cy = b.y;
    const fade = 1 - outCubic(q);

    c.save();
    c.globalAlpha = 0.55 * fade; c.strokeStyle = b.color; c.lineWidth = 6 * (1 - q) + 1;
    c.beginPath(); c.arc(cx, cy, 30 + 220 * outExpo(q), 0, Math.PI * 2); c.stroke();
    c.globalAlpha = 0.3 * fade; c.lineWidth = 2;
    c.beginPath(); c.arc(cx, cy, 14 + 150 * outExpo(q), 0, Math.PI * 2); c.stroke();
    c.restore();

    if (q < 0.5) {
      c.save(); c.globalAlpha = 0.45 * (1 - q / 0.5); c.strokeStyle = b.color; c.lineWidth = 2.5;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + hash(i + b.seed) * 0.2;
        const r0 = 46 + 180 * outExpo(q);
        const len = 40 + 80 * hash(i * 3 + b.seed);
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        c.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len));
        c.stroke();
      }
      c.restore();
    }

    c.save(); c.shadowColor = b.color; c.shadowBlur = 6;
    const N = Math.min(170, b.n);
    for (let i = 0; i < N; i++) {
      const a = hash(i * 3.1 + b.seed * 17) * Math.PI * 2;
      const sp = 0.22 + 1.15 * hash(i * 7.3 + b.seed * 53);
      const v = b.speed * 1.6 * sp;
      const drag = 1 - 0.45 * q;
      const r = v * dt * drag;
      const r0 = Math.max(0, r - (14 + 22 * (1 - q)));
      const grav = 110 * dt * dt;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r + grav;
      const x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0 + grav * 0.88;
      c.globalAlpha = fade * (0.45 + 0.55 * hash(i * 13 + b.seed));
      c.fillStyle = i % 9 === 0 ? INK : b.color;
      const kind = i % 3;
      if (kind === 0) {
        c.strokeStyle = c.fillStyle; c.lineWidth = 2 + 4 * (1 - q);
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
      } else if (kind === 1) {
        c.beginPath(); c.arc(x, y, (2.5 + 6 * (1 - q)) * (0.5 + hash(i * 19)), 0, Math.PI * 2); c.fill();
      } else {
        const sz = (4 + 12 * (1 - q)) * (0.5 + hash(i * 23));
        c.save(); c.translate(x, y); c.rotate(a + dt * 4); c.fillRect(-sz / 2, -sz / 2, sz, sz * 0.6); c.restore();
      }
    }
    c.restore();
  }
};

// ---------- 3D 场景 ----------
type ThreeKit = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  hero: THREE.Group;
  reject: THREE.Mesh;
  rejectMat: THREE.MeshBasicMaterial;
  rejectEdgeMat: THREE.LineBasicMaterial;
  bursts: {geo: THREE.BufferGeometry; mat: THREE.PointsMaterial; def: Burst3D; vel: Float32Array}[];
};

const buildKit = (cv: HTMLCanvasElement): ThreeKit => {
  const renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true});
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 1, 5000);
  camera.position.set(0, 0, 900);

  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-420, 640, 720);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9fb4ff, 0.55);
  fill.position.set(520, -160, 460);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffb400, 1.1);
  rim.position.set(0, 260, -640);
  scene.add(rim);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const heroMat = new THREE.MeshStandardMaterial({
    color: DOWN3D, emissive: DOWN3D, emissiveIntensity: 0.38, roughness: 0.34, metalness: 0.18,
  });
  const hero = new THREE.Group();
  const bt = hy(bodyTop(SHOOTING_STAR));
  const bb = hy(bodyBottom(SHOOTING_STAR));
  const hiY = hy(SHOOTING_STAR.h);
  const loY = hy(SHOOTING_STAR.l);

  const body = new THREE.Mesh(box, heroMat);
  body.scale.set(90, Math.abs(bt - bb), 72);
  body.position.set(0, (bt + bb) / 2, 0);
  const upWick = new THREE.Mesh(box, heroMat);
  upWick.scale.set(10, hiY - bt, 10);
  upWick.position.set(0, (hiY + bt) / 2, 0);
  const loWick = new THREE.Mesh(box, heroMat);
  loWick.scale.set(8, bb - loY, 8);
  loWick.position.set(0, (bb + loY) / 2, 0);
  hero.add(body, upWick, loWick);

  // 拒绝区发光盒（B10）：上影段，随 hero 缩放
  const rejectMat = new THREE.MeshBasicMaterial({
    color: AMBER, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const reject = new THREE.Mesh(box, rejectMat);
  const rejectEdgeMat = new THREE.LineBasicMaterial({color: AMBER, transparent: true, opacity: 0});
  reject.add(new THREE.LineSegments(new THREE.EdgesGeometry(box), rejectEdgeMat));
  reject.visible = false;
  hero.add(reject);

  hero.visible = false;
  scene.add(hero);

  const bursts = BURSTS3D.map((def) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(def.n * 3);
    const vel = new Float32Array(def.n * 3);
    for (let i = 0; i < def.n; i++) {
      const a = hash(i * 3.1 + def.seed * 17) * Math.PI * 2;
      const el = (hash(i * 5.7 + def.seed * 31) - 0.5) * Math.PI;
      const sp = def.speed * (0.35 + 0.85 * hash(i * 7.3 + def.seed * 53));
      vel[i * 3] = Math.cos(a) * Math.cos(el) * sp;
      vel[i * 3 + 1] = Math.sin(el) * sp + 60 - (def.down ?? 0);
      vel[i * 3 + 2] = Math.sin(a) * Math.cos(el) * sp * 0.65;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: def.color, size: 12, transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(geo, mat));
    return {geo, mat, def, vel};
  });

  return {renderer, scene, camera, hero, reject, rejectMat, rejectEdgeMat, bursts};
};

const PROJ = {
  top: [540, 700] as [number, number],
  bodyTop: [540, 800] as [number, number],
  bodyBot: [540, 900] as [number, number],
  low: [540, 1000] as [number, number],
};

const draw3D = (kit: ThreeKit, t: number, frame: number) => {
  if (frame < 700 || frame >= 1000) {
    kit.renderer.clear();
    return;
  }
  const pull = outExpo(clamp01((frame - 700) / 28));
  const grow = outCubic(clamp01((frame - 700) / 32));
  const depth = outExpo(clamp01((frame - 700) / 26));
  const hs = lerp(HERO_SCALE_SLOT, 1, grow);
  const hpx = lerp(SLOT_WORLD.x, 0, pull);
  const hpy = lerp(SLOT_WORLD.y, 0, pull);

  kit.hero.visible = hs > 0.002;
  kit.hero.position.set(hpx, hpy, 0);
  kit.hero.scale.set(hs, hs, hs * (0.06 + 0.94 * depth));
  kit.hero.rotation.y = kf(frame, [[712, 0], [795, 0.5], [900, 0.2], [1000, -0.35]]);

  // B10 拒绝区发光
  const rej = outCubic(clamp01((frame - 900) / 24));
  kit.reject.visible = frame >= 900 && rej > 0.01;
  if (kit.reject.visible) {
    const yTop = hy(SHOOTING_STAR.h);
    const yBot = hy(bodyTop(SHOOTING_STAR));
    const hh = Math.max(1, (yTop - yBot) * rej);
    kit.reject.scale.set(58, hh, 58);
    kit.reject.position.set(0, yBot + hh / 2, 0);
    const pulseK = frame >= 978 ? Math.exp(-(frame - 978) / 5) : 0;
    kit.rejectMat.opacity = 0.34 + 0.12 * Math.sin((frame - 900) * 0.35) + 0.3 * pulseK;
    kit.rejectEdgeMat.opacity = 0.55 + 0.35 * pulseK;
  }

  // 相机：抽出 → orbit → 仰拍上影顶 → 甩镜 → 侧扫拒绝区
  const rad = kf(frame, [[700, 900], [760, 1320], [800, 1320], [825, 1060], [872, 1420], [900, 1420], [956, 1270], [1000, 1430]]);
  const az = kf(frame, [[700, 0], [790, 0.55], [800, 0.55], [825, 0.18], [872, -0.12], [900, -0.12], [1000, -0.62]]);
  const camY = kf(frame, [[700, 0], [800, 0], [825, -235], [872, 46], [900, 46], [1000, 92]]);
  const lookY = kf(frame, [[700, 0], [800, 0], [825, 150], [872, -12], [900, -12], [1000, 26]]);
  const sw = frame >= 825 ? Math.exp(-(frame - 825) / 9) : 0;
  const radS = rad + 240 * sw;
  const azS = az + 0.22 * sw;
  kit.camera.position.set(Math.sin(azS) * radS + shake(t) * 22, camY + shake(t) * 14, Math.cos(azS) * radS);
  kit.camera.lookAt(0, lookY, 0);
  kit.camera.rotation.z += shake(t) * 0.014;

  // 投影关键点给 UI
  kit.hero.updateMatrixWorld(true);
  kit.camera.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const pr = (lx: number, ly: number): [number, number] => {
    v.set(lx, ly, 0).applyMatrix4(kit.hero.matrixWorld).project(kit.camera);
    return [((v.x + 1) / 2) * W, (1 - (v.y + 1) / 2) * H];
  };
  if (hs > 0.05) {
    PROJ.top = pr(0, hy(SHOOTING_STAR.h));
    PROJ.bodyTop = pr(0, hy(bodyTop(SHOOTING_STAR)));
    PROJ.bodyBot = pr(0, hy(bodyBottom(SHOOTING_STAR)));
    PROJ.low = pr(0, hy(SHOOTING_STAR.l));
  }

  // 爆炸粒子：闭式解，锁 onset，原点跟 hero
  kit.bursts.forEach((b) => {
    const dt = t - T(b.def.f);
    if (dt < 0 || dt > b.def.life) { b.mat.opacity = 0; return; }
    const q = dt / b.def.life;
    const ox = hpx + b.def.ax * hs;
    const oy = hpy + b.def.ay * hs;
    const pos = b.geo.attributes.position.array as Float32Array;
    const drag = 1 - 0.42 * q;
    for (let i = 0; i < b.def.n; i++) {
      pos[i * 3] = ox + b.vel[i * 3] * dt * drag;
      pos[i * 3 + 1] = oy + b.vel[i * 3 + 1] * dt * drag - 240 * dt * dt;
      pos[i * 3 + 2] = b.vel[i * 3 + 2] * dt * drag;
    }
    b.geo.attributes.position.needsUpdate = true;
    b.mat.opacity = (1 - outCubic(q)) * 0.95;
    b.mat.size = 12 + 10 * (1 - q);
  });

  kit.renderer.render(kit.scene, kit.camera);
};

// ---------- 原日K A/B 对照（B17–B18） ----------
const CMP_CARD = {x: 56, y: 500, w: 968, h: 950};

const drawCompare = (c: CanvasRenderingContext2D, frame: number) => {
  if (frame < 1600) return;
  const enter = clamp01((frame - 1600) / 6);
  const dim = 1 - 0.88 * clamp01((frame - 1700) / 14);
  const slide = 44 * (1 - outCubic(clamp01((frame - 1600) / 10)));
  c.save();
  c.globalAlpha = enter * dim;
  c.translate(0, slide);

  c.fillStyle = 'rgba(20,22,26,0.95)';
  c.fillRect(CMP_CARD.x, CMP_CARD.y, CMP_CARD.w, CMP_CARD.h);
  c.strokeStyle = '#3A3F47'; c.lineWidth = 2;
  c.strokeRect(CMP_CARD.x, CMP_CARD.y, CMP_CARD.w, CMP_CARD.h);

  const panel = (bars: Bar[], base: number, headY: number, bottom: number, title: string, pct: number, numF: number, col: string, closeTxt: string) => {
    txt(c, title, 104, headY, 40, col, 'left', 700);
    txt(c, closeTxt, 104, headY + 40, 24, MUTED, 'left', 500);
    const v = rollNum(pct, numF, 0.34, 1, frame);
    if (v !== null) txt(c, (pct >= 0 ? '+' : '') + v + '%', 984, headY - 2, 64, col, 'right', 900, 1, true);
    line(c, 104, headY + 54, 984, headY + 54, '#3A3F47', 1.5);
    bars.forEach((b, i) => {
      const q = outCubic(clamp01((frame - (1603 + i * 2)) / 6));
      if (q <= 0) return;
      drawBar(c, b, cbx(i), (p) => cmpY(p, base), 34, q);
    });
    const hq = clamp01((frame - 1620) / 8);
    if (hq > 0) {
      const x = cbx(PATTERN_INDEX);
      c.save(); c.globalAlpha = c.globalAlpha * hq; c.strokeStyle = ACCENT; c.lineWidth = 2.5; c.setLineDash([7, 6]);
      c.strokeRect(x - 26, cmpY(SHOOTING_STAR.h, base) - 8, 52, (SHOOTING_STAR.h - SHOOTING_STAR.l) * CMP_S + 16);
      c.restore();
      txt(c, '形态', x, bottom - 6, 22, ACCENT, 'center', 600, hq);
      txt(c, '次日', cbx(PATTERN_INDEX + 1), bottom - 6, 22, MUTED, 'center', 600, hq);
    }
  };

  panel(SEGMENT_A, 930, 590, 956, '① 次日收复上影 → 换手', A_PCT, 1604, UP_HEX, `次日收盘 ${A_NEXT.c}`);
  panel(SEGMENT_B, 1386, 1044, 1428, '② 次日跌破实体 → 兑现', B_PCT, 1618, DOWN_HEX, `次日收盘 ${B_NEXT.c}`);
  c.restore();

  const fq = clamp01((frame - 1608) / 8) * dim;
  if (fq > 0) txt(c, 'OHLC 为构造示意 · 非统计口径 · 不构成买卖依据', 540, 1494, 24, MUTED, 'center', 500, fq);
};

// ---------- 硬切速度线 ----------
const speedLines = (c: CanvasRenderingContext2D, age: number, col: string) => {
  if (age < 0 || age >= 12) return;
  const q = clamp01(age / 12);
  const fade = 1 - outCubic(q);
  c.save(); c.globalAlpha = 0.55 * fade; c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const a = hash(i * 3.7 + 1.3) * Math.PI * 2;
    const r0 = 320 + 520 * outExpo(q) + 80 * hash(i * 7.1);
    const len = 60 + 220 * hash(i * 5.3);
    c.lineWidth = 2 + 4 * hash(i * 2.9);
    c.beginPath();
    c.moveTo(W / 2 + Math.cos(a) * r0, 960 + Math.sin(a) * r0);
    c.lineTo(W / 2 + Math.cos(a) * (r0 + len), 960 + Math.sin(a) * (r0 + len));
    c.stroke();
  }
  c.restore();
};

// ---------- big number ----------
const BIGS: {f0: number; f1: number; v: number; d: number; suf: string; sign: boolean; lab: string; col: string}[] = [
  {f0: 421, f1: 500, v: SS_RATIO, d: 1, suf: '×', sign: false, lab: '上影 / 实体', col: ACCENT},
  {f0: 928, f1: 1000, v: SS_UP, d: 1, suf: '', sign: false, lab: '上影长度 · 被拒绝的价格区间', col: ACCENT},
  {f0: 1256, f1: 1300, v: A_PCT, d: 1, suf: '%', sign: true, lab: '次日收盘 vs 形态收盘', col: UP_HEX},
  {f0: 1418, f1: 1500, v: B_PCT, d: 1, suf: '%', sign: true, lab: '次日收盘 vs 形态收盘', col: DOWN_HEX},
];

const drawBigNums = (c: CanvasRenderingContext2D, frame: number) => {
  for (const o of BIGS) {
    if (frame < o.f0 || frame >= o.f1) continue;
    const alpha = clamp01((frame - o.f0) / 6) * clamp01((o.f1 - frame) / 8);
    const dt = (frame - o.f0) / FPS;
    const settle = clamp01(dt / 0.16);
    const jitter = settle < 1 ? (hash(frame * 13.7 + o.f0) - 0.5) * Math.abs(o.v) * 0.5 * (1 - settle) : 0;
    const raw = o.v * outExpo((dt - 0.02) / 0.34) + jitter;
    const s = (o.sign && raw >= 0 ? '+' : '') + raw.toFixed(o.d) + o.suf;
    const rg = c.createRadialGradient(540, 310, 60, 540, 310, 360);
    rg.addColorStop(0, 'rgba(20,22,26,0.86)');
    rg.addColorStop(0.62, 'rgba(20,22,26,0.6)');
    rg.addColorStop(1, 'rgba(20,22,26,0)');
    c.save(); c.globalAlpha = alpha; c.fillStyle = rg; c.fillRect(140, -80, 800, 800); c.restore();
    txt(c, s, 540, 326, 176, o.col, 'center', 900, alpha, true, 34);
    txt(c, o.lab, 540, 382, 30, MUTED, 'center', 600, alpha);
  }
};

// ---------- 三开关（B16） ----------
const SWITCHES = [
  {n: '01', w: '位置', d: '先看在哪：上涨末端 / 前高阻力', f: 1507},
  {n: '02', w: '次日', d: '再看承接：收盘有没有跌破实体', f: 1528},
  {n: '03', w: '量能', d: '冲高放量，回落也放量', f: 1564},
];

// ---------- 主 UI 层 ----------
const drawUI = (c: CanvasRenderingContext2D, t: number, frame: number) => {
  c.clearRect(0, 0, W, H);

  // 背景网格 + 扫描线
  c.save(); c.globalAlpha = 0.045; c.strokeStyle = '#8A8F98'; c.lineWidth = 1;
  for (let x = 60; x < W; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 60; y < H; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.restore();
  c.save(); c.globalAlpha = 0.035; c.fillStyle = '#000';
  for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
  c.restore();

  // onset 冲击环
  const p = pulse(t);
  if (p > 0.01 && frame < 1500) {
    c.save(); c.globalAlpha = 0.4 * p; c.strokeStyle = ACCENT; c.lineWidth = 5;
    c.beginPath(); c.arc(W / 2, 950, 110 + 560 * (1 - p), 0, Math.PI * 2); c.stroke(); c.restore();
  }

  const cam = camAt(frame);

  // ① 2D 世界层
  if (frame < 700) {
    const a = frame >= 688 ? 1 - clamp01((frame - 688) / 14) : 1;
    if (a > 0.01) {
      withCam(c, cam, () => {
        c.save(); c.globalAlpha = a; drawSeq(c, frame); c.restore();
        c.save(); c.globalAlpha = a; drawBurstsW(c, t, frame); c.restore();
      });
    }
  } else if (frame >= 1000 && frame < 1520) {
    withCam(c, cam, () => {
      drawDual(c, frame);
      drawBurstsW(c, t, frame);
    });
  }

  // 硬切闪白（B11）+ 硬切速度线（B8 / B11 / B14 / B17）
  if (frame >= 1000 && frame < 1008) {
    c.save(); c.globalAlpha = Math.exp(-(frame - 1000) / 2.0) * 0.85; c.fillStyle = '#FFF2D8'; c.fillRect(0, 0, W, H); c.restore();
  }
  speedLines(c, frame - 700, '#FFE9C0');
  speedLines(c, frame - 1000, '#FFE9C0');
  speedLines(c, frame - 1303, '#C6FFE2');
  speedLines(c, frame - 1600, '#FFE9C0');

  // 开场标题
  if (frame < 46) {
    const q = outBack(clamp01(frame / 12));
    const out = 1 - clamp01((frame - 34) / 10);
    c.save(); c.globalAlpha = out; c.translate(540, 300); c.scale(q, q);
    txt(c, '射击之星', 0, 0, 116, INK, 'center', 900, 1, false, 24);
    txt(c, 'SHOOTING STAR', 0, 62, 32, ACCENT, 'center', 700, 0.9, true, 10);
    c.restore();
  }

  // B5 标尺（屏幕坐标，跟随 2D 相机）
  if (frame >= 400 && frame < 500) {
    const xr = SLOT_X + 46;
    const seg = (pA: number, pB: number, f0: number, val: string, name: string, col: string, dy = 0) => {
      const q = outCubic(clamp01((frame - f0) / 7));
      if (q <= 0) return;
      const [sx, syA] = toS(cam, xr, yOf(pA));
      const [, syBFull] = toS(cam, xr, yOf(pB));
      const syB = lerp(syA, syBFull, q);
      c.save(); c.strokeStyle = col; c.lineWidth = 3;
      c.beginPath();
      c.moveTo(sx, syA); c.lineTo(sx + 26, syA);
      c.moveTo(sx, syBFull); c.lineTo(sx + 26, syBFull);
      c.moveTo(sx + 22, syA); c.lineTo(sx + 22, syB);
      c.stroke(); c.restore();
      const my = (syA + syBFull) / 2 + dy;
      txt(c, val, sx + 34, my + 2, 44, col, 'left', 800, 1, true);
      txt(c, name, sx + 34, my + 32, 24, MUTED, 'left', 500);
    };
    seg(108, 101, 407, SS_UP.toFixed(1), '上影', ACCENT);
    seg(101, 99.5, 421, SS_BODY.toFixed(1), '实体', INK);
    seg(99.5, 99, 482, SS_LO.toFixed(1), '下影', MUTED, 30);
  }

  // B8 四价标签（3D 投影跟随）
  if (frame >= 730 && frame < 862) {
    const tag = (pt: [number, number], label: string, val: string, col: string, f0: number) => {
      const q = outCubic(clamp01((frame - f0) / 8));
      if (q <= 0) return;
      const [x, y] = pt;
      c.save(); c.globalAlpha = q; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([6, 6]);
      c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - 140, y); c.stroke(); c.restore();
      txt(c, label, x - 150, y - 4, 22, MUTED, 'right', 500, q);
      txt(c, val, x - 150, y + 30, 36, col, 'right', 800, q, true);
    };
    tag(PROJ.top, '高 H', '108.0', ACCENT, 730);
    tag(PROJ.bodyTop, '开 O', '101.0', INK, 738);
    tag(PROJ.bodyBot, '收 C', '99.5', DOWN_HEX, 746);
    tag(PROJ.low, '低 L', '99.0', MUTED, 754);
  }

  // big numbers
  drawBigNums(c, frame);

  // B16 三开关
  if (frame >= 1500 && frame < 1600) {
    const outA = frame >= 1592 ? 1 - clamp01((frame - 1592) / 8) : 1;
    SWITCHES.forEach((sw, i) => {
      if (frame < sw.f) return;
      const q = clamp01((frame - sw.f) / 8);
      const slide = (1 - outExpo(clamp01((frame - sw.f) / 10))) * -90;
      const y = 640 + i * 170;
      c.save(); c.globalAlpha = q * outA; c.translate(slide, 0);
      c.fillStyle = 'rgba(20,22,26,0.94)'; c.fillRect(110, y, 860, 132);
      c.strokeStyle = '#3A3F47'; c.lineWidth = 2; c.strokeRect(110, y, 860, 132);
      c.fillStyle = ACCENT; c.fillRect(110, y, 8, 132);
      txt(c, sw.n, 150, y + 88, 64, ACCENT, 'left', 900, 1, true);
      txt(c, sw.w, 290, y + 84, 56, INK, 'left', 800);
      txt(c, sw.d, 440, y + 78, 26, MUTED, 'left', 500);
      c.restore();
    });
  }

  // B17 原日K对照
  drawCompare(c, frame);

  // B18 片尾钩子
  if (frame >= 1700) {
    const q = outBack(clamp01((frame - 1700) / 12));
    const rg = c.createRadialGradient(540, 920, 80, 540, 920, 520);
    rg.addColorStop(0, 'rgba(20,22,26,0.94)'); rg.addColorStop(1, 'rgba(20,22,26,0)');
    c.save(); c.globalAlpha = clamp01((frame - 1700) / 8); c.fillStyle = rg; c.fillRect(0, 420, W, 1000); c.restore();
    c.save(); c.translate(540, 880); c.scale(q, q);
    txt(c, '下期 · 锤子线', 0, 0, 92, ACCENT, 'center', 900, 1, false, 26);
    c.restore();
    const q2 = outCubic(clamp01((frame - 1706) / 10));
    txt(c, '反转，还是接飞刀？', 540, 1002, 52, INK, 'center', 700, q2);
    txt(c, '同形，不同命', 540, 1086, 30, MUTED, 'center', 500, q2);
  }

  // 字幕（18 块）
  const block = Math.floor(frame / 100) + 1;
  const cue = CUES[block - 1];
  if (cue && cue.s) {
    const f0 = (block - 1) * 100;
    const f1 = f0 + 100;
    const alphaIn = clamp01((frame - f0) / 5);
    if (block !== 17 && frame >= f1 - 12) {
      shatterText(c, cue.s, W / 2, 1780, 56, cue.c, clamp01((frame - (f1 - 12)) / 12), block + 3);
    } else {
      line(c, 96, 1710, 96, 1805, cue.c, 6, alphaIn);
      txt(c, cue.s, W / 2, 1780, 56, cue.c, 'center', 700, alphaIn, false, 12);
    }
  }

  // 角标
  txt(c, 'K线形态 · 03 / 射击之星', 80, 120, 34, INK, 'left', 700);
  line(c, 80, 148, 330, 148, ACCENT, 6);
  txt(c, '仅描述理论常见看法 · 不含操作依据', 1000, 120, 22, MUTED, 'right', 400);
};

export const ShootingStarMG60s: React.FC = () => {
  const frame = useCurrentFrame();
  const glRef = useRef<HTMLCanvasElement>(null);
  const uiRef = useRef<HTMLCanvasElement>(null);
  const kitRef = useRef<ThreeKit | null>(null);
  const theme = getTheme('amber');
  const t = frame / FPS;

  useLayoutEffect(() => {
    if (!glRef.current) return;
    const kit = buildKit(glRef.current);
    kitRef.current = kit;
    return () => {
      kit.renderer.dispose();
      kitRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (kitRef.current) draw3D(kitRef.current, t, frame);
    if (uiRef.current) {
      const ctx = uiRef.current.getContext('2d');
      if (ctx) drawUI(ctx, t, frame);
    }
  }, [frame, t]);

  return (
    <AbsoluteFill style={{backgroundColor: theme.colors.ground, overflow: 'hidden'}}>
      <canvas ref={glRef} width={W} height={H} style={{position: 'absolute', inset: 0, width: W, height: H}} />
      <canvas ref={uiRef} width={W} height={H} style={{position: 'absolute', inset: 0, width: W, height: H}} />
    </AbsoluteFill>
  );
};
