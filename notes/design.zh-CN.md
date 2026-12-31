# 一张练习图为什么要能读回来

一个很具体的场景决定了这个项目的形态。家人想学发照片，最犹豫的是最后那个「发送」。讲解到这里就停，下一次仍要有人在旁边。练习里应该允许人把最后一步也走完，再关掉提示独立走一遍。

## 已有办法给了哪些启发

查阅时间为 2026 年 12 月。以下比较来自公开说明与研究，未对这些产品逐一做上手评测。

| 公开依据 | 已经能做的事 | 放心点采用的做法 |
| --- | --- | --- |
| [上海市民政局关于手机仿真教学的报道](https://mzj.sh.gov.cn/lnb-xw/20221121/3c04c1628e2444f79f8cde0fefce1f69.html)、[Teach Your Parents Smartphone](https://github.com/Pankajtanwarbanna/teach-your-parents-smartphone) | 预制场景、分步提示和重复模拟都有先例 | 分在家和出门两组，在八个模拟场景里体验最后一步，家人可以换成自己手机上的画面 |
| [银龄指尖](https://github.com/KratosLee-6/yinling-zhijian)、[爸妈说明书的项目介绍](https://forum.trae.cn/t/topic/70181) | 大字图解、语音、截图标注、点对进入下一步，已有不少探索 | 放大细节和原画面分开，关掉提示后，正确位置不再印在练习画面上 |
| [Show Me Once](https://devpost.com/software/show-me-once)、[GuideYou](https://guideyou.io/landing/) | 演示录屏生成分步指导、截图亮点、家庭协作和反馈 | 用一张可以检查的图片传递内容，无需把截图交给项目服务器。收图人可以把修订过的图再发给家人 |
| [Presentation Builder](https://github.com/fatbaby-eng/presentation-builder)、[draw.io 的 PNG 内嵌数据说明](https://www.drawio.com/blog/xml-in-png) | 截图热点、可带走的离线文档、能重新编辑的图片都已有成熟用途 | 练习数据印在可见点阵中，重新编码为 JPEG 后仍有机会读回。图中没有第二份未遮挡截图 |
| [Synapse 的论文摘要](https://arxiv.org/abs/2209.09596) | 作者报告了一项 18 名 60 岁以上参与者的比较研究，在该场景中交互与试错支持比视频更有帮助 | 允许出错、解释部分相邻按钮、重练没把握的几步。那项研究的结果不能算作本产品的用户验证 |
| [松山区社区教学活动记录](https://www.ssq.gov.cn/xwgg/zhxx/202611/t20261109_2844302.html)、[Generations on Line](https://www.generationsonline.org/) | 社区课和家庭辅导中，字号、视频通话、照片等任务和学习者亲手练习都有实际场景 | 一张 A4 纸放四个入口，志愿者少做准备。首访仍需联网，现场也可带离线包 |

没有把任何单项功能当作首创。这里最值得验证的是一条完整路径，制作者在自己的浏览器完成遮挡，收图人即使不打开网页也有图解，导入同一张图就能练，随后还可以去掉提示、只重练卡住的地方。

## v1.4 里，怎样让一份练习在家里和课堂上都好用

一个人只有一部手机时，很难扫描自己屏幕上的码。为此，家庭课单既能发链接，也能存成一张图片。收到图的人用「打开练习图」选择它就能看到课程列表。四码练习单也能这样打开。程序只匹配内置课程，始终在当前应用里显示，不访问图片提供的地址。二维码的匹配范围见[格式说明](format.md)。

以下是 2026 年 12 月 31 日查阅的项目和文档。星标用来筛选值得研究的项目。取舍主要看长辈能否独立完成、离线是否可用、会不会把家庭信息带出页面。下面的设计是本项目的实现，没有移植示例应用或接入它们的服务。

| 参考项目与具体做法 | 放心点采用的部分 | 需要保留的边界 |
| --- | --- | --- |
| [developer-roadmap](https://github.com/nilbuild/developer-roadmap) 的[学习路径和进度](https://roadmap.sh/teams) | 一条从拍照到发给家人的路径。课单按顺序记住每一项，可以中途继续 | 一次最多四项，刷新清空进度。不给家人建账号或远程看板 |
| [Anki](https://github.com/ankitects/anki) 的[自选复习](https://docs.ankiweb.net/manual/filtered-decks)和[自评](https://docs.ankiweb.net/manual/studying) | 自己勾选想再练的内容，生成一段可以发给家人的回信。防骗情景允许只重练犹豫过的题 | 勾选项、答题经过和回信不会进入分享链接，应用不代发消息 |
| [Slidev](https://github.com/slidevjs/slidev) 的[演讲者视图](https://sli.dev/guide/ui#presenter-mode) | 课堂先显示问题，等大家指过位置再点开答案。用同一课单生成课后练习码 | 投影只给出内置的虚构画面，讲解不会写入学员的练习进度 |
| [PhotoSwipe](https://github.com/dimsemenov/PhotoSwipe) 的[双击放大](https://photoswipe.com/click-and-tap-actions/)和 [use-gesture](https://github.com/pmndrs/use-gesture) 的[动作阈值](https://use-gesture.netlify.app/docs/options/) | 分开练长按、横向滑动、拖动和放大，先看分解动作，再自己试 | 保留单击按钮与键盘入口。遵循 W3C 关于[复杂手势](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html)和[拖动](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)的替代操作建议 |
| [Cropper.js](https://github.com/fengyuanchen/cropperjs) 的[选区操作](https://fengyuanchen.github.io/cropperjs/api/cropper-selection.html) | 拖框、点两个对角、键盘和边界微调都能裁剪同一张图 | 同步移动遮挡和点击位置，移出裁剪框的点击点须重新标注，旧画面可能仍在撤销记录内 |

### 视觉与可读性

首页把最常做的图上点按放在最前面。「在家练」用蓝色沙发和客厅，「出门练」用公园、向日葵和公交车。窄屏客厅单独构图，给大字和两个主按钮留空。四个新入口在同一行，保留文字与图形。课单按纸张的阅读顺序排列，课堂采用深绿底衬托明亮的手机画面。提醒单按 A4 的实际尺寸留白，关闭背景打印也能识别标题、正文和二维码。

### 还要观察什么

让收图的人在一部手机上独立打开邀请图，记录最先去找哪个按钮。请志愿者在教室最后一排读出问题并指出示范位置。再观察只用一根手指和开启系统大字的参与者能否完成同样的任务。浏览器模拟和自动扫描不能代替这些实际访谈与观察。

[防骗练习的依据](safety.md) · [自动化验证与材料扫描](testing.md)

## v1.3 里，怎样让两个人看到同一步

选功能时，先看它能否少一次来回解释。比如家人卡在「12 路坐哪个方向」，只给演示首页，接电话的人还得猜卡在哪一屏。现在可以把第 3 步的公开链接复制出去，打开就停在「开往公园」。这条路只收录已知的模拟场景，私人练习只生成不带原文的求助句。

| 参考项目与原始资料 | 借鉴的具体做法 | 在放心点里的取舍 |
| --- | --- | --- |
| [Excalidraw](https://github.com/excalidraw/excalidraw) | 本地优先，可恢复编辑，图片便于传递 | 截图仅在当前页面处理。撤销历史最多 32 次编辑，另限制引用过的图像数量。离开制作页就清空这段历史。 |
| [ShareX 的区域工具](https://github.com/ShareX/sharex.github.io/blob/master/docs/region-capture.md) | 区域标记、编号和图像处理 | 用一个位置、一句提示教一步。相同尺寸的截图能复用遮挡，确认前列出受影响步骤，重复的像素框只画一次。 |
| [PowerToys ZoomIt](https://learn.microsoft.com/en-us/windows/powertoys/zoomit) 和 [OpenSeadragon 的坐标示例](https://openseadragon.github.io/examples/viewport-coordinates/) | 放大细节，在视图和原图之间转换坐标 | 大图可以直接点。点按先换算成原图位置，再用同一套规则判断。放大本身不计为做错。 |
| [reveal.js 的页码链接](https://revealjs.com/config/)和[纸张导出](https://revealjs.com/pdf-export/) | 链接定位到具体一页，打印时按页组织 | 演示链接可停在具体一步。内置指南每项一页，二维码和超链接都进入对应语言的完整练习。私人纸张不带公开链接。 |
| [Moodle 的练习反馈](https://docs.moodle.org/en/Question_behaviours) | 学习者可以在下一次尝试前看到反馈 | 对点到语音通话、反方向车站等常见情况给一句具体说明。做完推荐同组下一项，不自动开始。 |

**出门练的范围。** 从查天气到查公交，再到拍照和收藏，四件事可以讲成一次公园出行。位置、站名、天气和照片都来自示例画面。网页不调用定位或摄像头。真实手机上的应用、预报和车次可能不同。两组各记一个中途位置，刷新后重来，教室里换人时不会继承上一人的进度。

**第一次打开。** 把选择限制在四张票上，另一组用明确的文字切换。手机上保留两列，横屏时把近景和操作按钮放在同一侧。为桌面启动提供两种大小的常规图标和独立的可裁切图标，快捷入口不依赖个人数据。参考 [Web App Manifest](https://web.dev/learn/pwa/web-app-manifest/)、[自适应图标](https://web.dev/articles/maskable-icon)和[快捷入口](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/shortcuts)。

这些是设计选择。浏览器测试能证明点按、链接和纸张的对应关系，真实家庭能否少问一次、是否更愿意独立尝试，还需要和使用者一起观察。

## v1.2 里，从看懂到愿意自己点

一个典型的分歧是家人问「我看见加号了，你再慢一点」，教的人却已经讲到选照片。演示需要能随时停住、回到刚才那步。练完如果只剩最后两步没把握，下一轮也该能直接从这两步开始。这是本版的设计假设，尚需和实际使用者一起验证。

| 参考 | 适合家庭练习的做法 | 怎样检查 |
| --- | --- | --- |
| [Driver.js](https://github.com/nilbuild/driver.js) 的分步聚焦，[Screenity](https://github.com/alyssaxuu/screenity) 对光标和局部的强调 | 保留全屏位置，再用放大窗显示按键。靠近边缘时按实际坐标放圈。 | 在 320 像素宽的窗口看「＋」与表情按钮是否仍能分辨。 |
| [W3C 的轮播交互建议](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) | 一遍播完即停。可慢放、暂停或直接选步骤。减少动态效果时默认暂停，切到后台也暂停。 | 从第二步进入演示，跳到末步，再回到原练习。核对进度和提示状态。 |
| [Anki 的筛选复习](https://docs.ankiweb.net/manual/filtered-decks) | 点错、放大或请求帮助后，先勾选这些步骤。使用者可改选，复习图只取所选画面。 | 先选第四步再选第二步，收图人应只看到第二、第四步，原任务仍有四步。 |
| [ScreenToGif](https://github.com/NickeManarin/ScreenToGif) 的动图分享，[gifenc](https://github.com/mattdesl/gifenc) 的浏览器编码 | 直接从遮挡后的步骤生成全景和特写两帧，发到能播放 GIF 的聊天工具。保留 PNG 用于练习。 | 断网导出，在动图里检查每一个隐私遮挡。把 GIF 交给读图页，应看到索取 PNG 的说明。 |

这几个参考解决的是不同问题。长辈不用学习时间轴，不必安装录屏扩展，也无需建立长期学习档案。播放进度和练习进度分开，复习只使用当前一轮的记录。自制内容不进入链接。分享前仍需核对文字、截图和放大的细节。

## 为什么不把私人图片塞进链接

为了让链接简短、二维码容易检查，内置课只用固定路径。自制图的码只指向读图页，底部点阵只保存图上也能看到的文字、画面尺寸和位置。没有上传、取件码、长期保存或账号恢复。代价是收图人需要保存和选择一次整图。如果聊天软件压缩到无法识别，只能看图或补发原图。

导出前把遮挡以不透明像素写入，再生成两处画面。这个过程不会自动判断哪个名字、地点或聊天内容需要遮挡。收到未遮挡的原图后再画遮挡发出去，不能收回此前已经发出的副本。项目也不会要求用户提交自己家人的截图来排错。

## 第一次试用，观察什么

下列是小规模试验方案，没有把目标写成已经取得的效果。

1. 找 6 到 10 对愿意尝试的家庭成员。先发「发一张照片」直达链接，观察长辈能否独立点完最后一步，是否担心真的会发送。
2. 请讲解者用虚构示例改一张练习图，自己发给家人。记录保存、找回、导入、练习中第一个需要求助的地方。分开记录微信内置浏览器、Safari、Chrome 等环境。
3. 隔天请学习者关掉提示再练一次。对比有无提示时能否完成，额外询问是否愿意教朋友一件事。无需发来屏幕、录音或家庭聊天记录。
4. 找一次社区课，让志愿者先核对网址，再把练习单交给参与者。若网络不可用，切换离线工具。记录准备时间和独立完成的人数。
5. 在获得明确同意后，仅汇总人数、设备类型、哪个步骤卡住及原图是否可恢复。不能从 GitHub Star、下载量或短视频播放量推出完成率。

如果多数人需要他人代为导入，先简化入口。如果能导入却总找不到同一处按钮，先修图解和触控范围。如果关掉提示仍能独立完成，且有人主动把第二张练习图发给家人，再增加更多场景。

## 怎样把它介绍给别人

- 家庭群先发一张无私人信息的示例，附一句「你试着把向日葵发给小林，这里不会真的发出去。」直接给练习链接，收图人无需了解 GitHub。
- 志愿者可以分享练习单、打印版和离线包。请先向参与者说明二维码会去哪里，不鼓励扫来历不明的码。
- 开发者可以从一张示例 PNG 入手，试试转换为 JPEG 后再读取。欢迎报告浏览器版本、重编码方式、图片尺寸和能否导入，用虚构内容复现。

触控范围参考 [W3C 对较大点击目标的解释](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)。朗读仅选择浏览器报告为[本地服务的声音](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService)。文件分享取决于[系统分享接口](https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API)，因此也提供下载、长按图片和复制用法。
