# 放心点 · TapPostcard

**把手机截图做成一张能练的图。** 家人收到就能看，想自己试一遍，打开这张图就能点。就算点了「发送」，也不会真的发出照片。

**[现在试发一张照片](https://a842869143-source.github.io/tap-postcard/#zh/photo)**　[用自己的截图做一张](https://a842869143-source.github.io/tap-postcard/#zh/create)　[打开收到的图](https://a842869143-source.github.io/tap-postcard/#zh/open)　[离线单文件](https://github.com/a842869143-source/tap-postcard/releases/latest/download/TapPostcard.html)　[English](README.en.md)

[![一张图如何变成手机练习。选中收到的图片，试着点加号、相册、向日葵和发送，最后关掉提示再来一次。](media/demo-zh.gif)](https://a842869143-source.github.io/tap-postcard/#zh/photo)

## 想教家人一件小事

如果刚才电话里说了三次「点右边那个加号」，下次可以把练习直接发过去。

| 想练什么 | 可以直接发给家人的链接 | 可保存的整张图 |
| --- | --- | --- |
| 给家人发照片 | [选一张向日葵，试着点发送](https://a842869143-source.github.io/tap-postcard/#zh/photo) | [发照片 · 4 步](examples/zh/photo.png) |
| 打视频电话 | [区分视频和语音](https://a842869143-source.github.io/tap-postcard/#zh/call) | [视频通话 · 3 步](examples/zh/call.png) |
| 把字调大 | [看看大一号的字](https://a842869143-source.github.io/tap-postcard/#zh/type) | [字体 · 4 步](examples/zh/type.png) |
| 设一个闹钟 | [试设早上七点](https://a842869143-source.github.io/tap-postcard/#zh/alarm) | [闹钟 · 3 步](examples/zh/alarm.png) |

这是绘制的示例界面，各款手机和应用的按钮可能不同。先看一遍提示，再关掉圈自己找。点错会留在当前步骤，结束后可以只练刚才卡住的地方。找不到时可以放大，或复制一句求助的话，自己决定发给谁。

要带一堂课，可以[打印一张四项练习单](https://a842869143-source.github.io/tap-postcard/#zh/sheet)，也可以[把练习单存为图片](examples/zh/classroom.png)。第一次访问网页需要网络，课堂网络不稳定时可以提前准备[离线包](https://github.com/a842869143-source/tap-postcard/releases/latest/download/TapPostcard-kit.zip)。

## 家人的手机和示例不一样

1. **选图。** [开始制作](https://a842869143-source.github.io/tap-postcard/#zh/create)，每次点按配一张操作前的截图，一份放 1 至 5 步。没有截图也可以用示例试做。
2. **遮住隐私。** 切到「遮隐私」，拖一个框，或先后点两个对角。切回「标位置」，点出按钮，写一句短提示。
3. **试练并检查。** 看看步骤和位置是否正确。分享前检查整张图，尤其是放大的部分、顶部通知和自己写的文字。
4. **发原图。** 把生成的 PNG 和「复制打开方法」里的文字一起发给家人。收图的人先保存整张图，再[从相册选这张图](https://a842869143-source.github.io/tap-postcard/#zh/open)。

自制图的二维码只打开读图页面。它不含截图或说明文字，单独发链接拿不到这份练习。没有导入时，图片本身就能当分步图解看。请保留底部点阵，不要裁剪、贴纸或截屏重拍。读不出来就请对方补发原图。

## 一张普通图片，怎么能练

每一步都印了**没有提示圈的画面**和**单独标注的局部放大图**。底部看得见的点阵记录标题、步骤文字、图像尺寸和点击坐标。工具在本机读取点阵，再从图中取出每一步的干净画面。因此关掉提示后，练习者仍然可以自己找按钮。

[图片格式说明](notes/format.md) · [测试与局限](notes/testing.md) · [产品调研和试用方案](notes/design.zh-CN.md)

## 分享前请注意

- 图片在浏览器内存里处理，不用注册。没有项目后端、第三方分析脚本或外部语音接口。朗读需要浏览器报告可用的本机语音。网页由 GitHub Pages 提供，它仍会收到正常的页面访问请求。
- 导出的图片先把遮挡画实，再生成画面和放大图。**遮挡由人检查，不会自动识别隐私。** 收到图的人能读到未遮挡的全部内容。底部点阵可读，没有加密。草稿不会自动保存，刷新或关闭就会消失。
- 只用熟悉的人发来的练习图。请避开付款、密码、验证码、证件和远程控制。页面只模拟点击，无法核实图片的来源、真实性或其中的指示。
- 只支持逐步点按。滑动、长按、输入、实时操作和设备控制不在当前范围内。浏览器和聊天软件对保存、分享图片及打开本地 HTML 的支持各有不同。

## 本地开发

需要 Node.js 22.18+ 和 npm。已有静态文件，可直接用 `npm start` 预览，默认地址是 [127.0.0.1:4186](http://127.0.0.1:4186)。

```sh
npm ci
npm run dev
```

`npm run build` 生成 GitHub Pages 使用的 `docs/` 和可独立打开的 `dist/TapPostcard.html`。完整检查与浏览器配置见[测试说明](notes/testing.md)。没有 API 密钥或数据库。欢迎[贡献新的无敏感信息练习、翻译或格式测试](CONTRIBUTING.md)。

[MIT](LICENSE) · [隐私与安全](SECURITY.md) · [版本记录](CHANGELOG.md)
