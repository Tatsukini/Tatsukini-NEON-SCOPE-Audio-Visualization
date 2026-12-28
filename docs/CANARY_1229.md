# Canary 1229_01 本地体验版

高级频谱新增低频居中、高频居中和 0–45% 渐隐倒影。旧工程默认关闭。两侧共享频段分析与平滑状态。

在插件管理中导入 plugins/prism 和 plugins/scene-loop。前者仅要求模块权限，后者仅要求本地存储。两者均不需要外部服务。

- 在模块库加入棱镜万花筒，调整花瓣、旋转方向和速度、响应与色相。需要 WebGL 2。
- 打开主舞台插件控制面板，在本地场景轮播中把至少两种布局依次加入队列，加载音频，选择每隔几拍或几秒，开始轮播。队列按添加顺序保存在本机。暂停时冻结，恢复播放时按音轨位置重新定位。按拍模式使用全曲估算 BPM 与首拍偏移，变速曲可能漂移。
- 请预先保存工程。切换会替换布局、主题和动作。停止后可恢复开始前布局，恢复快照仅限本次插件运行期间。场景 v1 不支持关键帧，队列受宿主存储大小限制。导出时停止轮播，视频仅包含当前布局。

## 参考与后续

| 参考项目 | 对本项目的建议 |
|---|---|
| [audioMotion](https://audiomotion.dev/demo/overlay.html) | 镜像及倒影已实现。下一步可加频率上下限 |
| [CAVA](https://github.com/karlstav/cava/blob/master/example_files/config) | 增加按频率与能量混合的双色渐变 |
| [Resolume](https://resolume.com/support/en/6/video) | 已加入按拍切换。后续可对接工程节拍网格 |
| [projectM](https://github.com/projectM-visualizer/projectm/blob/master/docs/index.rst) 与 [Butterchurn](https://github.com/jberg/butterchurn-presets) | 提供预设收藏、随机不重复与过渡时长 |
| [Kodi Shadertoy](https://github.com/xbmc/visualization.shadertoy) | 将 GPU 效果做成独立插件，现已实现棱镜万花筒 |
| [Vizzy](https://vizzy.io/open-source) | 可选动感模糊和缩放模糊，先测显存与导出速度 |
| [LedFx](https://docs.ledfx.app/en/latest/guide/effects.html) | 外设联动适合独立插件，本轮不连接外设 |

## 测试

仅在隔离浏览器中运行 tests/prism.mjs（本地服务 8643、测试浏览器 9334）。它会改动测试布局并模拟播放时钟，完成后请关闭测试浏览器。
