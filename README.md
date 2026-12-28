<div align="center">

<img src="studio/art/614ae84a2b17601b.png" alt="INKREEL 标志" width="210">

# INKREEL · 英文短剧预演工作台

**先看一分钟的首集预演，再决定整部短剧怎么拍。**

从中文原剧或中英文剧本开始，核对英文对白、审看角色与分镜、试听台词。制作人可以指定哪些环节必须亲自确认，也能把有问题的片段退回修改。

![版本](https://img.shields.io/badge/版本-2.0_Demo-7156BB)
![面向](https://img.shields.io/badge/面向-短剧制作人-2759A8)
![运行](https://img.shields.io/badge/运行-本机推理-227467)
![浏览器](https://img.shields.io/badge/浏览器-Chrome-49576D)

[下载离线 Demo](https://github.com/BrianWu-Xiaobu/inkreel/releases/download/v2.0.0-demo.1/INKREEL-2.0-demo.zip) · [快速开始](#start) · [制作流程](#workflow) · [演示范围](#limits) · [从源码运行](#dev) · [常见问题](#faq)

</div>

---

## ✨ 这是什么

假设你要把一部中文短剧改编成英文版。译文读起来通顺，但演员能在镜头切换前说完吗？同一角色在相邻镜头里的造型是否一致？这些问题都可以在制作整剧之前先检查一遍。

INKREEL 把剧本、角色设定、分镜和预演放进同一个项目。以内置短剧《零点回声》为例，首集分成六段，每段 10 秒。点开一组故事板，就能对照九格画面和对应的视频提示词。

[![《零点回声》首集的六组故事板，每组对应 10 秒画面。制作人可以退回修改或通过并制作首集。](docs/images/storyboards.png)](docs/images/storyboards.png)

<a id="start"></a>

## 🚀 快速开始

**只想体验产品，下载离线包即可。** 不需要平台账号、后端服务或 API 密钥。开发者也可以直接[从源码启动](#dev)。

1. 从 [Releases](https://github.com/BrianWu-Xiaobu/inkreel/releases/tag/v2.0.0-demo.1) 下载 `INKREEL-2.0-demo.zip`，约 224 MiB。同页提供 `SHA256SUMS.txt` 用于核对下载文件。
2. 解压，用桌面版 **Google Chrome** 打开其中的 HTML 文件。单文件约 365 MiB，包含模型与示例媒体，首次打开请等待加载。
3. 选择「中文剧本示例」，保留默认的本人确认项。打开中英对照，点选英文对白试听，再依次确认角色和分镜。
4. 播放 60 秒首集预演。选择「制作全部」可体验整剧验收，也可以先退出，之后从「我的作品」继续。

| [选择示例或上传素材](docs/images/home.png) | [预览首集与核对交付物](docs/images/review.png) |
| :---: | :---: |
| [![上传首页，提供原剧、两种剧本和混合素材入口](docs/images/home.png)](docs/images/home.png) | [![整剧验收页，包含视频、集数、交付文件与退回入口](docs/images/review.png)](docs/images/review.png) |

<a id="workflow"></a>

## 🧭 从原稿到首集预演

| 起点 | 先处理什么 | 制作人重点核对什么 |
| --- | --- | --- |
| 中文原剧视频 | 提取对白与时间码，整理中文剧本，再改编成英文 | 台词有没有漏听，说话人和时间点是否正确 |
| 中文剧本 | 审阅原稿，处理标记的问题，再生成英文稿 | 人名、称谓和关键情节是否前后一致 |
| 英文剧本 | 沿用原稿，直接进入视觉重构 | 角色外形、环境和道具是否符合剧本 |

英文稿确定后，三条路径都进入视觉重构、分镜制作、首集预演和交付。剧本与图片一起上传时，以剧本为准，图片作为视觉参考。

**每个环节都可以回看。** 在「执行详情」查看当前任务，在「项目文档」核对阶段文件与版本记录。开工时可指定必须本人确认的中间节点，其余节点自动推进。

### 试一次退回与验收

在《零点回声》的验收页选择一集，标出需要修改的片段，退回后再复核。确认问题已经处理，再点击「本人验收并下载」。要检查素材缺失时会发生什么，可改用「混合素材」示例，或上传[配套中文稿](examples/烬海龙誓-第01集-弃盟-上传测试.txt)。

<a id="limits"></a>

## 🔍 演示范围与实际输出

| 入口 | 可以体验 | 输出边界 |
| --- | --- | --- |
| 《零点回声》 | 三种输入、分镜复核、退回修改、逐集推进和整剧验收 | 12 集进度为模拟，各集共用一份 60 秒预演。交付 ZIP 包含一份视频及配套字幕、音轨、剧本、六组故事板和提示词。 |
| 《烬海龙誓》 | 匹配已有素材、播放原片、检查缺失剧集 | 只有第 1 集有视频，其余 29 集为规划，无法通过整剧验收。 |
| 自己上传的素材 | 本机转写、翻译、视觉分析、构图、对白试读和 WebM 合成 | 首个视频取前 60 秒，生成六个构图镜头，试读部分对白。尚未接入正式仿真人渲染和整剧批量生成。 |

示例的 Skill 执行、自动审核和局部返修采用预设状态。风险检查仅覆盖显式标记，专名和语义仍需人工复核。版权认证书和制作声明均为未签发的 PDF 样本。

## 🔒 本地数据

工作台用 IndexedDB 在当前浏览器保存项目、上传文件和预演。单文件版与本地 HTTP 版的进度分开保存。请保留原始素材，及时下载交付物。

<a id="faq"></a>

## ❓ 常见问题

**换了英文台词，为什么预演声音没变？**

内置示例使用预录视频。切换选版或改名会更新工作稿和操作记录，预录视频的音轨保持原样。

**自己上传的素材支持哪些格式？**

支持 TXT、MD、SRT、图片和浏览器能解码的视频。要验证本机处理结果，请使用自己的素材，并按上表的输出范围检查。

**重新打开后，项目去哪了？**

先回到原来的浏览器、用户配置和访问地址，再打开「我的作品」。无痕窗口关闭、清除站点数据或更换访问方式都可能使原项目无法读取。

<a id="dev"></a>

## 🛠️ 从源码运行

仓库已包含模型分片、运行时和示例资源。预览前端只需要 Python 3。

```sh
git clone https://github.com/BrianWu-Xiaobu/inkreel.git
cd inkreel
python3 -m http.server 8217 --bind 127.0.0.1 --directory studio
```

打开 [http://127.0.0.1:8217](http://127.0.0.1:8217)。开发时通过 HTTP 加载 Worker 和模型分片。若要直接双击打开，请使用下面生成的单文件。

### 打包与测试

使用 Node.js 22 或更高版本。打包脚本只使用 Node.js 内置模块。

```sh
node scripts/bundle.cjs
```

输出位于 `build/INKREEL-2.0-零点回声-本地演示.html`。修改界面后重新运行打包命令即可。

自动化测试需要已安装的 Google Chrome。首次安装 Playwright 依赖后，测试会重新打包，并在浏览器断网状态下运行。

```sh
npm ci
npm test
```

测试覆盖三种示例分流、取消分镜必审、首集播放、刷新后续办、退回失败阻断、重新确认、下载及窄屏缺件检查。测试会缩短示例计时，不改变生成的 HTML。

## 📁 代码导航

| 位置 | 用途 |
| --- | --- |
| [studio/studio.js](studio/studio.js) | 节点定义、分流、本人确认、逐集推进与进度保存 |
| [studio/views.js](studio/views.js) · [studio/studio.css](studio/studio.css) | 页面、分镜、文档生成状态、验收页与响应式布局 |
| [studio/actions.js](studio/actions.js) | 预览、试听、返修、版本记录、PDF 与 ZIP 导出 |
| [studio/engine.js](studio/engine.js) · [studio/worker.js](studio/worker.js) | IndexedDB、模型按需加载、浏览器内推理 |
| [studio/production.js](studio/production.js) | 原片处理、文本改编、视觉分析、分镜与预演合成 |
| [studio/models.js](studio/models.js) · [studio/models/](studio/models/) | 模型与运行时分片清单及二进制文件 |
| [scripts/](scripts/) | 单文件打包、浏览器测试与可选的示例视频制作脚本 |

`scripts/animatic.py` 使用 macOS 的 Samantha 和 Daniel 音色及 FFmpeg 重新生成首集预演、音轨与字幕。日常开发无需运行。运行前请确认要替换仓库中的示例媒体。

## 📄 来源与许可

模型及运行时来源见 [NOTICE](studio/NOTICE.txt)。第三方依赖许可见 [Transformers.js](studio/Transformers-LICENSE)、[ONNX Runtime](studio/ONNX-LICENSE)、[WebM Muxer](studio/WebM-LICENSE) 和 [JSZip](studio/jszip-license.txt)。
