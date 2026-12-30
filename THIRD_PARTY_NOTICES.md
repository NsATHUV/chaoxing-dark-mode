# 第三方组件说明

## Dark Reader

- 组件：`vendor/darkreader.js`
- 版本：4.9.135
- 项目主页：https://darkreader.org/
- 源代码：https://github.com/darkreader/darkreader
- 许可证：MIT License
- 版权：Copyright (c) 2026 Dark Reader Ltd.

完整许可证文本保存在 `vendor/DARKREADER-LICENSE.txt`。

### 本地修改

为适配浏览器 Manifest V3 内容脚本的安全策略，对 `vendor/darkreader.js` 做了一处构建级调整：

- 移除了 Dark Reader 向页面注入内联 `darkreader--proxy` 脚本的代码块。MV3 内容脚本的内联脚本会被扩展 CSP 拦截，该脚本无法执行且会在控制台反复报错；移除后主题生成算法不变，只是不再尝试注入该代理。

除此之外未修改 Dark Reader 的配色、图像分析和主题生成逻辑。

## 项目自身

本项目其余代码以 MIT License 发布，详见根目录 `LICENSE`。
