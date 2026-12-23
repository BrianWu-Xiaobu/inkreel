# INKREEL 2.0 · 零点回声

从中文原剧、中文剧本或英文剧本出发，制作一集带英文对白和字幕的短剧预演。制作人可以打开每一步的产物，决定哪些节点需要本人复核，看完首集后再决定是否继续制作。

**[下载离线 Demo](https://github.com/BrianWu-Xiaobu/inkreel/releases/download/v2.0.0-demo.1/INKREEL-2.0-demo.zip)**　·　[版本与校验文件](https://github.com/BrianWu-Xiaobu/inkreel/releases/tag/v2.0.0-demo.1)　·　[从源码运行](#从源码运行)　·　[验收页预览](docs/images/review.png)

![INKREEL 制作工作台。顶部显示制作阶段，中间是六组连续的九宫格分镜，下方可直接预览已生成资产。](docs/images/storyboards.png)

## 第一次体验

下载 ZIP 后解压，用桌面版 **Google Chrome** 打开里面的 HTML。无需登录平台、启动后端或配置 API 密钥。单文件约 365 MiB，已包含模型与影视素材，首次打开请等待页面载入。

推荐从 **中文剧本示例** 开始，保留默认的本人确认项。

1. **看剧本**　打开中英对照，点选英文对白试听候选版本。用「退回修改」指定问题，复核后继续。
2. **看资产**　放大角色三视图，核对场景，再打开任意一张九宫格故事板查看对应的 10 秒视频提示词。「执行详情」说明当前任务，「项目文档」保留分阶段文件、版本和操作记录。
3. **看首集**　播放 60 秒带声预演。可以只制作第 2 集、制作全部，或取消后从「我的作品」继续。确认项可在开工时调整，未勾选的中间节点会自动通过。
4. **看验收**　选择「制作全部」，观察版权认证书和制作声明分别生成。进入整剧验收页后，可以选集、退回片段、检查发行物料，最后点击「本人验收并下载」。

| [上传首页](docs/images/home.png) | [整剧验收](docs/images/review.png) |
| --- | --- |
| ![上传或选择四个内置示例](docs/images/home.png) | ![首集预演、剧名简介、选集和交付文件](docs/images/review.png) |

## 三种输入，共用一条制作流程

| 已有素材 | 进入视觉制作之前 |
| --- | --- |
| 中文原剧视频 | 提取对白和时间码，整理中文剧本，再审核、改编为英文 |
| 中文剧本 | 直接审核中文稿，命中风险标记时先修订并复查，再改编为英文 |
| 英文剧本 | 沿用原稿，直接进入视觉重构 |

英文稿就绪后，共用**视觉重构 → 分镜制作 → 视频生成 → 成片交付**。平台固定采用仿真人方向。剧本与图片一起上传时，以剧本为准，图片作为参考。

## 实际产出与模拟范围

| 入口 | 可以验证什么 | 输出边界 |
| --- | --- | --- |
| 《零点回声》三种示例 | 分流、可选必审、局部返修、逐集或批量推进、整剧验收 | 12 集进度为流程模拟，各集共用同一份 60 秒分镜预演。ZIP 只包含一份视频，另有字幕、音轨、剧本、六组故事板、提示词和演示文件 |
| 《烬海龙誓》混合素材 | 已有资产匹配、原片播放、缺件阻断 | 只有第 1 集有视频，其余 29 集为规划，无法整剧验收。可上传[配套中文稿](examples/烬海龙誓-第01集-弃盟-上传测试.txt)验证匹配 |
| 上传自己的素材 | 本机转写、翻译、视觉分析、构图、试读和 WebM 合成 | 支持 TXT、MD、SRT、图片及浏览器可解码的视频。视频取首个文件前 60 秒，生成六个构图镜头，试读取部分对白。未接入正式仿真人渲染和全剧批量生成 |

示例中的 Skill 执行、自动审核和局部返修使用预设状态。选版与改名会更新工作稿和记录，预置视频不会随之重录。新稿的风险检查只覆盖显式标记，转写和翻译可能出现专名与语义偏差。两份 PDF 均为未签发样本。

**数据保存在当前浏览器。** 工作台通过 IndexedDB 保存项目、上传文件和预演。请保留原始素材并及时下载产物。切换浏览器、使用无痕窗口、清除站点数据或更换访问地址，都可能看不到原项目。单文件版与本地 HTTP 版的进度分开保存。

## 从源码运行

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

### 代码导航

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

模型及运行时来源见 [NOTICE](studio/NOTICE.txt)。第三方依赖许可见 [Transformers.js](studio/Transformers-LICENSE)、[ONNX Runtime](studio/ONNX-LICENSE)、[WebM Muxer](studio/WebM-LICENSE) 和 [JSZip](studio/jszip-license.txt)。
