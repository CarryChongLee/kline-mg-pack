// 【ShootingStarCover.tsx】EP.03 射击之星 3:4 封面（1080×1440 still）：标题钩子 + 7 根日K序列（形态高亮）+ A/B 结局 + 收尾句。
// 纯静态 SVG，数字全部由 bars.ts 派生；OHLC 为构造示意。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {
  SEGMENT_A, SEGMENT_B, SHOOTING_STAR, PATTERN_INDEX,
  bodyTop, bodyBottom, isUp, type Bar,
} from './data/bars';

const W = 1080;
const H = 1440;
const BG = '#0E1013';
const INK = '#F4F1EA';
const ACCENT = '#FFB400';
const MUTED = '#8A8F98';
const UP = '#E5534B';
const DOWN = '#3FB984';
const FONT = '"Microsoft YaHei","Source Han Sans SC","Noto Sans SC",sans-serif';
const MONO = '"Consolas","JetBrains Mono",monospace';

// ---------- 数据派生 ----------
const SEQ = SEGMENT_A.slice(0, PATTERN_INDEX + 1);
const N_A = SEGMENT_A[PATTERN_INDEX + 1];
const N_B = SEGMENT_B[PATTERN_INDEX + 1];
const SS_UP = SHOOTING_STAR.h - bodyTop(SHOOTING_STAR);
const SS_BODY = bodyTop(SHOOTING_STAR) - bodyBottom(SHOOTING_STAR);
const SS_RATIO = SS_UP / SS_BODY;
const A_PCT = ((N_A.c - SHOOTING_STAR.c) / SHOOTING_STAR.c) * 100;
const B_PCT = ((N_B.c - SHOOTING_STAR.c) / SHOOTING_STAR.c) * 100;
const pctText = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}%`;

// ---------- 序列几何 ----------
const CH = {left: 96, right: 984, top: 470, bottom: 1004};
const P_LO = 90.6;
const P_HI = 109.2;
const yOf = (p: number) => CH.bottom - ((p - P_LO) / (P_HI - P_LO)) * (CH.bottom - CH.top);
const cx = (i: number) => 150 + i * 122;
const BODY_W = 58;
const PAT_X = cx(PATTERN_INDEX);
const BOX = {x0: PAT_X - 54, x1: PAT_X + 54, y0: yOf(SHOOTING_STAR.h) - 16, y1: yOf(SHOOTING_STAR.l) + 16};

const Candle: React.FC<{x: number; b: Bar; w?: number}> = ({x, b, w = BODY_W}) => {
  const col = isUp(b) ? UP : DOWN;
  const top = yOf(bodyTop(b));
  const bot = yOf(bodyBottom(b));
  return (
    <g>
      <line x1={x} y1={yOf(b.h)} x2={x} y2={yOf(b.l)} stroke={col} strokeWidth={6} strokeLinecap="round" />
      <rect x={x - w / 2} y={top} width={w} height={Math.max(4, bot - top)} rx={2} fill={col} />
    </g>
  );
};

// 卡片内迷你次日 K（独立比例，不参与主图坐标）
const MiniNext: React.FC<{x: number; b: Bar; base: number; scale: number}> = ({x, b, base, scale}) => {
  const col = isUp(b) ? UP : DOWN;
  const yy = (p: number) => base - (p - b.l) * scale;
  const top = yy(bodyTop(b));
  const bot = yy(bodyBottom(b));
  return (
    <g>
      <line x1={x} y1={yy(b.h)} x2={x} y2={yy(b.l)} stroke={col} strokeWidth={5} strokeLinecap="round" />
      <rect x={x - 13} y={top} width={26} height={Math.max(4, bot - top)} rx={2} fill={col} />
    </g>
  );
};

export const ShootingStarCover: React.FC = () => {
  const upShadowMid = (yOf(SHOOTING_STAR.h) + yOf(bodyTop(SHOOTING_STAR))) / 2;
  return (
    <AbsoluteFill style={{backgroundColor: BG}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{display: 'block'}}>
        <defs>
          <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={ACCENT} stopOpacity={0.14} />
            <stop offset="1" stopColor={ACCENT} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="vig" cx="0.5" cy="0.45" r="0.78">
            <stop offset="0.55" stopColor="#000" stopOpacity={0} />
            <stop offset="1" stopColor="#000" stopOpacity={0.5} />
          </radialGradient>
        </defs>

        {/* 底纹网格 + 暗角 */}
        <g stroke="rgba(255,255,255,0.03)" strokeWidth={1}>
          {Array.from({length: 11}).map((_, i) => (
            <line key={`gv${i}`} x1={i * 108} y1={0} x2={i * 108} y2={H} />
          ))}
        </g>
        <rect x={0} y={0} width={W} height={H} fill="url(#vig)" />

        {/* 顶部信息条 */}
        <rect x={66} y={50} width={8} height={34} fill={ACCENT} />
        <text x={88} y={80} fontFamily={FONT} fontSize={30} fontWeight={800} fill={ACCENT} letterSpacing={1}>
          K线形态<tspan fill={MUTED} fontWeight={600}> · EP.03</tspan>
        </text>
        <text x={1014} y={78} fontFamily={MONO} fontSize={28} fontWeight={700} fill={MUTED} textAnchor="end">
          上影 / 实体 = <tspan fill={ACCENT}>{SS_RATIO.toFixed(1)}×</tspan>
        </text>

        {/* 主标题 + 钩子 */}
        <text x={66} y={270} fontFamily={FONT} fontSize={184} fontWeight={900} fill={INK} letterSpacing={6}>
          射击之星
        </text>
        <text
          x={66}
          y={414}
          fontFamily={FONT}
          fontSize={132}
          fontWeight={900}
          fill={ACCENT}
          letterSpacing={2}
          style={{filter: 'drop-shadow(0 0 26px rgba(255,180,0,0.35))'}}
        >
          见顶？
        </text>
        <text x={470} y={410} fontFamily={FONT} fontSize={76} fontWeight={700} fill={MUTED} letterSpacing={2}>
          还是洗盘？
        </text>

        {/* 形态聚光 */}
        <circle cx={PAT_X} cy={620} r={430} fill="url(#glow)" />

        {/* 图表角标 */}
        {[
          [CH.left, CH.top, 1, 1],
          [CH.right, CH.top, -1, 1],
          [CH.left, CH.bottom, 1, -1],
          [CH.right, CH.bottom, -1, -1],
        ].map(([x, y, dx, dy], i) => (
          <path
            key={`br${i}`}
            d={`M ${x + 30 * dx} ${y} L ${x} ${y} L ${x} ${y + 30 * dy}`}
            fill="none"
            stroke={ACCENT}
            strokeOpacity={0.45}
            strokeWidth={3}
          />
        ))}

        {/* 淡参考线 */}
        {[95, 100, 105].map((p) => (
          <line key={`ref${p}`} x1={CH.left} y1={yOf(p)} x2={CH.right} y2={yOf(p)} stroke="rgba(255,255,255,0.07)" strokeWidth={1.5} strokeDasharray="4 10" />
        ))}

        {/* 7 根日K序列：红涨绿跌本色 */}
        {SEQ.map((b, i) => (
          <Candle key={`k${i}`} x={cx(i)} b={b} />
        ))}

        {/* 形态高亮框 + 标注 */}
        <rect x={BOX.x0} y={BOX.y0} width={BOX.x1 - BOX.x0} height={BOX.y1 - BOX.y0} rx={10} fill="none" stroke={ACCENT} strokeWidth={3} strokeDasharray="12 9" />
        <text x={PAT_X} y={BOX.y1 + 50} fontFamily={FONT} fontSize={40} fontWeight={800} fill={ACCENT} textAnchor="middle" letterSpacing={2}>
          射击之星
        </text>

        {/* 上影量尺 */}
        <g stroke={ACCENT} strokeWidth={3.5} strokeLinecap="round">
          <line x1={812} y1={yOf(SHOOTING_STAR.h)} x2={812} y2={yOf(bodyTop(SHOOTING_STAR))} />
          <line x1={812} y1={yOf(SHOOTING_STAR.h)} x2={824} y2={yOf(SHOOTING_STAR.h)} />
          <line x1={812} y1={yOf(bodyTop(SHOOTING_STAR))} x2={824} y2={yOf(bodyTop(SHOOTING_STAR))} />
        </g>
        <text x={796} y={upShadowMid - 8} fontFamily={FONT} fontSize={30} fontWeight={700} fill={INK} textAnchor="end">
          上影 <tspan fontFamily={MONO} fontSize={36} fontWeight={900} fill={ACCENT}>{SS_UP.toFixed(1)}</tspan>
        </text>
        <text x={796} y={upShadowMid + 26} fontFamily={FONT} fontSize={24} fontWeight={600} fill={MUTED} textAnchor="end">
          实体 {SS_BODY.toFixed(1)}
        </text>

        {/* A 结局：次日收复上影 */}
        <g>
          <rect x={66} y={1050} width={462} height={196} rx={16} fill="rgba(229,83,75,0.10)" stroke="rgba(229,83,75,0.5)" strokeWidth={2} />
          <rect x={66} y={1050} width={8} height={196} rx={4} fill={UP} />
          <text x={102} y={1106} fontFamily={FONT} fontSize={40} fontWeight={800} fill={INK} letterSpacing={1}>
            次日收复上影
          </text>
          <text x={102} y={1206} fontFamily={MONO} fontSize={84} fontWeight={900} fill={UP}>
            {pctText(A_PCT)}
          </text>
          <MiniNext x={478} b={N_A} base={1196} scale={14} />
        </g>

        {/* B 结局：次日跌破实体 */}
        <g>
          <rect x={552} y={1050} width={462} height={196} rx={16} fill="rgba(63,185,132,0.10)" stroke="rgba(63,185,132,0.5)" strokeWidth={2} />
          <rect x={552} y={1050} width={8} height={196} rx={4} fill={DOWN} />
          <text x={588} y={1106} fontFamily={FONT} fontSize={40} fontWeight={800} fill={INK} letterSpacing={1}>
            次日跌破实体
          </text>
          <text x={588} y={1206} fontFamily={MONO} fontSize={84} fontWeight={900} fill={DOWN}>
            {pctText(B_PCT)}
          </text>
          <MiniNext x={964} b={N_B} base={1190} scale={14} />
        </g>

        {/* 收尾句 */}
        <g stroke={ACCENT} strokeOpacity={0.5} strokeWidth={3}>
          <line x1={96} y1={1312} x2={214} y2={1312} />
          <line x1={866} y1={1312} x2={984} y2={1312} />
        </g>
        <text x={540} y={1334} fontFamily={FONT} fontSize={66} fontWeight={900} fill={ACCENT} textAnchor="middle" letterSpacing={4}>
          方向，藏在次日
        </text>

        {/* 口径注记 */}
        <text x={540} y={1410} fontFamily={FONT} fontSize={22} fontWeight={500} fill={MUTED} textAnchor="middle" opacity={0.85}>
          OHLC 为构造示意 · 非统计口径
        </text>
      </svg>
    </AbsoluteFill>
  );
};
