<img align="left" width="96" src="icons/icon128.png" alt="学习通深色模式图标">

## 学习通深色模式

[![Version 1.1.2](https://img.shields.io/badge/Version-1.1.2-D87038?style=flat-square)](manifest.json)
[![Google Chrome](https://img.shields.io/badge/Browser-Chrome-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](#安装)
[![Microsoft Edge](https://img.shields.io/badge/Browser-Edge-009C92?style=flat-square)](#安装)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-8969CA?style=flat-square)](manifest.json)
[![Language zh_CN](https://img.shields.io/badge/Language-zh__CN-D84A4A?style=flat-square)](#使用)
[![License MIT](https://img.shields.io/badge/License-MIT-3DA638?style=flat-square)](LICENSE)

为学习通网页版提供深色主题。打开课程自动生效，拖动滑块即可预览亮度和对比度。

<br clear="left">

**[下载 v1.1.2 安装包](https://github.com/NsATHUV/chaoxing-dark-mode/releases/download/v1.1.2/chaoxing-dark-mode-v1.1.2.zip)** · [效果预览](#效果预览) · [安装](#安装) · [使用](#使用) · [隐私说明](PRIVACY.md) · [反馈问题](https://github.com/NsATHUV/chaoxing-dark-mode/issues) · [爱发电](https://ifdian.net/a/NSATSAIWhisper)

由 NsATS 独立开发，与超星无官方关联。

## 效果预览

[![学习通首页，展示深色导航和常用应用](docs/dark-mode-01.png)](docs/dark-mode-01.png)

| 课程目录 | 章节测验 |
| :---: | :---: |
| [![课程目录与学习任务](docs/dark-mode-02.png)](docs/dark-mode-02.png) | [![章节测验题目与选项](docs/dark-mode-03.png)](docs/dark-mode-03.png) |

## 安装

[版本记录](https://github.com/NsATHUV/chaoxing-dark-mode/releases) · [下载开发版源码](https://github.com/NsATHUV/chaoxing-dark-mode/archive/refs/heads/main.zip)

1. [下载扩展 ZIP](https://github.com/NsATHUV/chaoxing-dark-mode/releases/download/v1.1.2/chaoxing-dark-mode-v1.1.2.zip) 并解压到固定位置。安装后请保留该文件夹。
2. 在地址栏输入 `chrome://extensions/`（Chrome）或 `edge://extensions/`（Edge）。
3. 开启**开发者模式**，点击**加载已解压的扩展程序**或**加载解压缩的扩展**，选择能直接看到 `manifest.json` 的文件夹。
4. 打开[学习通](https://i.chaoxing.com/)。如果页面已经打开，刷新一次即可。

## 使用

点击浏览器工具栏中的月亮图标，选择预设，或拖动滑块微调。当前页面会实时预览，松开滑块后自动保存。

| 预设 | 亮度 | 对比度 | 适用场景 |
| :--- | ---: | ---: | :--- |
| 夜读 | 85% | 95% | 熄灯后阅读长篇资料 |
| 标准 | 100% | 100% | 日常看课、做题 |
| 高对比 | 105% | 115% | 区分浅色文字和背景 |

选择预设会开启深色模式。需要查看页面原色时，关闭总开关即可。**恢复默认设置**会重新开启深色模式，并将两项数值恢复至 100%。

每个版本首次打开弹窗时，**更新日志**会自动展开一次。之后点击弹窗右下角的**更新日志**即可查看本次和以往版本的变化。

## 常见问题

**为什么课程里有些区域仍然是白色？**

扩展会处理支持域名下的页面和内嵌课程框架。浏览器内置 PDF 阅读器和其他域名的嵌入内容可能保留原色。少数页面加载跨域样式时可能短暂显示浅色。

**为什么图片或二维码颜色异常？**

扩展优先使用 Dark Reader 逐元素配色，尽量保留图片和视频原色。页面背景仍过亮时，扩展会切换到兼容滤镜，部分媒体可能反色。扫码时可临时关闭总开关，同时检查其他深色扩展是否也在处理当前站点。

**如何反馈显示问题？**

请在 [Issues](https://github.com/NsATHUV/chaoxing-dark-mode/issues) 中注明浏览器版本、页面类型、使用的预设和复现步骤。附图前请遮盖姓名、头像、学校、学号、成绩等信息。

## 权限与隐私

| 权限 | 用途 |
| :--- | :--- |
| `storage` | 保存开关、亮度和对比度。优先使用浏览器同步存储，未提供同步接口时使用本地存储。 |
| `*://*.chaoxing.com/*` | 为学习通页面和课程框架配色，读取相关样式和图片。 |
| `*://*.xuexi365.com/*` | 适配该域下的课程页面与框架，读取相关样式和图片。 |

配色在浏览器内完成。为减少加载时的白屏闪烁，扩展也会在网页本地存储中缓存上述偏好。详见[隐私说明](PRIVACY.md)。

## 支持开发

[![爱发电支持 NsATS](https://img.shields.io/badge/%E7%88%B1%E5%8F%91%E7%94%B5-%E6%94%AF%E6%8C%81_NsATS-946CE6?style=flat-square)](https://ifdian.net/a/NSATSAIWhisper)

如果这个扩展让你夜里看课更舒服，欢迎[请我喝杯咖啡](https://ifdian.net/a/NSATSAIWhisper)。赞助完全自愿，所有功能免费。

<details>
<summary><strong>开发、测试与打包</strong></summary>

| 文件 | 作用 |
| :--- | :--- |
| [manifest.json](manifest.json) | 声明扩展权限、注入范围和入口 |
| [content/content.js](content/content.js) | 在文档开始加载时应用主题，处理实时预览和兼容滤镜 |
| [popup/](popup/) | 设置面板、预设和赞助入口 |
| [background.js](background.js) | 通过 Service Worker 请求配色所需的跨域资源 |
| [vendor/](vendor/) | 内置 Dark Reader 和第三方许可 |
| [tools/](tools/) | 模拟测试和图标生成脚本 |

- 在仓库根目录运行 `node tools/test.cjs`，检查实时预览、保存、开关和重置逻辑。
- 修改代码后，在浏览器扩展管理页重新加载扩展，再刷新学习通页面。
- 如需重新生成图标，安装 Pillow 后运行 `python tools/make_icons.py`。
- 打包时将 `manifest.json` 直接放在 ZIP 根目录。

</details>

## 开源许可

本项目使用 [MIT 许可证](LICENSE)。内置 [Dark Reader](https://github.com/darkreader/darkreader) 4.9.135，版权归 Dark Reader Ltd. 所有。参见[第三方许可](vendor/DARKREADER-LICENSE.txt)和[本地修改说明](THIRD_PARTY_NOTICES.md)。
