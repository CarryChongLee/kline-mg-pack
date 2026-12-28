#!/usr/bin/env python3
"""BGM -> onset 表 -> HITS TS 片段。

用法:
    python scripts/detect_onsets.py assets/bgm.mp3
    python scripts/detect_onsets.py assets/bgm.mp3 --seconds 60 --blocks 18 --block-frames 100 --top 4 --percentile 88

原理（与原片同一套）：ffmpeg 解成 22.05kHz 单声道 f32le，512 窗 / 256 hop 算能量包络，
正向差分求 flux，取第 percentile 百分位以上、且高于左右邻帧的局部峰，0.10s 内合并取强，
按块取最强 top 个，强度除以全局最大归一化。输出可直接贴进 ShootingStarMG60s.tsx 的 HITS。
依赖: ffmpeg 在 PATH；pip install numpy
"""
import argparse
import subprocess
import sys

import numpy as np


def detect(src: str, seconds: float, percentile: float, merge: float, min_t: float):
    raw = subprocess.check_output(
        ['ffmpeg', '-v', 'error', '-i', src, '-t', str(seconds),
         '-ac', '1', '-ar', '22050', '-f', 'f32le', '-']
    )
    x = np.frombuffer(raw, dtype=np.float32)
    sr, n, hop = 22050, 512, 256
    frames = np.lib.stride_tricks.sliding_window_view(x, n)[::hop]
    env = np.sqrt((frames ** 2).mean(axis=1) + 1e-12)
    flux = np.maximum(0, np.diff(env, prepend=env[0]))
    thr = np.percentile(flux, percentile)
    peaks = []
    for i in range(1, len(flux) - 1):
        if flux[i] > thr and flux[i] >= flux[i - 1] and flux[i] > flux[i + 1]:
            t = i * hop / sr
            if t >= min_t:
                peaks.append((t, float(flux[i])))
    out = []
    for t, v in peaks:
        if out and t - out[-1][0] < merge:
            if v > out[-1][1]:
                out[-1] = (t, v)
        else:
            out.append((t, v))
    mx = max(v for _, v in out)
    return [(t, v / mx) for t, v in out]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('bgm')
    ap.add_argument('--seconds', type=float, default=60.0)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--blocks', type=int, default=18)
    ap.add_argument('--block-frames', type=int, default=100)
    ap.add_argument('--top', type=int, default=4)
    ap.add_argument('--percentile', type=float, default=88.0)
    ap.add_argument('--merge', type=float, default=0.10)
    a = ap.parse_args()

    on = detect(a.bgm, a.seconds, a.percentile, a.merge, 0.12)
    print(f'# 检出 onset 总数: {len(on)}', file=sys.stderr)

    hits = []
    for b in range(a.blocks):
        f0 = b * a.block_frames
        f1 = f0 + a.block_frames
        t0, t1 = f0 / a.fps, f1 / a.fps
        seg = [(t, s) for t, s in on if t0 - 0.01 <= t < t1 - 0.01]
        top = sorted(seg, key=lambda p: -p[1])[: a.top]
        for t, s in sorted(top):
            hits.append((round(t * a.fps), s, t))

    print(f'# 每块 top{a.top} 共 {len(hits)} 个点（块 {a.block_frames} 帧 = {a.block_frames / a.fps:.3f}s，'
          f'×{a.blocks} 块 = {a.blocks * a.block_frames / a.fps:.3f}s）')
    for f, s, t in hits:
        print(f'  {{f: {f}, s: {s:.2f}}},   // t={t:.2f}s')
    print()
    print('// 直接替换 ShootingStarMG60s.tsx 里的 HITS 数组：')
    print('const HITS: {f: number; s: number}[] = [')
    for i in range(0, len(hits), 4):
        chunk = ', '.join(f'{{f: {f}, s: {s:.2f}}}' for f, s, _ in hits[i:i + 4])
        print(f'  {chunk},')
    print('];')


if __name__ == '__main__':
    main()
