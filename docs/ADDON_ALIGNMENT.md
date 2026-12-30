# 双频道插件验收

主程序的 APP_CHANNEL 决定频道、管理器和默认更新源。设置中的更新偏好只选择下载源。切换频道保留其他频道的插件记录，加载时重新校验。公开包通过设置页的按钮按需下载管理器，自用版内置。管理器安装失败或取消后可再次点击。已安装的普通插件可离线运行。

## 复测

在主程序目录运行 node tests/addon-channels.mjs。端到端测试使用独立 Chromium 配置，18768 端口须空闲。将以下四个仓库放在同一父目录，目录名与仓库名一致。

- Tatsukini_N-S_Addon_Manager-C 和 Tatsukini_N-S_Addon_Manager-R
- Tatsukini-Neon-Addon-API 和 Tatsukini-Neon-Addon-API-R

把 NEON_ADDON_REPOS 设为该父目录，NEON_PLAYWRIGHT 设为 playwright-core 包目录，NEON_BROWSER 设为浏览器可执行文件路径。运行 node tests/addon-browser.mjs。

测试使用真实页面、设置子窗口与插件入口文件。拦截 GitHub 请求并返回本地候选代码，临时切换 core.js 中的频道和内置开关，覆盖两个频道的公开及自用配置。测试不修改仓库源码，也不发布新版本。检查取消重试、下载次数、重启、管理接口隔离、热重载注册表、动态着色器、停用、重新启用和卸载。

## 正式同步前

1. R 组件在候选分支验收。Manager-R 0.1.3 候选版的自有代码已统一为 AGPL-3.0-or-later。旧 Stable 1228_01 使用内置管理器和 API-R v1.0.1。
2. 让真实 Stable 构建使用 Stable 频道及对应的文档、发行仓库、许可和文件版本。用独立数据目录在 WebView2 复验从旧版升级、按需下载安装、跨窗口启停与卸载。
3. 仅打包清单允许本频道的插件。12 个官方功能插件通过 Canary 和 Stable API 3 模拟宿主的生命周期测试。六个离线插件按新清单兼容两个频道，旧 Stable API 1 仍不支持。
4. 验证两个频道的真实 GitHub 下载、标签、资产、对应源码与更新器。公开版使用 -ForDistribution，不改变已发布的历史标签。
