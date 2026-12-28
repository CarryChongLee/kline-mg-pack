# kline-mg-pack · EP.03 射击之星 60s MG 正片（自包含交接包）

给外部 AI（元宝 / 其他代码助手 / 人）复刻「射击之星 60s MG 片」用。解压后 `npm i` 即可跑，不依赖原 monorepo 的任何目录。

- 仓库（public，只读免凭据）：<https://github.com/CarryChongLee/kline-mg-pack>
- 克隆：`git clone https://github.com/CarryChongLee/kline-mg-pack.git`
- 或下载 zip：<https://github.com/CarryChongLee/kline-mg-pack/archive/refs/heads/main.zip>

## 目录

```
kline-mg-pack/
├─ package.json                 Remotion 4.0.550 + React 19 + three 0.180，scripts 已写好
├─ tsconfig.json
├─ src/
│  ├─ index.ts                  registerRoot
│  ├─ Root.tsx                  注册 2 个 Composition：ShootingStarMG60s / ShootingStarCover
│  ├─ ShootingStarMG60s.tsx     ★ 驱动本体：977 行，HITS + 块边界 + 2D/3D 绘制全在这
│  ├─ ShootingStarCover.tsx     3:4 封面（1080×1440 still，纯 SVG）
│  ├─ tokens.ts                 VI 令牌（只用 getTheme('amber')，自包含无依赖）
│  └─ data/bars.ts              ★ 唯一 OHLC 数据源（48 行）
├─ assets/bgm.mp3               BGM（60.000s，126 BPM）
├─ scripts/detect_onsets.py     ★ BGM → onset 表 → HITS 代码片段（换曲必跑）
├─ docs/COPY.md                 60s 文案与分块表（18 块）
└─ out/                         成片输出目录（空）
```

## 环境

- Node `^20.19 || ^22.13 || >=24`
- `ffmpeg` / `ffprobe` 在 PATH（混流 BGM、抽帧校验用，**渲染本身不需要**）
- Python 3 + `numpy`（只跑 onset 检测时需要）
- 中文字体：微软雅黑 / 思源黑体 / Noto Sans SC 任其一（Windows 默认有雅黑）

## 跑起来

```bash
npm i
npm run typecheck                 # tsc --noEmit，必须 0 错
npm run render                    # 渲染 1800 帧无声片 → out/silent.mp4
ffmpeg -y -i out/silent.mp4 -i assets/bgm.mp3 -map 0:v:0 -map 1:a:0 -t 60 \
  -af "afade=t=out:st=59.65:d=0.35" -c:v copy -c:a aac -b:a 192k \
  -movflags +faststart out/shooting_star_mg_60s.mp4
npm run cover                     # 可选：3:4 封面 → out/shooting_star_cover.png
```

渲染 1800 帧，3 并发约 1–4 分钟（首次打包慢，之后有缓存约 1 分钟）。

## 驱动模型（改之前必须先懂这个）

三层驱动全靠帧号，没有任何实时/随机/计时器：

1. **帧驱动**：`useCurrentFrame()`（`ShootingStarMG60s.tsx:946`）→ 画面是 `frame` 的纯函数。
   禁 `requestAnimationFrame`、`Date.now()`、`Math.random()`、`setTimeout`。随机必须用文件里的 `hash(n)`。
2. **音乐驱动**：`HITS` 常量（第 29–48 行，57 个 `{f, s}`）＝ 对 BGM 离线测出的 onset 帧号 + 归一化强度。
   `pulse()` 指数衰减 `exp(-7Δt)`、`shake()` 带 `sin(180Δt)` 抖动，叠到粒子、镜头 punch、字幕碎裂、big number。
   **BGM 不参与渲染**，是最后 ffmpeg 混进去的；换曲子必须重测 onset 重写 `HITS`，否则全部错位。
3. **数据驱动**：`src/data/bars.ts` 的 `SHOOTING_STAR / SEGMENT_A / SEGMENT_B / LEAD`，
   几何、上影 7.0、实体 1.5、4.7×、+5.5%、−6.5% 全部派生，代码里不写死数字。

时间轴：18 块 × 100 帧 = 1800 帧（7 拍 @126BPM = 3.333s/块）。块边界是字面量（`frame < 100`、`< 400`、`< 1000`…）。

## 结构（18 块）

| 帧 | 块 | 内容 |
|---|---|---|
| 0–400 | B1–B4 | 日K序列逐根长出（红涨绿跌本色），形态落最强拍 f57；推近/拉回；A 次日阳线、B 破位箭头 |
| 400–700 | B5–B7 | 推近 2D 标尺（7.0/1.5/4.7×）；重播上涨 7 根；跌后倒锤子（同形不同位） |
| 700–1000 | B8–B10 | 抽出 3D 化：四价标签、f825 仰拍上影顶爆粒子、f900 琥珀「拒绝区」发光盒 |
| 1000–1500 | B11–B15 | 硬切闪白 + 速度线 → A/B 双排原日K，105/108/99 参考线，+5.5% / −6.5% big number |
| 1500–1800 | B16–B18 | 三开关卡（位置/次日/量）→ 原日K对照 → 片尾钩子「下期 · 锤子线」 |

## 验收清单

- 1080×1920 / 30fps / 60.000s / h264 + aac(192k) / faststart
- `volumedetect`：mean ≈ −20.7 dB，max ≈ −1.7 dB（无削波）
- 18 块边界无跳帧；动画峰值锁 HITS；字幕句尾碎成粒子（末块不碎）
- 颜色：红涨 `#E5534B`、绿跌 `#3FB984`、琥珀 `#FFB400`、底 `#14161A`；**影线随阴阳本色，不要乱刷色**
- 画面三区不叠：顶部 big number / 中部 3D 或 2D 图表 / 底部字幕
- 奥义：数字必须由 `bars.ts` 派生，不许写死

## 换内容怎么做

- **换形态**：改 `src/data/bars.ts`（48 行，纯 OHLC），改 `ShootingStarMG60s.tsx` 里字幕文字与文字锚点；几何会跟着变。
- **换 BGM**：`python scripts/detect_onsets.py assets/bgm.mp3` → 把输出的 `HITS` 数组整个替换掉；若时长不同，还要改 `Root.tsx` 的 `durationInFrames` 与块边界。
- 想要 10s 版：**这个包里没有**，原工程里是另一个文件 `ShootingStarMG10s.tsx`（300 帧、8 个 onset 驱动）。需要的话另要。

## 已知坑（别人写代码时也容易踩）

1. **alpha 不继承**：canvas 里 `c.globalAlpha = alpha` 会覆盖外层 fade/dim；必须写 `c.globalAlpha = c.globalAlpha * alpha`。原片在钩子压暗、双排淡出处踩过。
2. 2D 与 3D 两套画布叠放，降维段要先隐藏 3D 组再画二维对照，否则残留重叠（原片踩过）。
3. 卡片里迷你 K 线的 `base` 参数是「最低价所在 y」，不是顶；写反 K 线会跑到卡片外面。
4. 硬切点（f1000 / f1303 / f1600）要加闪白 + 速度线，否则块切换会觉得「断」。
5. 字幕别用弹幕/多行滚动；一句一行，句尾可碎，最后一句结论不碎。
6. `tsconfig` 开了 `noUnusedLocals`，删代码时留意未用变量会报错。
7. 文本里的 `−` 用 U+2212 负号，别用连字符。

## 给元宝的一段指令（可直接贴）

> 这是一个 Remotion 工程包（Remotion 4.0.550 + three 0.180）。`src/ShootingStarMG60s.tsx` 是 60s 竖屏 MG 片的驱动本体：画面是 `useCurrentFrame()` 帧号的纯函数，音乐卡点来自 `HITS` 常量表（离线测的 onset），数据来自 `src/data/bars.ts`。请保持这套确定性约束（禁 rAF / Date.now / Math.random / 定时器），改完先跑 `npm run typecheck`，再 `npm run render`，用 ffmpeg 混 `assets/bgm.mp3`（-t 60，尾部 0.35s 淡出，-c:v copy -c:a aac -b:a 192k -movflags +faststart），最后用 ffprobe / volumedetect 验收：1080×1920 / 30fps / 60.000s / h264+aac / max ≤ −1 dB。换 BGM 时必须先跑 `scripts/detect_onsets.py` 重写 `HITS`。
