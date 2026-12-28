# 参考网站实测记录

2026 年 12 月 28 日，Windows NT 10.0.26300.0，Node.js v24.14.0，Playwright 1.62.1，Microsoft Edge 159.0.4402.78 无头模式。以下为交付目录根下的实际命令与标准输出，均以状态码 0 结束。网站运行本身不依赖这些测试工具。

## 一、几何与输入

`node rubric/verify.cjs`

```text
数据核验通过：6 套内置数据，三房原组、移柱、互换及越界反例均相符。
独立方格法逐项比对通过：A–C 12423 组，D–F 12423 组，共 24846 组。
边界通过：140×60 各套位置数 1/0/121/36/21/0，B 120×60 起点 [0,140]，筛选 AC → A，移柱后无匹配，互换后 BC。
补充几何通过：243 组边界及 14 组非法尺寸。
字段校验通过：52 组无效数据均拒绝并指出问题位置。
```

[独立复算程序](verify.cjs) 将障碍标记为厘米方格，再逐个检查起点。宽从 80 到 180、深从 40 到 80，两端都计入，六套共 101 × 41 × 6 组。校验的是每个起点组成的完整数组。附加用例含深度贴边、重叠障碍、空区和整区被挡。

## 二、网页与文件

`node rubric/accept.cjs . --capture`

```text
Offline Edge 159.0.4402.78 Node v24.14.0
PASS 320x680 R01–R03 initial state, cards, artwork, layout, no horizontal overflow
PASS 768x960 R01–R03 initial state, cards, artwork, layout, no horizontal overflow
PASS 1024x800 R01–R03 initial state, cards, artwork, layout, no horizontal overflow
PASS 390x844 R01–R03 initial state, cards, artwork, layout, no horizontal overflow
PASS 390 all six details, plans, prices, obstacles and initial placements
PASS 390 T1–T2 depth 60/61, inclusive budget, shift, clear and no auto-selection
PASS 390 T3 B at x=0/140, plan geometry and preserved filters
PASS 390 T4 swapped IDs and prices, rejected file rollback, saved identity, 3 identical SVG screenshot pairs
PASS 390 T5 missing and restored D, TXT downloads with updated rent, dimensions and field checks
PASS 390 simulated touch R04–R12 input recovery, district, blocked F, malformed/oversized/duplicate data
PASS 390 budget entry, disjoint positions in TXT, pillar and cabinet patterns
PASS 1440x1000 R01–R03 initial state, cards, artwork, layout, no horizontal overflow
PASS 1440 all six details, plans, prices, obstacles and initial placements
PASS 1440 T1–T2 depth 60/61, inclusive budget, shift, clear and no auto-selection
PASS 1440 T3 B at x=0/140, plan geometry and preserved filters
PASS 1440 T4 swapped IDs and prices, rejected file rollback, saved identity, 3 identical SVG screenshot pairs
PASS 1440 T5 missing and restored D, TXT downloads with updated rent, dimensions and field checks
PASS 1440 keyboard R04–R12 input recovery, district, blocked F, malformed/oversized/duplicate data
PASS 1440 budget entry, disjoint positions in TXT, pillar and cabinet patterns
PASS no remote requests, script failures or console errors.
```

[浏览器程序](accept.cjs) 通过本地文件地址打开页面，浏览器上下文设为离线。五档尺寸检查首屏和横向溢出，390 档用模拟触控、1440 档用键盘触发按钮，数值通过输入控件修改，导入通过文件选择器，导出从浏览器下载流读取内容。手机截图反映模拟视口，未在实体手机上采集。截图见 [evidence](evidence/)。

比较换柱图时，只在局部裁图期间把上方导入消息栏固定为 120 像素高，消除换行产生的亚像素偏移。没有调整被测 SVG、尺寸、比例或图元。两档分别比较原 A 对换柱 B、越界拒绝后 B、复原后 A，检查 SVG 内容与裁图 PNG 字节。六对均一致，保留一份[局部样本](evidence/zoom.png)。整页截图使用原始布局。

## 自行复测

有 Node.js 即可运行第一条命令。第二条命令需要本机已装 Edge 和可由 Node.js 解析的 `playwright` 模块；也可将环境变量 `DESK_DEPS` 设为包含该模块的 `node_modules` 目录。日常核对用 `node rubric/accept.cjs .`，会跳过写截图。只有要重新生成取证图时才在副本上使用 `--capture`。不同系统字体、浏览器版本可能影响截图外观，程序只比较同次运行的局部图。
