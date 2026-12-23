# luci-theme-liquidglass

基于 OpenWrt 25.12 默认皮肤 `luci-theme-bootstrap` 二次设计的 **Liquid Glass iOS + Apple 液态玻璃（Liquid Glass）** 主题，支持自动构建 OpenWrt 25.12+ 原生 `.apk` 安装包（`noarch` 全架构通用）。

## 特性
- **Liquid Glass iOS + Apple 液态玻璃视觉**：极光弥散氛围背景、高饱和毛玻璃卡片（`backdrop-filter: blur(26px) saturate(190%)`）、顶部菲涅尔高光边缘（Specular Rim）、悬浮胶囊顶栏与 Liquid Glass 流光进度条。
- **日夜明暗自适应**：自动监听系统 `prefers-color-scheme: dark` 实时切换日间/夜间玻璃风格，首屏无闪烁；顶栏内置 **自动 / 浅色 / 深色** 一键切换胶囊按钮。
- **全架构通用（`noarch`）**：纯前端与 ucode 模板包，兼容 x86_64、ARM64 等所有运行 OpenWrt 25.12.x 的路由器。

## 自动构建 `.apk`
仓库已内置 GitHub Actions（`.github/workflows/build-apk.yml`）：
1. 推送代码到 `main` 分支或在 **Actions** 页面点击 **Run workflow**，即可自动使用官方 OpenWrt 25.12 SDK 编译出 `luci-theme-liquidglass-*.apk` 并在 Artifacts 中下载。
2. 推送版本标签（例如 `v1.0.0`）时，会自动发布到 **Releases**。

## OpenWrt 25.12.7 安装方法
将编译好的 `luci-theme-liquidglass-*.apk` 上传到软路由 `/tmp/` 后，通过 SSH 执行：
```bash
apk add --allow-untrusted /tmp/luci-theme-liquidglass-*.apk
```
随后在 LuCI 后台进入 **系统 → 系统 → 语言和界面 → 主题** 选择 **Liquid Glass** 并保存应用。

卸载：
```bash
apk del luci-theme-liquidglass
```
