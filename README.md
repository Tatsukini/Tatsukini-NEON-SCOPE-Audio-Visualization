# NEON//SCOPE `CANARY`

**前沿测试频道 · 功能最先落地 · 不保证稳定**

[![Canary build](https://img.shields.io/badge/canary-V0.1.4__Alpha__Canary__1231__01-e5397f)](https://github.com/Tatsukini/Tatsukini-NEON-SCOPE-Audio-Visualization-Canary/releases/tag/V0.1.4_Alpha_Canary_1231_01)
[![License](https://img.shields.io/badge/license-AGPL--3.0--or--later-1f6feb)](LICENSE)
[![Stable channel](https://img.shields.io/badge/stable-V0.1.4__Stable__1228__01-6e7681)](https://github.com/Tatsukini/Tatsukini-NEON-SCOPE-Audio-Visualization)

> [!WARNING]
> **这是 Canary 测试频道，不是稳定版。**
> 本仓库的每个构建都直接对应一轮开发对话的改动，可能包含未完成的功能、行为变更、UI 重排与键位调整；存档与设置结构也可能随构建变化而不再兼容。跨构建恢复失败属于预期内的测试风险。
> 需要稳定出片，请使用 [稳定版频道](https://github.com/Tatsukini/Tatsukini-NEON-SCOPE-Audio-Visualization/releases)。

Canary 与稳定版共享同一套前端资源与桌面外壳，代码同源；差别只在发布节奏与验收强度。本仓库的 Release 说明均由该轮开发对话的实际改动汇总而成，涉及界面的版本会附上对应的测试截图。

> **功能入口（1229_02 基线）**
> 高级动画工作室 → [`docs/CANARY_1229_02.md`](docs/CANARY_1229_02.md) · 镜像频谱 / 棱镜 / 场景轮播 → [`docs/CANARY_1229.md`](docs/CANARY_1229.md) · 1228_01 的粒子波场 / 视频与摄像头 / MilkDrop / GLSL / 场景 API → [`docs/CANARY_1227.md`](docs/CANARY_1227.md)。插件 API 扩展见 [`docs/PLUGIN_API_EXTENSIONS.md`](docs/PLUGIN_API_EXTENSIONS.md)。

---

## 频道对照

| | **Canary（本仓库）** | **Stable** |
| --- | --- | --- |
| 定位 | 前沿功能试验场，供测试与尝鲜 | 面向日常使用与出片 |
| 更新节奏 | 每轮改动单独构建、单独发版 | 功能沉淀并回归后发布 |
| 稳定性 | 可能引入行为变更、UI 重排、键位调整 | 冻结键位与工作流 |
| 存档兼容 | 每个构建都可能调整存档 / 设置结构 | 尽量保持兼容 |
| 问题反馈 | 本仓库 Issues，请注明构建号 | 稳定版仓库 Issues |
| 许可 | **AGPL-3.0-or-later**（比稳定版 GPL 更严格） | GPL-3.0-or-later |

---

## 界面测试图

以下截图取自历史构建 `V0.1.4_Alpha_Canary_1222_04`，1920×1080，示例工程 `WHEN RAIN`。

| 工作台 · 编辑与吸附 | 专注预览 · 无侧栏 |
| --- | --- |
| ![工作台](docs/screenshots/workspace.png) | ![专注预览](docs/screenshots/stage.png) |

| 设置 · 硬件（FFT 与资源配额） | 插件管理器 |
| --- | --- |
| ![硬件设置](docs/screenshots/settings-engine.png) | ![插件管理器](docs/screenshots/plugins.png) |

| 视频导出 | CATBOT PAPER 主题 |
| --- | --- |
| ![视频导出](docs/screenshots/export.png) | ![CATBOT 主题](docs/screenshots/theme-catbot.png) |

---

## 本构建

| 项目 | 值 |
| --- | --- |
| 构建号 | `V0.1.4_Alpha_Canary_1231_01` |
| 通道 | Canary / Alpha |
| 基于 | `V0.1.4_Alpha_Canary_1230_02`（上一次 Canary 正式发行；本轮为 HDR10 文件名 / Hi-Res 导出文案、4K60 SDR 长片确认与确认弹窗脚注修复） |
| 构建日期 | 2026-12-31 |
| 发行日期 | 2026-12-31 |
| 稳定版基线 | `V0.1.4_Stable_1228_01`（2026-12-27 发布；本轮 Stable 未改动） |
| 许可 | AGPL-3.0-or-later（见 [LICENSE](LICENSE)、[NOTICE](NOTICE)） |
| 可执行文件 | `dist\NEON-SCOPE.exe`、`NEON-SCOPE-win64.zip`（发行 ZIP 含 `plugins\` 离线插件目录） |

### 本轮改动（1231_01）

- **导出文件名与说明修正**：HDR10 导出统一带 `-hdr10` 后缀（`videoOutputName`，客户端输出名与结果文件名一致，避免重复追加）；HDR10 完成提示改为 `HDR10 · HEVC 10 bit · PQ`；Hi-Res 完成提示追加 `· Hi-Res · FLAC 24bit/96kHz`，不再误写「原始音轨」；非 HDR 保留 `MKV / H265 已由本机 FFmpeg 转码` 说明。新增 `tests/video-labels.mjs`。
- **4K60 SDR 长片也纳入高负载确认**：`heavy` 条件扩展为 4K 且（fps ≥ 60 或 HDR10）；4K60 SDR 超过 3 秒同样弹出估时/大小确认（实测 4K60 10s 估时约 02:30）。保留 4K30 SDR 建议与「前 3 秒（快速预检）」。
- **修复确认弹窗固定脚注串台**：`#confirmModal` 底部原硬编码「此操作会恢复动作构建器打开时的全部参数」，导致高负载导出、导入、新建等确认框都显示动作构建器文案。现改为可选 `note`：仅动作构建器恢复参数确认显示该说明，高负载导出等确认框自动隐藏脚注；新增测试断言。
- **12 月收官 Canary**：`1231_01` 为 2026-12-31 的月末构建，汇总 1230_02（Hi-Res 真 FLAC / 4K 保护 / 旧档归一）与本轮导出文案、4K60 确认、确认弹窗修复；Stable 与 R 管理器 / Addon-API 单独验收后再同步。

#### 1230_02 基线（Hi-Res FLAC / 导出保护 / 旧档归一）

- **修复伪 Hi-Res 视频导出仍输出 AAC 的问题**：勾选 Hi-Res 后统一强制 `FLAC 24bit / 96 kHz / MKV / 立体声`；前端 `audioCodec=flac` 与 `X-Audio-Lossless`、Node `server.mjs` 及原生 `native/ServerHost.cs` 的 SDR / HDR10 转码路径同步支持。Hi-Res 优先于伪 Dolby（二者互斥），并可与 HDR10 共存；自定义片段音轨按起点裁切。
- **导出高负载保护与诚实估时**：4K 120 / HDR10 / 4K60 SDR（1231_01 起）等重负载导出增加参考机估时、目标大小估算与确认弹窗（超过 3 秒）；导出范围新增「前 3 秒（快速预检）」；4K 警告明确建议先短片段预检、长片用 4K30 SDR。参考机实测 1080p60 完整 97s 约 9 分钟、4K60 10s 约 2.5 分钟；4K120/HDR 长片仍不适合实时录屏，不作可达承诺。
- **旧存档导出设置归一**：导入旧 `.NEON` 时，fps 仅接受 24/30/60/120（如 100 → 60）；Hi-Res 冲突时优先 Hi-Res、关闭伪 Dolby、修正 MKV / HEVC / 24bit / 96kHz；`OC-Kageryu-Hina-1228-1.NEON` 导入后实测 `fps=60、audioCodec=flac、fakeDolby=false、bitDepth=24、sampleRate=96000`。
- **历史 Release 与文档**：补齐 1220_01–02、1222_01–03 共 5 个历史源码发行说明（无独立可执行资产）；1215 及更早仅 tag 的历史构建不补资产；`1229_01` / `1227_01` 保持「中间开发版 / 本地体验版」说明。`tests/video-hires.mjs` 覆盖旧档归一、4K 守卫与 SDR / HDR10 的 FLAC 校验。
- **实测边界**：Node 与 headless 浏览器已对 SDR / HDR10 的 FLAC 做 ffprobe 实测；原生 QA 构建 `qa-1230-02` 已启动，`tests/video-hires.mjs` 经 `NEON_TEST_ORIGIN` 直连原生 `/api/convert`、`/api/hdr-transcode` 验证 SDR / HDR10 FLAC 通过；原生 WebView 界面内的完整导出与 4K 确认弹窗仍建议人工复核；真实摄像头权限与采集、真实 LedFx 灯具、长时间 4K 编码仍未实测。1230_01 的自动存档回退与原生回归修复全部保留。

### 1229_02 功能基线（1228_01 → 1229_02）

> 更早的 1202_38 → 1222_04 改动（插件 API 3 分析 / 时间轴写入、Beat Grid / Drop Trigger / Section Markers、模块化、封面配色、导出画幅 / 批量等）保留在 [`CHANGELOG.md`](CHANGELOG.md)。

#### 高级动画工作室（1229_02）

- **独立 Windows 窗口**：顶部菜单「动画 → 高级动画工作室…」或左侧「动画设计 → 高级动画」打开；独立窗口实时预览主舞台、音轨定位与播放，无音频时提供独立预览时钟。
- **动画能力**：任意已添加模块、背景层、整个舞台；多关键帧、线性 / 缓入缓出 / 快速缓出 / 保持插值；XYZ 三轴旋转、纵深位移、透视、缩放、透明度、低频响应；爆发 / 上升 / 环绕粒子；缩放模糊与方向模糊。
- **内置预设**：透视翻入、星尘爆发、低频呼吸、快速推镜、轨道环绕；撤销 / 重做与主窗口共用历史；修改可保存进工程并参与导出渲染。
- **边界**：3D 效果是 WebGL 2 空间透视投影，不支持三维模型导入；独立窗口预览约 10 FPS、独立于导出帧率；WebGL 2 不可用时回退二维；旧版纯文本动画脚本不保留高级参数，请勿用旧脚本直接覆盖已有高级动画。
- **与场景轮播**：场景捕获保留自身高级动画及关键帧；无损轮播优先使用场景自身动画，工程级动画可跨场景保留，同源动作只应用一次（1229_02 修复后）。

#### 频谱、场景与联动（1229_01 / 1229_02）

- **高级频谱 PRO SPECTRUM**：新增低频居中 / 高频居中镜像与 0–45% 渐隐倒影；自定义频率上下限、平直 / A / C 加权、按频率 / 能量 / 混合渐变终色。加权只用于可视化，不能替代校准仪表。
- **棱镜万花筒 Prism**：GLSL 模块（花瓣数、旋转速度、频谱响应、色相），需要 WebGL 2。
- **本地场景轮播 Scene Loop 1.1**：按秒 / 按拍切换；收藏、仅收藏、随机不重复、淡黑过渡；无损预览与导出（不覆盖工程）；停止后可恢复开始前布局；普通模式会替换布局与动作。按拍使用全曲 BPM 与首拍偏移，变速曲可能漂移；换音轨 / 重载插件 / 重启后需重新开始。场景 v1 上限 512 KB、80 模块、80 动作。
- **场景市场 Scene Market**：从 GitHub 仓库或 JSON 导入场景、导出当前场景；应用场景会替换布局、主题与动作，请先保存工程。
- **MilkDrop 新预设**：余烬、潮池、虹膜（Butterchurn 2.6.7，MIT，见 [`BUTTERCHURN-LICENSE.txt`](BUTTERCHURN-LICENSE.txt)；只执行数值参数，不执行 `.milk` 公式 / 脚本）。
- **可选 LedFx 插件**：手动填写可信服务地址、读取场景、选择播放 / 暂停场景后启用；每次启动默认断开、不扫描设备、不主动连接；导出中不发送指令；断开不关闭已亮灯光。目前只用模拟响应验证，未连接真实灯具；使用需授予插件 `network` 权限。

#### 1228_01 累积（背景、粒子与插件基础）

- **粒子波场**模块（列数 / 波峰高度）；**视频 / 摄像头背景**（文件与摄像头不写入工程，重开需重选；导出声音仍取主音轨）；**MilkDrop 背景**与 **GLSL 着色器模块**；**独立绿幕 / 舞台置顶**（Stage Key）。
- **场景 API**（`scene.apply` / `scene.capture` / `scene.github`）与场景市场；插件安装按频道、构建、API 版本与能力校验；市场版本固定到具体 tag / commit；插件运行时权限校验。

### 测试重点（1231_01）

1. **HDR10 文件名与提示**：HDR10 3s 导出应生成 `...-hdr10.mkv`，toast 含 `HDR10 · HEVC 10 bit · PQ · Hi-Res · FLAC 24bit/96kHz`；SDR Hi-Res 文件名不带 `-hdr10`，toast 含 `Hi-Res · FLAC 24bit/96kHz` 且不写「原始音轨」；ffprobe 仍为 `flac / s32 / 96000 / 24bit`（HDR 加 `HEVC Main 10 / smpte2084`）。
2. **4K60 SDR 长片确认**：选择 4K / 60FPS / SDR / 10s → 摘要估时约 02:30；点导出弹出高负载确认；确认脚注为空、不显示动作构建器文案；点「返回修改」后状态复原。
3. **确认弹窗脚注回归**：动作构建器「恢复参数」确认显示「此操作会恢复动作构建器打开时的全部参数」；高负载导出 / 新建 / 导入等确认不显示该脚注。
4. **1230_02 基线回归**：Hi-Res FLAC（SDR + HDR10）、旧存档归一（fps 100 → 60、Hi-Res 优先、关闭伪 Dolby）、`video-hires.mjs` / `video-labels.mjs`、完整 97s 1080p60 HEVC + FLAC 导出。
5. **全量套件**：`suite.mjs` 22/22、`edge.mjs` 8/8、`features.mjs` 5/5、`studio.mjs`、`motion.mjs`、`prism.mjs`、`scene-priority.mjs`、`autosave-fallback.mjs` 独立复跑；记录 exit code。
6. **发布核对**：`1231_01` tag / Release target、EXE/zip/SHA256 与本地一致、Latest 设置正确、`sync-version --check` PASS、工作区干净；Stable 仍为 1228_01（本轮不同步）。
7. **未实测 / 手动复核**：原生 WebView 界面内的完整 Hi-Res 导出与 4K 确认（原生服务端转码已实测通过）、真实摄像头权限与采集、真实 LedFx 灯具、长时间 4K 编码、低端 GPU 下镜像 / 倒影 / Prism 帧率。

### 回归清单

- [x] headless：suite 22/22、edge 8/8、features 5/5、studio / motion / prism 全部 exit 0
- [x] autosave-fallback / scene-priority 单元测试通过；模拟磁盘不足回退与失败保持 dirty 状态
- [x] 原生回归（Codex）：自动存档回退 / 读取 / 原文件保护；顶部动画菜单、独立窗口、同进程关窗重开、跨窗口写回、撤销 / 重做
- [x] 动画面板：目标列表、预设写回主窗口时间轴、关键帧 / 撤销 / 重做（Codex 原生窗口实测；DSH 浏览器 ?motion=1 跨窗口复核）
- [x] 场景轮播 1.1：按秒 / 拍、收藏、随机、淡黑、无损导出、停止恢复、场景动画与工程动画
- [x] 高级频谱镜像 / 倒影 / 自定义频段 / A/C 加权 / 渐变；Prism / 粒子波场 / MilkDrop 新预设
- [x] 新插件本地导入与频道 / 构建 / API / 权限校验；LedFx mock；场景市场 mock
- [x] 1230_02：旧存档 `OC-Kageryu-Hina-1228-1.NEON` 导入与导出设置归一（fps 100 → 60，Hi-Res FLAC / 关闭伪 Dolby）
- [x] 1230_02：SDR 1080p60 与 HDR10 1080p30 的 Hi-Res 实测 ffprobe（flac / s32 / 96000 / 24bit；HDR 元数据正确）
- [x] 1230_02：4K120/HDR 估时、警告与高负载确认；前 3 秒（快速预检）入口；`tests/video-hires.mjs` 通过
- [x] 1230_02：完整 97s 1080p60 HEVC MKV + Hi-Res 全程导出复测（FLAC 24bit/96kHz）
- [x] 1230_02：原生 QA EXE（`T:\NEON\qa-1230-02`）启动；`NEON_TEST_ORIGIN=http://127.0.0.1:17321/ node tests/video-hires.mjs` 验证原生 `/api/convert`、`/api/hdr-transcode` 的 SDR / HDR10 FLAC 通过
- [x] 1231_01：HDR10 导出文件带 `-hdr10`、Hi-Res toast 明确 `FLAC 24bit/96kHz`；`tests/video-labels.mjs` 通过
- [x] 1231_01：4K60 SDR 10s 触发高负载确认（估时 02:30）；确认脚注为空；返回修改后状态正常；`tests/confirm-note.mjs` 通过
- [x] 1231_01：`tests/video-hires.mjs`、`suite` 22/22、`edge` 8/8、`features` 5/5、`studio` / `motion` / `prism` / `scene-priority` / `autosave-fallback` 独立复跑通过
- [x] 1231_01：完整 97.29s OC-Kageryu 1080p60 HEVC MKV + FLAC 24bit/96kHz 导出（126s，213.8MB，ffprobe 验证：hevc Main 1920×1080 60/1 + flac s32 96000 24bit）
- [ ] 手动：原生 WebView 界面内的完整 Hi-Res 导出与 4K 确认（原生服务端转码已实测通过）
- [ ] 手动：真实摄像头权限与采集（本机检测到 EMEET 摄像头，尚未真实点击权限）
- [ ] 手动：真实 LedFx 灯具联动；长时间 4K 编码；低端 GPU 下动效 / Prism 帧率
- [ ] 手动：旧 `.NEON` 工程（2612 / 1202_37）载入后模块、动画、MIDI、音频齐全

---

## 快速开始（EXE）

**双击 `dist\NEON-SCOPE.exe`**。无需安装 Node.js 或 .NET 运行时。

- 运行环境：Windows 10 / 11 x64 + **Microsoft Edge WebView2 Runtime**；视频导出可选安装 **FFmpeg**（硬件编码、手动码率 / CRF 等进阶选项需要，详见下方「运行环境与硬件下限」）。
- 未签名构建，首次运行可能出现 SmartScreen 提示：更多信息 → 仍要运行。
- 数据目录优先 `%LOCALAPPDATA%\NEONScope\`，不可写时回退到 EXE 同目录的 `NEONScopeData\`；日志为其中的 `neon-scope.log`。
- 设置、布局与主色自动保存；工程状态默认不跨启动恢复，可在 设置 → 文件 开启「自动存档恢复」。
- 导出视频默认保存到系统「下载」文件夹。

网页版（开发 / 调试）：

```bash
node server.mjs
```

需要 Node.js 18+；加 `--no-open` 可避免自动拉起浏览器。EXE 与网页版共用同一套 `index.html / styles.css / js` 资源。

---

## 运行环境与硬件下限

当前构建仍是 **WinForms 外壳 + WebView2（Chromium）**：界面、音频分析与 Canvas 2D 渲染全部运行在 WebView2 内，EXE 已自带 .NET 运行时，不需要额外安装 Node.js 或 .NET。

| 项目 | 要求 |
| --- | --- |
| 平台 | Windows 10 1803（17134）及以上 / Windows 11，仅 x64；深色标题栏在 1809 及以上生效；暂无 ARM64 原生构建 |
| 运行时 | Microsoft Edge WebView2 Runtime（Windows 11 通常预装；Windows 10 随 Edge 更新安装，缺失时程序会给出下载地址） |
| 视频导出 | 可选。建议安装 FFmpeg 并加入 PATH，或把 `ffmpeg.exe` 放在 EXE 同目录 / `resources\` 下；硬件编码、手动码率 / CRF / 预设、降速录制恢复原速与 MKV / MOV 封装都需要它。未安装时，默认设置下使用 WebView2 原生直录（运行时支持 MP4/H.264 时输出 MP4，否则回退 WebM）；选择上述进阶选项时会回退到 WebM 直录 |
| 内存 | 8 GB 起；4K 导出建议 16 GB |
| 显卡 | 支持 DirectX 11 的 GPU，并启用硬件加速；无独显时依赖核显 |
| 磁盘 | 程序与示例资源约 100 MB；默认 24 Mbps 导出约 180 MB/分钟，40 Mbps 约 300 MB/分钟 |
| 显示 | 1366×768 起可编辑；1920×1080 及以上推荐 |
| 音频 | 任意可用的 Windows 输出设备；导出音频直接取自 WebAudio，无需声卡回录或虚拟声卡 |

### 硬件下限

推算依据（当前应用结构）：WebView2 / Chromium 多进程 + Canvas 2D 直绘；预览画布按 CSS 宽度 × DPR（上限 1.5）计算后截断到最大 1920×1080，导出可到 3840×2160；默认 FFT 8192、双声道分析；示例工程 19 个模块，单帧逐模块绘制并叠加辉光与扫描线；导出为实时录制，安装 FFmpeg 时再转码 / 封装。

| 平台 | 最低配置 | 推荐配置 |
| --- | --- | --- |
| Intel | 第 8 代 Core i3-8100 / i5-8250U（4 核起）+ UHD 620 / 630 核显 + 8 GB 内存 | 第 12 代 Core i5-12400 及以上 + UHD 730 / 770 或 Arc A380 / RTX 3050 + 16 GB 内存 |
| AMD | Ryzen 3 1200 + RX 550，或 Ryzen 3 2200G（Vega 8 核显），4 核起 + 8 GB 内存 | Ryzen 5 5600 及以上 + RX 6600 或更强 + 16 GB 内存 |

- **最低配置**：1080p 预览约 30 FPS，适合 1080p30 导出；模块较多时把 `设置 → 硬件 → FFT` 降到 4096 / 2048，或隐藏部分模块。
- **推荐配置**：1080p60 预览流畅，可进行 4K60 录制。
- **低于下限**（双核酷睿、FX 系列、仅支持 DX10 的显卡）：预览会明显掉帧，导出可能降速，不保证可用。

---

## 联系方式

- 邮箱：arebilaitbrown@gmail.com
- 爱发电：<https://afdian.com/a/tatsukini2333>
- Bilibili：<https://space.bilibili.com/3546631108561311>
- Issues：<https://github.com/Tatsukini/Tatsukini-NEON-SCOPE-Audio-Visualization/issues>

---

## 插件

插件从 **设置 → 插件 → 从 GitHub 安装** 装，填仓库名即可（例如 `Tatsukini/Tatsukini-Neon-Text-Spectrum`）。插件规范见 [`PLUGIN_SPEC.md`](PLUGIN_SPEC.md)。

官方插件：

| 插件 | 仓库 | 说明 |
| --- | --- | --- |
| 文字频谱 | [`Tatsukini/Tatsukini-Neon-Text-Spectrum`](https://github.com/Tatsukini/Tatsukini-Neon-Text-Spectrum) | 用文字与数字构成频谱柱，可竖排或环形排列，字符集 / 字号 / 字重 / 间距 / 描边 / 反相 / 乱序全可调 |
| 模块组管理 | [`Tatsukini/Tatsukini-Neon-Module-Groups`](https://github.com/Tatsukini/Tatsukini-Neon-Module-Groups) | 把不同模块划进同一模块组，统一套用模块外观与位置尺寸，不动模块专属参数 |
| 插件公共 API | [`Tatsukini/Tatsukini-Neon-Addon-API`](https://github.com/Tatsukini/Tatsukini-Neon-Addon-API) | 给插件开发用的共享工具箱与注册表：频谱分段、颜色工具、防抖、跨插件注册表 |
| 插件管理器 | [`Tatsukini/Tatsukini_N-S_Addon_Manager-C`](https://github.com/Tatsukini/Tatsukini_N-S_Addon_Manager-C)（Canary）<br>[`-R`](https://github.com/Tatsukini/Tatsukini_N-S_Addon_Manager-R)（稳定版） | 插件管理器本体。**发布包不再内置**，首次打开 设置 → 插件 点「下载插件管理器」即可 |

### 离线插件（宿主 API 3）

下表为开发分支的六个插件版本，支持 Canary 和升级到 API 3 的 Stable。Stable `1228_01` 为 API 1，无法安装。已发布的 1231_01 ZIP 仍保留当时的 Canary 插件版本。发行 ZIP 的 `plugins\` 目录（`aurora` / `scene-market` / `stage-key` / `prism` / `scene-loop` / `ledfx`）可用于离线本地导入；独立 EXE 用户也可从插件市场或 GitHub 安装（见下方入口）。

**安装入口**

- **离线**：设置 → 插件 → 插件管理器 → 导入本地插件（选择 ZIP 解压后的 `plugins\<插件目录>`，目录内至少含 `plugin.json` 与 `index.js`）。
- **GitHub**：设置 → 插件 → 填写 `owner/repo` → 从 GitHub 安装。
- **插件市场**：主界面「插件市场」→ 市场主机留空 → 刷新市场。默认聚合已安装记录、安装历史、Tatsukini 名下符合规则的 GitHub 仓库与 npm 来源；没有独立静态索引仓库，搜索结果可能受网络与 GitHub API 限流影响。
- **缺少管理器**：设置 → 插件 → 下载插件管理器（Canary 管理器为 `Tatsukini/Tatsukini_N-S_Addon_Manager-C`）。

| 插件 | 版本 | 最低构建 | 权限 | 说明 / 仓库 |
| --- | --- | --- | --- | --- |
| 频谱极光 Aurora | 1.0.1 | 1228_01 | `modules` | 可调 GLSL 频谱极光模块；需 WebGL 2 · [`Tatsukini/Tatsukini-Neon-Aurora`](https://github.com/Tatsukini/Tatsukini-Neon-Aurora) |
| 场景市场 Scene Market | 1.0.1 | 1228_01 | `network`, `storage` | 场景库：应用 / 导入 / 导出场景，从 GitHub 仓库安装场景；应用会替换布局、主题与动作 · [`Tatsukini/Tatsukini-Neon-Scene-Market`](https://github.com/Tatsukini/Tatsukini-Neon-Scene-Market) |
| OBS 绿幕 Stage Key | 1.0.1 | 1228_01 | — | 独立舞台窗口的纯绿幕输出与窗口置顶；配合 OBS 抠像 · [`Tatsukini/Tatsukini-Neon-Stage-Key`](https://github.com/Tatsukini/Tatsukini-Neon-Stage-Key) |
| 棱镜万花筒 Prism | 1.0.1 | 1228_01 | `modules` | GLSL 棱镜 / 花瓣万花筒，响应频谱与低频；需 WebGL 2 · [`Tatsukini/Tatsukini-Neon-Prism`](https://github.com/Tatsukini/Tatsukini-Neon-Prism) · 离线见 ZIP `plugins\prism` |
| 本地场景轮播 Scene Loop | 1.1.1 | 1229_02 | `storage` | 本地场景队列：按秒 / 按拍、收藏、随机不重复、淡黑、无损预览与导出、停止恢复；场景 v1 上限 512 KB · [`Tatsukini/Tatsukini-Neon-Scene-Loop`](https://github.com/Tatsukini/Tatsukini-Neon-Scene-Loop) · 离线见 ZIP `plugins\scene-loop` |
| LedFx 灯光联动 | 1.0.1 | 1229_02 | `network` | 可选外设联动：手动填写可信 LedFx 地址，播放 / 暂停触发场景；默认断开、不扫描设备、导出中不发指令；仅模拟验证 · [`Tatsukini/Tatsukini-Neon-LedFx`](https://github.com/Tatsukini/Tatsukini-Neon-LedFx) · 离线见 ZIP `plugins\ledfx` |

> 独立仓库已上线。新插件版本见各仓库的 Releases。历史标签及未发行记录见[缺口清单](docs/HISTORICAL_TAGS.md)。

> 本地插件导入后仍需通过宿主校验：频道仅 `canary`、`apiVersion` 3、最低构建满足 1228_01 / 1229_02、并声明所需能力（如 `shader.register` / `scene.apply` / `stage.output`）。LedFx 默认不连接任何设备；Scene Market 需要网络权限，只在用户主动填写仓库 / 导入时联网。

---

## 快捷键

按 `F1` 打开可搜索、可重绑定的完整快捷键映射，下表与程序里的默认键位一一对应（当前共 47 项可重绑定 + 7 项固定键）。

### 播放

| 键 | 操作 |
| --- | --- |
| `Space` | 播放 / 暂停 |
| `Home` | 停止并回到开头 |
| `L` | 循环播放 |
| `←` / `→` | 后退 / 前进 1 秒（长按连续步进） |
| `Alt + ←` / `Alt + →` | 后退 / 前进 5 秒 |
| `[` / `]` | 音量 -5% / +5% |
| `M` | 静音 / 恢复音量 |
| `Ctrl + Shift + E` | 打开视频导出 |

### 文件

| 键 | 操作 |
| --- | --- |
| `Ctrl + S` | 保存工程存档 |
| `Ctrl + Shift + S` | 工程存档另存为… |
| `Ctrl + O` | 导入音频… |
| `Ctrl + Shift + M` | 导入 MIDI… |

### 编辑

| 键 | 操作 |
| --- | --- |
| `E` | 编辑 / 预览模式 |
| `G` | 吸附对齐 |
| `Delete` | 删除所选动画动作或模块 |
| `Ctrl + D` | 复制所选模块 |
| `Ctrl + [` / `Ctrl + ]` | 所选模块下移 / 上移一层 |
| `Shift + H` / `Shift + V` | 模块水平 / 垂直居中 |
| `↑` / `↓` | 微调所选模块 1 px |
| `Shift + ←` / `Shift + →` | 微调所选模块 10 px |
| `Ctrl + ←` / `Ctrl + →` | 微调所选模块 1 px |

### 动画

| 键 | 操作 |
| --- | --- |
| `A` | 添加动画动作 |
| `Ctrl + Z` / `Ctrl + Shift + Z` | 撤销 / 重做动画编辑 |
| `Ctrl + K` | 时间轴对齐参考 |
| `Alt + =` / `Alt + -` | 放大 / 缩小时间轴 |

### 窗口

| 键 | 操作 |
| --- | --- |
| `F` | 专注预览模式 |
| `T` | 显示 / 收起时间轴 |
| `K` | 显示关键帧管理总线 |
| `Ctrl + ,` | 打开设置 |
| `Ctrl + =` / `Ctrl + -` / `Ctrl + 0` | 界面放大 / 缩小 / 复位 100% |
| `F1` | 快捷键映射表 |
| `F2` | 工作台指南 |
| `F3` | 打开独立舞台窗口 |
| `W` | 舞台画布适配窗口 |
| `Ctrl + Shift + R` | 恢复默认面板布局 |

### 固定键位（不参与重绑定）

| 键 | 操作 |
| --- | --- |
| `Esc` | 关闭弹窗 / 退出专注预览 / 取消模块选择 |
| `Ctrl + Y` | 重做动画编辑（等价于 `Ctrl + Shift + Z`） |
| `Ctrl + Shift + 滚轮` | 界面缩放（时间轴面板内为时间轴缩放）；单独的 Ctrl + 滚轮不缩放 |
| `Delete` / `Num .` | 关键帧编辑器内删除所选关键帧 |
| `Esc` / `Tab` | 快捷键录制时取消录制 |
| `Ctrl + Shift + 左键` | MIDI 轨道行内删除该轨道 |
| `Shift + 拖动` | 拖动模块时临时关闭吸附 |

---

## 与稳定版的差异

Canary 具备稳定版的全部工作台能力，并先行接收新功能；完整功能清单、插件规范与架构说明以[稳定版 README](https://github.com/Tatsukini/Tatsukini-NEON-SCOPE-Audio-Visualization)为准。当前 Stable 发行基线为 `V0.1.4_Stable_1228_01`（2026-12-27 发布）；Canary `1229_01 / 1229_02` 是在该基线上的下一轮试验功能（镜像频谱、Prism、场景轮播、高级动画工作室、LedFx 等），尚未进入 Stable。`V0.1.4` 线先行落地：

- **预览原生分辨率直绘**：按画布原生分辨率直接绘制（最大 1920×1080），不由 CSS 放大；预览与导出共用同一套绘制路径。
- **界面音效**：开关、按钮与关键操作使用合成音效，无外部音频文件。
- **退出自动存档握手**：退出前等待存档写完，失败时显示状态覆盖层。
- **方向键 / Delete 语义**：←/→ 快退 / 快进 1 秒（长按连续步进）；Shift / Ctrl + 方向键微调模块；Delete 无需先聚焦面板即可删除。
- **设置侧边栏纵向布局**：窄窗口收为图标栏，不再退化成横向按钮条。

---

## 已知限制

- 实时录制导出，不支持后台静默渲染；导出期间保持窗口在前台。
- 4K / 60FPS 对性能要求高；硬件不稳时会自动降速录制。安装 FFmpeg 时由其恢复原速并封装；未安装时只能按原速直录，帧率不足会出现掉帧。
- MIDI 仅驱动可视化，不参与音频合成或分析。
- Canary 构建间的存档、设置与键位可能变化；跨构建异常请先清空应用数据目录再复测。
- 未签名构建在签名启用前仍可能触发 SmartScreen 提示。
- **自动存档回退**：主位置写失败时尝试恢复位置（`NEON_AUTOSAVE_RECOVERY` 或 EXE / 数据根目录的 `AutosaveRecovery\`）；若两处都失败，会保持未保存状态、退出时提示原因并阻止“假成功”，不会覆盖上一份完整存档；请确保至少一个存档位置有足够空间。恢复副本会优先于较旧的正常自动存档被读取；如在恢复后恢复了正常写入，建议手动另存一次并确认文件位置。
- **高级动画工作室**：3D 为 WebGL 2 空间透视投影，不支持三维模型导入；独立窗口预览约 10 FPS，仅用于定位，成片按导出帧率渲染；WebGL 2 不可用时回退 2D（透视 / 3D 效果失效）；旧版纯文本动画脚本不保留高级参数。
- **场景轮播**：按拍模式使用全曲固定 BPM 与首拍偏移，变速曲可能漂移；场景 v1 上限 512 KB / 80 模块 / 80 动作；换音轨、重载插件或重启后需重新开始；普通模式会替换布局与动作，请先保存工程；无损轮播导出未做长时间 4K 编码验证。
- **LedFx**：仅用模拟响应验证，未连接真实灯具；需要 LedFx 的 Scenes API 且允许应用访问；只接受 `http(s)://主机:端口` 形式的可信地址，不扫描设备、不自动连接。
- **摄像头**：原生 WebView2 的真实摄像头权限与采集尚未实测（本机检测到 EMEET 摄像头，但未做真实权限点击）；当前仅在隔离浏览器用模拟视频设备验证；文件 / 摄像头背景不写入工程，重开需重新选择。
- **新插件**：Aurora / Scene Market / Stage Key / Prism / Scene Loop / LedFx 需要宿主 API 3；LedFx 需 `network`、Scene Market 需 `network,storage`；Scene Loop 等场景数据受宿主存储上限约束。

---

## 许可 / License

**本仓库自 `V0.1.4_Alpha_Canary_1114_7` 起使用 GNU Affero General Public License v3.0 或更高版本（AGPL-3.0-or-later）**，比稳定版仓库的 GPL-3.0-or-later 更严格：

- 分发修改后的程序时，必须按 AGPL 提供完整对应源代码。
- 如果你修改程序并通过网络让其他用户使用，必须向这些用户提供修改版的对应源代码（AGPL 第 13 条）。
- 不得对 Canary 构建附加额外限制条款；如需更宽松的条款，请使用稳定版仓库的 GPL 构建。

`assets/` 下的示例音频、MIDI、字体与图片仍归各自作者所有，不在 AGPL 范围内；详见 [NOTICE](NOTICE)。应用内 设置 → 关于 → 许可与版权声明 同步列出本程序的 AGPL 条目。

---

## 开发者

```powershell
powershell -ExecutionPolicy Bypass -File .\build-native.ps1
```

要求 .NET 8 SDK；脚本在 `dist\` 生成 `NEON-SCOPE.exe` 并打包 `NEON-SCOPE-win64.zip`。

发布前版本门禁（当前 `APP_BUILD` 对应 `1229_02` / 构建日期 `2026-12-29`）：

```bash
node sync-version.mjs --check
```

`sync-version.mjs` 会同步 `package.json`、`native/NeonScope.csproj`、README 的 Canary 徽章 / 构建号 / 构建日期，以及 `EXE使用说明.txt` 的标题与品牌行；`--check` 额外核对 CHANGELOG 顶部条目、Stable 徽章未被误改、README 发行日期行存在。Stable 徽章、发行日期与 CHANGELOG 正文仍由发布者手动维护。

```
index.html / styles.css    工作台界面
js/                        前端模块、音频分析、MIDI、导出、音效
server.mjs                 网页版本地服务
native/                    C# 桌面外壳（WinForms + WebView2 + Kestrel）
build-native.ps1           重建 EXE
dist/                      可分发 EXE
```

GitHub Actions（`.github/workflows/build-windows.yml`）在推送 `V*` 标签或手动触发时构建未签名产物；当前仍未启用代码签名，EXE 首次运行可能触发 SmartScreen。

反馈请使用本仓库 Issues，并注明构建号与复现步骤。
