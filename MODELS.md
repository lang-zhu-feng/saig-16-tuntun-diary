# 模型、数据与运行依赖

## 生成方式

豚豚日记不使用本地或在线语言模型、图像模型、向量服务或付费 API。无模型提供商、型号、权重文件、权重许可、下载地址、推理安装位置或密钥配置。未接入 DeepSeek。离线时可正常使用本机账号、协商和日记功能。

- `voice.js` 用本地三套语气模板表达同一事项、日期、时间与积分。`logic.cjs` 按双方实际提交的事件生成各自的日记和消息引用。没有预测对方意愿或自动确认的步骤。
- `ui.js` 在浏览器用 Canvas 绘制 PNG，用独立随机图片编号写入 AIGC 文本块。沿用题目要求的可见来源提示。豚豚是本题自绘 SVG，禁止题外商用。

## 依赖与来源

- 运行使用 [Node.js](https://nodejs.org/en/download) 24，实测 24.22.3。使用内置 HTTP、SQLite 与 crypto。安装到 Windows 可执行路径即可。[Node.js 许可](https://github.com/nodejs/node/blob/v24.22.3/LICENSE) 包含 MIT 主许可及捆绑组件声明。[SQLite](https://sqlite.org/copyright.html) 为公有领域软件。
- 测试使用 [Microsoft Playwright](https://playwright.dev/) 1.62.1，版本由本机软件包读取。[项目许可](https://github.com/microsoft/playwright/blob/main/LICENSE) 为 Apache-2.0。浏览器使用 Windows 已安装的 [Microsoft Edge](https://www.microsoft.com/edge)，实测 159.0.4402.55。缺少这些工具不影响用户启动。
- 录制额外使用 [FFmpeg](https://ffmpeg.org/) 的 libx264 编码能力，仅供开发者制作视频，无需随应用安装或分发二进制。录制脚本读取 FFMPEG 环境变量或从 PATH 寻找 ffmpeg。[许可依具体构建而定](https://ffmpeg.org/legal.html)。
- `rules.js` 仅收录公共场所的参考经纬度，`places.js` 在本地按等距圆柱投影绘制四点地图，没有第三方瓦片或在线地图请求。坐标参考维基百科的[武汉美术馆](https://zh.wikipedia.org/wiki/武汉美术馆)、[江汉路站](https://zh.wikipedia.org/wiki/江汉路站)、[江汉关大楼](https://zh.wikipedia.org/wiki/江汉关大楼)和[六渡桥站](https://zh.wikipedia.org/wiki/六渡桥站)条目。定位精度、场馆入口与站厅位置可能存在偏差，图标表示站点或场馆的参考位置。
- 仅当主人点击比较距离时才调用浏览器 Geolocation。浏览器或操作系统可能使用自身定位服务，本应用不保存、不上报设备坐标。应用只传递选定的公共点编号。没有权限、没有网络或上下文不安全时可手选公共点或线上交接。
