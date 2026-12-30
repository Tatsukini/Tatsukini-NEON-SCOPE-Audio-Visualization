# Canary 1227_01 · Batch 3 / 4 本地体验版

## 使用

本地 dist-new/NEON-SCOPE.exe 使用 .NET 8 Desktop、ASP.NET Core 8 与 WebView2。请保留旁边的 DLL。portable.flag 让测试数据留在同目录 NEONScopeData，避免覆盖已安装版本。现有 dist 没有改动。

- 在模块库添加「粒子波场」，用列数和波峰高度调整密度与振幅。透视使用 Canvas 2D，不依赖 WebGL。
- 设置 → 背景 → 视频。选择本地视频或手动启动摄像头。切换背景、按停止或关闭应用会释放视频源。文件和摄像头不会写入工程，重新打开时需重新选择。视频使用自己的播放时钟，静音只影响监听。导出的声音仍取主音轨，不提供离线逐帧寻址同步。
- 设置 → 背景 → MilkDrop。提供极光环、洋流和自定义数值，按输出画布的 25%、50% 或 100% 渲染。支持 .milk 的 zoom、rot、warp、wave_r/g/b/a、wave_mode、decay、wave_scale 和部分旧键。不会执行文件里的公式、脚本或着色器。WebGL 2 不可用时显示提示并回退。引擎为 Butterchurn 2.6.7，MIT 许可见根目录 BUTTERCHURN-LICENSE.txt。
- 从插件设置中分别导入 plugins/stage-key、plugins/scene-market、plugins/aurora 文件夹。打开「在主舞台打开插件控制面板」后可切换 OBS 绿幕、安装或应用场景。极光需从模块库添加。当时三个插件尚未发布，现已提供独立仓库，见 README。

## 验证记录

2026-12-27，隔离 Edge 运行 tests/suite.mjs 22/22、edge.mjs 8/8、features.mjs 5/5、studio.mjs --fake-camera 20/20。需使用专用测试配置，8643 端口运行 server.mjs，9334 端口连接仅本机的测试浏览器。仅在使用模拟视频设备时传入 --fake-camera。测试会修改该配置的本地内容。

- 使用本地替身模拟 GitHub 返回 scene.json，检查市场安装、应用与格式拒绝。尚未连接线上预设仓库。
- 录制 640×360 WebM 并作为视频源播放。检查 3840×2160 导出画布与 1920×1080 MilkDrop 缓冲区。未验证整段 4K 编码、持续帧率、真实摄像头、OBS 实际采集。
- 桌面测试使用 -p:StudioSmoke=true 以及独立输出目录中的 portable.flag。仅在专用空目录运行此构建。测试通过 WebView2 内控件 click() 驱动实际 WinForms 应用，检查启动、添加粒子、设置回传、镜像、背景切换、插件加载、场景应用、独立舞台心跳、置顶与恢复。未做屏幕坐标命中测试。普通构建不含此测试逻辑。
- 剩余方向包括液体球、流体、完整 .milk 方程支持、关键帧场景包和长时间性能测试。
