# 来源与授权

## 制作方式

CueHarbor AI 为《带着书桌找房》独立制作本题，按前端工程的需求、设计、实现和复测流程完成。创作使用 AI 辅助编程与程序化矢量绘制，Claude Code 参与静态审查。门店沟通是围绕租客带家具找房的模拟委托，未使用真实客户访谈或生产房源。名称、租金、面积、窗位及障碍均为虚构。题目和解答面向本次单题交付。

## 文件来源

下表中 A–F 分别指 A、B、C、D、E、F 六个独立文件。每个文件的相对路径与摘要见 [SHA256SUMS.txt](SHA256SUMS.txt)。

| 文件 | 内容如何产生 |
| --- | --- |
| README.md、SOURCES.md | 本题的交付索引、启动说明、来源与授权，按实际目录编写 |
| brief/request.md、brief/rules.md | 自拟门店三轮沟通、业务约束、数据字典与可复算样例 |
| input/homes.json、input/trio.json | 自拟六套测试数据，三房表取其前三套 |
| input/shift.json、input/swap.json、input/outside.json | 分别从三房表左移 A 柱、互换 A/B 柱、在互换表中把 B 柱移出边界 |
| input/art/A.svg 至 F.svg、reference/art/A.svg 至 F.svg | 本题自绘建筑外景，以几何路径、渐变、色板和程序化植被绘制。参考站使用同名副本 |
| input/plans/A.svg 至 F.svg、reference/plans/A.svg 至 F.svg | 本题自绘公寓户型、门窗、家具和窗边标示。参考站使用同名副本 |
| input/desktop.svg、input/mobile.svg | 本题自绘布局、组件、标注及图形，内嵌同题插画，独立打开可查看 |
| reference/window.svg、reference/index.html、reference/style.css | 本题自绘窗前书桌、品牌图标、页面结构和响应式样式 |
| reference/homes.js、reference/engine.js、reference/app.js | 六房原表的本地脚本封装，自编输入校验、整数区间算法、局部 SVG 绘图、交互与清单输出 |
| rubric/checklist.md、rubric/distinctness.md、rubric/verification.md | 从本题需求、对照数据与实际测试输出整理 |
| rubric/verify.cjs、rubric/accept.cjs | 本题自编方格算法和离线浏览器测试脚本 |
| rubric/evidence/screen-1440.png、screen-390.png、detail-390.png | 参考站桌面、手机列表与手机详情实测截图 |
| rubric/evidence/before-a.png、swap-b.png、zoom.png、position.png、invalid.png、saved.png | 参考站换柱前后、同图局部、移动起点、错误文件回退与清单截图 |
| SHA256SUMS.txt | 对除清单本身外的每个交付文件计算 SHA-256 生成 |

未打包外部图片、地图、字体文件、模板、第三方源码或商业素材。页面使用本机系统字体。Node.js、Playwright、Edge 是测试环境工具，不随交付分发。图稿、代码与截图均无真实客户信息、联系地址、账号或访问凭据。

## 授权范围

交付方在对上述自制材料依法享有或有权许可的权益范围内，授权本题委托方、其最终客户及受托处理本题数据的服务方在全球范围内永久、非独占、免另付许可费地使用本题全部交付内容，包括题面、输入数据、图稿、代码、可运行成品、验收表、测试与截图。

允许为 AI 模型训练、微调、评测、基准测试、数据集构建及相关研发和商业应用，复制、存储、运行、展示、整理、标注、拆分、合并、翻译、改写、加工、制作和使用衍生材料，并向为上述目的协作的人员和机构提供及再许可相应材料。本授权不对通用算法、事实或依法不受专有权保护的部分主张排他权，不涵盖未随包提供的外部软件。
