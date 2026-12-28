# 带着书桌找房

**窗前租房 · 房产中介 · Visual Coding 网站开发 · 中等 · 1 题**

一位租客想带着旧书桌搬家。门店需要先按预算和片区找房，再在指定窗墙前试摆，把值得现场复量的房子带走。房间面积相同，也可能因为柱位相差一厘米而得出相反结论。

![窗前租房桌面端的房源、户型与试摆结果](rubric/evidence/screen-1440.png)

## 运行

完整解压，保留目录结构。在已启用 JavaScript 的现代浏览器中双击打开 [reference/index.html](reference/index.html)。不需要构建、安装依赖、启动服务器、连接网络或登录。直接打开原始源码托管页只会显示代码，请下载到本地再运行。单独复制整个 `reference/` 也能用默认六套数据启动。

1. 先打开 C「云杉庭」。默认桌面 140 × 60 cm，次卧北窗有 121 个起点。点右箭头或拖动滑块，观察局部图。
2. 开启“只看放得下”，把桌深改成 61。C 从列表退出，详情清空。改回 60 后，手动重选 C。
3. 点顶部“导入房源”，选 [三房数据](input/trio.json)，将预算填为 3100。选 A，加入看房清单。导入 [换柱数据](input/swap.json) 后再选 B。对照 [原 A](rubric/evidence/before-a.png) 与 [新 B](rubric/evidence/swap-b.png)，局部图相同，房源和月租不同。
4. 导入 [越界反例](input/outside.json)，检查错误定位和原预览。打开清单导出文本，核对 A 的最新状态和现场提示。刷新会清空本次会话，恢复六套初始房源。

## 出题与验收

只把 `brief/` 和 `input/` 交给答题者。参考答案、测试及评分材料单独供评测方使用。

| 部分 | 文件及用途 |
| --- | --- |
| 原始需求 | [三轮门店委托](brief/request.md) 编号 R01–R12。[量房和交换规则](brief/rules.md) 包含输入格式、单位、碰撞约束及 T1–T5 |
| 输入素材 | [桌面稿](input/desktop.svg)、[手机双状态稿](input/mobile.svg)、[六张房源插画](input/art/)、[六张可编辑户型图](input/plans/) |
| 输入数据 | [六房原表](input/homes.json)、[三房](input/trio.json)、[移柱](input/shift.json)、[换柱](input/swap.json)、[故意越界](input/outside.json)。导入 UTF-8 JSON 数组，1–6 套，至多 256 KiB |
| 参考成品 | [页面](reference/index.html)、[布局](reference/style.css)、[交互和绘图](reference/app.js)、[输入校验和几何计算](reference/engine.js)、[内置数据](reference/homes.js)、[窗台插画](reference/window.svg) 与本地插画和户型副本 |
| 验收 | [逐项是非表](rubric/checklist.md)、[实测日志](rubric/verification.md)、[取证截图](rubric/evidence/)、[题目比对卡](rubric/distinctness.md) |
| 来源与完整性 | [制作记录与授权](SOURCES.md)、[SHA-256 清单](SHA256SUMS.txt) |

## 实现与复测

本地脚本直接加载六套内置房源，避免浏览器限制本地跨文件读取。自选文件经整批校验后进入同一计算流程。全屋图固定呈现窗位，精确几何来自当前数据的净区和障碍。对每个伸入桌面深度的柱或柜，计算被占用的起点区间，再按厘米扫描覆盖计数。列表、局部图和清单共用本次计算结果。桌面可贴边，不计算座椅、搬运或窗扇开合空间。

无需测试工具即可按 [T1–T5](brief/rules.md#t1) 手动验收。可选自动化在本目录运行。

- 有 Node.js 时运行 `node rubric/verify.cjs`，无需 npm 包。以另一套方格算法逐一核对起点。
- 已具备 Node.js、Playwright 和 Microsoft Edge 时运行 `node rubric/accept.cjs .`。环境、依赖定位和实际输出见[复测记录](rubric/verification.md)。不带截图参数时不改交付文件。
- [手机列表](rubric/evidence/screen-390.png) · [手机详情](rubric/evidence/detail-390.png) · [双起点](rubric/evidence/position.png) · [越界回退](rubric/evidence/invalid.png) · [清单](rubric/evidence/saved.png)
