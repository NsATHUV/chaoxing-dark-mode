# 学习通深色模式

![学习通深色模式](docs/promo.png)

由 NsATS 开发，与超星无官方关联。 · [隐私说明](PRIVACY.md) · [反馈问题](https://github.com/NsATHUV/chaoxing-dark-mode/issues) · [爱发电](https://ifdian.net/a/NSATSAIWhisper)

一个面向 **Microsoft Edge / Chrome** 的 Manifest V3 扩展，为 `i.chaoxing.com` 以及学习通各子域页面自动启用深色模式。

## 功能

- **自动生效**：打开或刷新学习通页面即进入深色模式，无需每次点击。
- **覆盖课程 iframe**：内容脚本会注入所有 `chaoxing.com` 子框架，课程内容、资料、作业页面一起变暗。
- **图片不反色**：默认使用逐元素配色引擎，照片、视频、二维码等媒体尽量保持原始颜色。
- **亮度 / 对比度调节**：在扩展弹窗中实时调整，设置自动保存。
- **自动兼容**：如果某个页面使用跨域样式，智能引擎无法完整取色，会自动切换为滤镜模式，避免出现“半白半黑”。
- **一键开关 / 恢复默认**：临时需要原色页面时可立即关闭。

## 安装（Edge）

1. [下载源码 ZIP](https://github.com/NsATHUV/chaoxing-dark-mode/archive/refs/heads/main.zip)，解压 到一个**固定目录**（以后不要删除或移动）。
2. 在 Edge 地址栏打开 `edge://extensions/`。
3. 打开左下角（或右侧）的 **开发人员模式**。
4. 点击 **加载解压缩的扩展**，选择解压后的文件夹（里面应直接看到 `manifest.json`）。
5. 打开或刷新 `https://i.chaoxing.com/`，页面应自动变暗。

> Chrome 的操作相同，地址为 `chrome://extensions/`。

安装后，点击工具栏中的月亮图标即可打开设置面板。

## 使用

- 夜读、标准、高对比预设会自动开启深色模式。
- 如果这个扩展让你夜里看课更舒服，欢迎[在爱发电支持 NsATS](https://ifdian.net/a/NSATSAIWhisper)。赞助完全自愿，所有功能免费。
- 在项目根目录执行 node tools/test.cjs 运行模拟测试。

- **总开关**：关闭后当前所有学习通页面恢复原色；重新打开后立即生效。
- **亮度 / 对比度**：拖动滑块实时预览，松开后自动保存。
- **恢复默认设置**：亮度、对比度回到 100%。
- 设置通过浏览器账号同步（`chrome.storage.sync`）；未提供 sync 接口时使用 local，保存失败会在弹窗提示。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `storage` | 保存开关、亮度、对比度设置 |
| `*://*.chaoxing.com/*` | 只在学习通域名下注入深色样式 |
| `*://*.xuexi365.com/*` | 读取学习通 CDN 上的样式和图片用于生成配色，并适配此域下的课程框架及页面 |
| 后台 Service Worker | 读取当前页面自身的 CSS / 图片资源用于生成配色，不上传任何数据 |

扩展不会收集、上传或出售任何浏览数据，也不包含统计代码。

## 工作原理

- 使用内置的 **Dark Reader 4.9.135** 引擎（MIT 协议）逐元素分析页面颜色，生成深色主题。
- 内容脚本以 `document_start` + `all_frames` 注入，因此主页面和课程 iframe 都会处理。
- 若页面背景在智能渲染后仍然过亮，自动回退到 CSS 反色滤镜；滤镜只作用于 `body` 的直接子元素，从而也能覆盖 iframe 内容。
- 后台 Service Worker 处理 Dark Reader 的跨域资源请求，避免内容脚本受页面 CORS 限制。

## 已知限制

- PDF 阅读器、浏览器内置页面，以及 `chaoxing.com` 之外的跨域嵌入内容，可能仍保持浅色。
- 自动兼容模式使用反色滤镜，颜色不如智能模式精确；个别页面（例如登录页二维码）可能出现反色，扫码时可临时关闭扩展。
- 如果同时启用其他深色模式扩展，可能出现重复叠加；请只保留一个。
- 页面刚打开后的 1–2 秒内，极少数使用跨域 CSS 的页面可能先显示浅色，然后自动切换为深色。

## 目录结构

```text
chaoxing-dark-mode/
├─ manifest.json
├─ background.js
├─ content/content.js
├─ popup/popup.html
├─ popup/popup.css
├─ popup/popup.js
├─ icons/icon16.png ... icon128.png
├─ vendor/darkreader.js
├─ vendor/DARKREADER-LICENSE.txt
├─ tools/make_icons.py
├─ README.md
├─ THIRD_PARTY_NOTICES.md
└─ LICENSE
```

## 开发与打包

- 修改代码后，在 `edge://extensions/` 点击扩展卡片上的 **重新加载**，再刷新学习通页面。
- 图标由 `tools/make_icons.py` 生成（需要 Pillow）。
- 打包时确保 `manifest.json` 位于 ZIP 根目录。

## 第三方组件

Dark Reader 4.9.135，MIT License，版权归 Dark Reader Ltd. 所有。完整许可见 `vendor/DARKREADER-LICENSE.txt`，修改说明见 `THIRD_PARTY_NOTICES.md`。

