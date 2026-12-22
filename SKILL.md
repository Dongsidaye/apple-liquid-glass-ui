---
name: apple-liquid-glass-ui
version: "1.1.0"
display_name: "苹果液态玻璃 UI 设计体系"
display_name_en: "Apple Liquid Glass UI"
description: "苹果设计美学（Apple macOS Tahoe / iOS 26 Liquid Glass）Web 与桌面工作台 UI 设计标准、工程实现规范与审校方法论（融合 bilalgursen/liquid-glass 物理折射与弹簧控件体系）。涵盖同心圆角几何铁律（R_inner = max(0, R_outer - padding) 与曲率统一）、整块一体式液态玻璃光学架构（WebGPU/WebGL2/CSS 三级管线、弯月面幂次折射、对侧暖焦散、保亮度按压辉光与零空转调度）、昼夜双模薄晶默认黄金配比、解析阻尼弹簧动效（Rest-Frosted → Press-Clear 透镜变形、速度挤拉伸与指针微牵引）、21 动词组件选型表、跟随元素上方的上下文悬浮编辑横条及专业直操交互。当用户要求按苹果美学设计或重构前端界面、打造液态玻璃（Liquid Glass）UI、统一圆角与层级质感、审查界面“AI 味/廉价感”或搭建高定设计工作台时触发。"
description_zh: "苹果设计美学（Apple macOS Tahoe / iOS 26 Liquid Glass）Web 与桌面工作台 UI 设计标准、工程实现规范与审校方法论，融合 bilalgursen/liquid-glass 物理折射着色器、解析阻尼弹簧控件与 21 动词组件体系，涵盖同心圆角几何铁律、整块一体式液态玻璃光学架构、日间薄晶默认黄金配比与画布上下文直操交互。"
description_en: "Apple macOS Tahoe / iOS 26 Liquid Glass UI design standards, engineering tokens, and visual audit methodology fused with bilalgursen/liquid-glass physical refraction shaders, analytical damped spring controls, and a 21-verb component taxonomy. Covers concentric corner geometry, single-slab WebGPU/WebGL2/CSS optics, meniscus refraction, warm caustics, luminance-preserving press glow, rest-frosted to press-clear lens morphing, and contextual canvas direct manipulation."
---

# Apple Liquid Glass UI Design System (`apple-liquid-glass-ui`)

本 Skill 融合了 **Apple 设计美学标准（macOS Tahoe / iOS 26 Liquid Glass）** 与开源项目 **[`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass)**（MIT 协议）的物理折射着色器、解析阻尼弹簧引擎与交互微状态机，提炼为可直接落地的几何公式、光学管线、控件原语、动效参数与反模式清零清单，适用于 Web 应用、创作工作台、可视化编辑器与高定产品界面。

## 核心设计哲学（5 条不可违背的红线）

### 1. 同心圆角几何铁律（Concentric Corner Geometry）
所有父子嵌套容器必须严格满足同心几何公式：
$$R_{\text{inner}} = \max(0,\; R_{\text{outer}} - \text{padding})$$
- **曲率一致律（最易踩坑）**：父子容器必须使用完全相同的圆角曲线模型。**严禁**仅在父容器上启用 `corner-shape: squircle` 而子容器保留标准圆弧（会导致父层视觉偏方、子层反而更圆的视觉撕裂）。
- **禁止同类混排**：同一张卡片内不得混用全胶囊按钮（`999px`）与小圆角输入框（`10px`）；卡片内全部按钮、下拉器、输入框、预览盒统一使用同一子圆角层级。
- 详细阶梯参数表与逐组件审计方法见 [references/concentric-geometry.md](references/concentric-geometry.md)。

### 2. 整块一体式液态玻璃光学规范（Single-Slab + Physical Refraction）
所有悬浮弹层、下拉菜单、面板与工具条必须表现为**一整块连续透明晶体**，严禁出现“外圈白框 + 内核灰底”的双层割裂感：
- **禁止切分 `backdrop-filter`**：绝不可用 `mask-composite: exclude` 做外圈模糊环、再用内缩 `inset: 6px` 做中心模糊块——这会在接缝处切出锐利的灰色内框。
- **二级弹层正确 4 层叠构**（`z-index: 0 → 3`）：
  1. `.lg-overlay-frost`（`z=0`，`inset: 0; border-radius: inherit`）：全幅单层连续 `backdrop-filter: blur(var(--overlay-blur)) saturate(195%)`；
  2. `.lg-overlay-bevel`（`z=0`，位于 frost 之上）：全幅柔和方向性光晕 + 微色散内阴影（`box-shadow: inset ...`），不切分背景模糊；
  3. `.lg-lens-scrim`（`z=1`，`inset: 0`）：极清透可读蒙层（受透明度变量控制）+ 轻薄顶/底内反光；
  4. `.lg-lens-rim`（`z=2`，`padding: 1px`）：`1px` 菲涅尔外缘高光细环；所有交互内容置于 `z=3`。
- **持久浮岛推荐 WebGPU (WGSL) → WebGL2 (GLSL) → CSS 三级渐进管线**，并融合四大物理光学特性（源自 `bilalgursen/liquid-glass` 与实案调校）：
  - **弯月面幂次集中折射**：边缘曲率使用 `pow(rimT, 1.65)` 替代普通线性/smoothstep，使平底中央清晰可读、边缘 8~20px 呈现真实的液滴厚边弯折（SVG 兜底位移图使用 `ratio^8` 曲线）；
  - **对侧暖色光学焦散（Caustic Arc）**：在主光源斜对侧边缘沿法线投射柔和暖白聚焦光弧，赋予玻璃实体厚度感；
  - **保亮度按压辉光（Luminance-Preserving Press Glow）**：按压/交互时采用幂函数提亮 $L' = L^{1 / (1 + \text{amount})}$（黑保持纯黑、白保持纯白，中间调通透发光而不发灰发粉）；
  - **零空转共享渲染循环（Zero-Idle Loop）**：所有弹簧归零且光标静止时彻底暂停 `requestAnimationFrame`，仅在交互、滚动、尺寸变化或按压弹簧衰减期内按需驱动。
- 详细光学着色器架构、默认日间薄晶黄金配比与反模式清单见 [references/liquid-glass-optics.md](references/liquid-glass-optics.md)。

### 3. 日间暖白轻盈薄晶默认基准（Default Studio Calibration）
面向专业创作与日常办公场景，推荐以**浅色暖中性日间轻盈薄晶**作为开箱默认态（同时完整支持黑夜暖曜石模式切换）：
- **色温铁律（杜绝冷蓝灰）**：苹果创作工作台（Keynote / Freeform / Apple Gallery）日间背景严禁偏青偏蓝的冷灰（如 `#DCE7F2` / `rgb(236,243,250)`），必须采用 **Starlight 暖白画廊中性色**（`#F6F3EC` / `#F7F5F0` 暖白画布、纯中性字墨 `#1D1D1F`、暖炭阴影 `rgba(28, 24, 18, 0.08)`），并提供**纯色画布选项**（暖白 `#F6F3EC` / 纯白 `#FFFFFF` / 暖石 `#ECE9E1` / 暖黑 `#161615` / 自定义纯色）与摄影折射背景自由切换。
- **界面模式**：浅色日间液态玻璃（`light`）
- **默认画布**：暖白画廊纯色（`solid-warm-white`，可选切换跟随内容主图 `sync-content` + 暖白柔化遮罩 `rgb(247,244,238)`）
- **光学材质**：轻盈薄晶（`thin` · 细倒角 `bevel=8px`、低折射变形、克制菲涅尔，杜绝厚重白雾边）
- **三项通透度黄金配比**：背景柔化遮罩 **`76%`** · 主浮岛晶透度 **`84%`** · 二级弹出菜单通透度 **`62%`**

### 4. 解析弹簧物理动效与“静磨砂→按清透”液滴控件
- **双轨弹簧体系**：CSS 态转换用 `linear()` 真实欠阻尼曲线（`--spring-snappy` / `--spring-fluid`）；实时拖拽、按压辉光与指针微牵引用封闭解析阻尼弹簧 `stepSpring(s, target, omega, zeta, dt)`（`PRESS: ω=26, ζ=0.58`，`SLIDE: ω=22, ζ=0.68`，`PULL_X: ω=17, ζ=0.42`，`PULL_Y: ω=12, ζ=0.34` —— X/Y 异相微回弹产生真实液态果冻感）。
- **静磨砂 → 按清透透镜变形（Rest-Frosted → Press-Clear Lens Morph）**：滑块拇指与开关拨片在静置态保持克制柔和的白色磨砂胶囊（无刺眼厚重阴影，视觉安静）；一旦按下或拖拽，瞬时变形为**清透放大液态玻璃水滴**（透出下方彩色进度条与光晕），并随拖拽速度产生真实物理挤拉伸（`scaleX = 1 + |v|`, `scaleY = 1 - |v| * 0.45`）。
- **指针微牵引（Spring Pointer Pull）**：核心主操作胶囊与图标按钮支持轻度弹簧磁吸微跟手（最大位移 `±3.5px`），离开时按异相 X/Y 弹簧轻盈归位。
- **零原生丑控件**：全面接管原生 `<select>`、`<input type="checkbox">`、`<input type="range">`，同时保持原生 DOM ID、值、`input`/`change` 事件与 `prefers-reduced-motion` 降级 100% 兼容。
- 详细物理公式、硬件玻璃按钮与画布直操规范见 [references/motion-and-manipulation.md](references/motion-and-manipulation.md)。

### 5. 21 动词组件选型与去“AI 模板味”克制排版
- **一个交互动作只对应一种标准液态玻璃组件**：参照 [references/component-taxonomy.md](references/component-taxonomy.md) 的 21 动词选型表（Press / Merge / Travel / Flow / Drag / Hold / Share / Slide / Flip / Tick / Stretch / Open / Unfold / Grow / Find / Type / Rise / Expand / Arrive / Spin / Turn），避免功能重叠或用错控件层级；同时按技术栈在 **React 19 + Tailwind v4（可直接集成 `bilalgursen/liquid-glass`）** 与 **零依赖原生 Web（使用本 Skill 内置 CSS/JS 引擎）** 之间做清晰选型。
- **严禁滥用 SaaS 卡片套卡片**：数据指标与内容解读优先使用建筑年鉴/苹果官网式的**细线网格（`1px hairline`）、留白呼吸感、字重/字号对比与衬线序号**，而非千篇一律的灰底圆角 KPI 小方块 + 粗色条左边框。
- **上下文直达交互**：画布/文档编辑场景下，选中对象后在**元素正上方自动跟随浮动**精简液态玻璃横条（自动防顶部溢出翻转），只放高频核心操作（移除低频噪音按钮，高频排版/对齐直接一级平铺）。
- **顶部真光学居中**：三岛式顶栏采用 CSS Grid `1fr auto 1fr`，确保中央核心胶囊死锁视口 `50.0%` 绝对中轴。

---

## 标准设计与重构工作流

### 第 1 步：确立空间骨架、圆角阶梯与技术栈路线
1. 规划页面为 **浮岛层（Island）→ 卡片层（Card）→ 控件层（Control）→ 嵌套微图元（Sub-element）** 四级结构。
2. 查阅 [references/component-taxonomy.md](references/component-taxonomy.md) 确定所需组件与技术栈路径：
   - **原生 Web / Vue / 无构建工具工作台**：直接引入 [assets/apple-liquid-glass-starter.css](assets/apple-liquid-glass-starter.css) + [assets/liquid-spring-engine.js](assets/liquid-spring-engine.js)。
   - **React 19 + Tailwind CSS v4 项目**：可先执行 `npx shadcn@latest add @liquid-glass/<component>` 复用 `bilalgursen/liquid-glass` 现成 WebGL2 组件，再用本 Skill 的同心圆角、日间薄晶默认配比与单层弹层规范做全局统合。

### 第 2 步：搭建双模光学层与背景柔化系统
1. 构建三层背景底托：`z=0` 折射底图（支持跟随内容主图或极简建筑微光）→ `z=1` 独立可调背景柔化遮罩（默认 `76%`）→ `z=2` GPU 玻璃渲染层（带弯月面幂次折射、对侧暖焦散、保亮度按压辉光与零空转调度）。
2. 为所有二级弹层（下拉、上下文悬浮横条、设置弹层、模态窗）挂载统一的 4 层一体式玻璃结构（`.lg-overlay-frost` + `.lg-overlay-bevel` + `.lg-lens-scrim` + `.lg-lens-rim`）。

### 第 3 步：接入弹簧引擎与精工直操控件
1. 调用 `upgradeLiquidSliders()` 与 `initLiquidButtonPull()` 升级滑块与主操作胶囊，赋予静磨砂→按清透变形、速度挤拉伸与指针微牵引，并确保 `prefers-reduced-motion: reduce` 下所有弹簧瞬时归位。
2. 若涉及画布/元素编辑，配置 8 控制点选框、智能中轴/边线磁吸辅助线、AutoCAD 双模式框选（左→右蓝实线全包、右→左绿虚线碰选）及跟随选中元素上方的悬浮玻璃编辑栏。

### 第 4 步：上线前视觉审校清单（必查 9 项）
交付任何苹果美学 UI 前，运行 [assets/concentric-audit.mjs](assets/concentric-audit.mjs) 静态扫描并在真实浏览器（浅色 + 深色双模式）逐项核对：
1. **同心圆角逐层核验**：抽查侧边栏外岛 → 选中卡 → 内缩略帧，以及预览盒 → 内图片/小按钮，确认肉眼弧度完全平行无折角差异。
2. **曲率一致性**：确认无局部 `corner-shape: squircle` 与普通圆弧混用。
3. **弹层一体性**：点开下拉菜单、背景面板与悬浮工具条，确认整块通透无缝，**0 双层灰底断层**。
4. **物理光学与按压反馈**：确认 GPU 着色器零编译报错、边缘弯月面折射与暖焦散自然不生硬、按压浮岛/控件时保亮度辉光不发灰发白。
5. **日/夜对比度与智能底色明度反色（Adaptive Surface Legibility）**：浅色模式下文字清晰不发灰、高光细环不刺眼；深色模式下无死黑厚边或脏灰雾感；凡是可能覆盖在内容画布/深色照片/暗色幻灯片之上的透明液态玻璃浮栏与弹层（底栏、缩放条、AI 语音胶囊、悬浮编辑条、Toast 等），必须实时采样正下方覆盖区域的像素明度并独立挂载 `data-glass-tone="on-dark" | "on-light"`，深底自动切白字深透玻璃、浅底自动切 `#1D1D1F` 深墨字，杜绝黑底黑字或白底白字。
6. **原生控件清零与透镜变形**：全站无浏览器默认蓝底直角 `<select>`、原生复选框或普通滑块；拖拽滑块/按下开关时拇指平滑由磨砂胶囊变为清透放大液滴，且值双向同步。
7. **视觉居中与共轴**：顶栏中央胶囊绝对居中，顶栏左/右岛与下方左/右浮岛严格同宽共轴。
8. **交互不遮挡**：上下文悬浮栏靠近视口顶边时自动翻至元素下方，不溢出屏幕左右边界。
9. **零空转与无障碍降级**：页面静止时 GPU 循环自动休眠；关闭 WebGPU、开启 `prefers-reduced-motion` 或 `prefers-reduced-transparency` 时优雅降级，0 控制台报错。

---

## 内置资源索引
- [references/concentric-geometry.md](references/concentric-geometry.md)：同心圆角完整数学阶梯、典型组件对照表与常见破环案例
- [references/liquid-glass-optics.md](references/liquid-glass-optics.md)：整块液态玻璃 4 层结构、弯月面折射/对侧焦散/保亮度按压辉光/SVG 位移图数学公式、零空转调度与昼夜参数表
- [references/motion-and-manipulation.md](references/motion-and-manipulation.md)：解析阻尼弹簧引擎、静磨砂→按清透透镜变形、速度挤拉伸、指针微牵引、硬件触感控件与画布直操规范
- [references/component-taxonomy.md](references/component-taxonomy.md)：融合 `bilalgursen/liquid-glass` 的 21 动词组件选型表与 React 19 / 原生 Web 双路线落地指南
- [assets/apple-liquid-glass-starter.css](assets/apple-liquid-glass-starter.css)：可直接复制引入的完整 CSS 变量、一体式弹层、透镜变形滑块与触感开关样式样板
- [assets/liquid-spring-engine.js](assets/liquid-spring-engine.js)：零依赖 ES 模块，提供 `stepSpring`、`createRefractionMap`、`upgradeLiquidSliders` 与 `initLiquidButtonPull`
- [assets/concentric-audit.mjs](assets/concentric-audit.mjs)：同心圆角与单层弹层静态审计脚本（`node concentric-audit.mjs <style.css>`）
