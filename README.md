# Apple Liquid Glass UI Design System (`apple-liquid-glass-ui` · v1.1.0)

> 苹果设计美学（Apple macOS Tahoe / iOS 26 Liquid Glass）Web 与桌面工作台 UI 设计规范、工程实现引擎、交互示例与自动化同心圆角审校工具（Agent Skill for Antigravity / Codex / Claude Code / OpenClaw）。

[![Version](https://img.shields.io/badge/version-1.1.0-0071E3?style=flat-square)](#)
[![Optics](https://img.shields.io/badge/optics-WebGPU%20%2F%20WebGL2%20%2F%20CSS%20Single--Slab-147A4B?style=flat-square)](#)
[![Physics](https://img.shields.io/badge/physics-Analytical%20Damped%20Spring%20%C2%B7%20Zero--Idle-8C7355?style=flat-square)](#)
[![License](https://img.shields.io/badge/license-MIT-555555?style=flat-square)](LICENSE)

融合 **Apple macOS Tahoe / iOS 26 液态玻璃美学** 与开源项目 [`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass)（MIT）的物理折射着色器与解析阻尼弹簧体系，将抽象的“高级感”沉淀为**可直接执行的数学公式、零依赖 CSS/JS 原语、静态审计脚本与 9 项视觉验收清单**，彻底消灭“AI 味、双层灰底断层、圆角打架与原生丑控件”。

---

## 一、图文并茂示例展示

### 1. 开箱即跑的交互式设计规范示例页（`examples/showcase.html`）
仓库内置完整零依赖交互示例，直接演示**同心圆角四级嵌套（`28 → 18 → 10 → 6px`）**、**整块一体式玻璃 vs 双层灰底反模式对比**、**静磨砂 → 按清透液滴滑块与触感开关**、**指针微牵引主按钮**与 **21 动词组件选型矩阵**。

| 日间暖白画廊薄晶（Starlight `#F6F3EC` · 默认） | 黑夜暖曜石薄晶（Obsidian `#161615`） |
| :---: | :---: |
| ![Apple Liquid Glass 日间交互示例](docs/images/01-showcase-light.png) | ![Apple Liquid Glass 黑夜交互示例](docs/images/02-showcase-dark.png) |

---

### 2. 真实复杂创作工作台落地实景（`Landscape PPT Studio`）
本规范已完整落地于专业级三栏创作工作台 **[`Dongsidaye/landscape-ppt`](https://github.com/Dongsidaye/landscape-ppt)**：WebGPU WGSL 实时折射、顶栏三岛绝对光学居中、元素正上方自适应悬浮横条、全站零原生 `<select>` 与双模自适应底色反色。

| 真实工作台 · 日间暖白画廊模式 | 真实工作台 · 黑夜暖曜石模式 |
| :---: | :---: |
| ![真实工作台日间模式](docs/images/03-real-world-workbench-light.png) | ![真实工作台黑夜模式](docs/images/04-real-world-workbench-dark.png) |

---

## 二、五大不可违背的设计红线

详细数学推导、着色器管线与工程反模式请阅读 **[完整设计说明（docs/DESIGN.md）](docs/DESIGN.md)** 及 [references/](references/)。

### 1. 同心圆角几何铁律（Concentric Corner Geometry）
所有父子嵌套容器必须严格满足同心公式，且父子必须使用完全一致的圆弧曲率模型（严禁父层 `squircle`、子层圆弧混用）：
$$R_{\text{inner}} = \max(0,\; R_{\text{outer}} - \text{padding})$$

| 层级 | 典型容器 | 外圆角 $R_{\text{outer}}$ | 内边距 $\text{padding}$ | 内圆角 $R_{\text{inner}}$ |
| :--- | :--- | :---: | :---: | :---: |
| **浮岛层** | 侧边栏 / 模态窗外框 | `28px` | `10px` / `12px` | `18px` / `16px` |
| **卡片层** | 属性区卡片 / 缩略项 | `18px` | `6px` / `8px` | `12px` / `10px` |
| **弹出菜单** | 下拉列表 / 网格弹层 | `20px` | `6px` / `10px` | `14px` / `10px` |
| **悬浮编辑横条** | 画布元素上方浮动栏 | `16px` | `5px` | `11px` |
| **分段控制条** | 模态窗 / 面板 Tab 槽 | `10px` | `3px` | `7px`（滑块与按钮同心） |

### 2. 整块一体式 4 层液态玻璃（禁止双层割裂灰底）
严禁使用 `mask-composite: exclude` 外圈模糊 + `inset: 6px` 内核模糊切出硬接缝。所有弹层、菜单、模态窗必须统一采用连续 4 层叠构：
1. `z=0` `.lg-overlay-frost`：全幅 `inset: 0; border-radius: inherit` 单层连续模糊；
2. `z=0` `.lg-overlay-bevel`：全幅柔和高光斜角与微色散内阴影；
3. `z=1` `.lg-lens-scrim`：极清透可读蒙层（受通透度变量驱动）；
4. `z=2` `.lg-lens-rim`：`1px` 菲涅尔外缘高光细环；全部交互内容置于 `z=3`。

### 3. 日间暖白轻盈薄晶黄金配比
- **色温铁律**：默认采用 **Starlight 暖白画廊中性色（`#F6F3EC`）** + `#1D1D1F` 纯中性字墨 + `rgba(28, 24, 18, 0.08)` 暖炭环境影，杜绝冷青灰底色；
- **薄晶黄金通透度**：背景柔化遮罩 **`76%`** · 主浮岛晶透度 **`84%`** · 二级弹出菜单通透度 **`62%`**；
- **智能底色明度反色（Adaptive Surface Legibility）**：覆盖在深色画面上的悬浮条实时感知像素明度并独立挂载 `data-glass-tone="on-dark" | "on-light"`，彻底杜绝黑底黑字或白底白字。

### 4. 解析阻尼弹簧与“静磨砂 → 按清透”液滴控件
- 采用无条件稳定的封闭解析二阶阻尼弹簧 `stepSpring(s, target, omega, zeta, dt)`（`PRESS: ω=26, ζ=0.58`，`PULL_X: ω=17, ζ=0.42`，`PULL_Y: ω=12, ζ=0.34`）；
- 滑块拇指与拨片开关在静置时保持克制瓷白磨砂，按压拖拽瞬间变形为清透放大液滴，并按拖拽速度产生真实物理挤拉伸；静止时 **0 FPS 彻底休眠**。

### 5. 21 动词组件选型与去“AI 模板味”
一个交互动词只对应一种标准组件（完整对照表见 [references/component-taxonomy.md](references/component-taxonomy.md)）；数据与信息优先采用 `1px` 细线刊排与留白呼吸感，严禁无脑堆砌“灰底圆角 KPI 小方格 + 霓虹渐变”。

---

## 三、快速上手与代码示例

### 路线 A：零依赖原生 Web（推荐用于轻量工具 / 工作台）

1. 在项目中引入内置样板 CSS 与物理弹簧引擎：
```html
<link rel="stylesheet" href="assets/apple-liquid-glass-starter.css" />
<script type="module">
  import { upgradeLiquidSliders, initLiquidButtonPull } from './assets/liquid-spring-engine.js';
  upgradeLiquidSliders(document);
  initLiquidButtonPull('.lg-pull-btn');
</script>
```
2. 本地直接预览交互示例页：
```bash
git clone https://github.com/Dongsidaye/apple-liquid-glass-ui.git
cd apple-liquid-glass-ui
npx serve .
# 浏览器打开 http://localhost:3000/examples/showcase.html
```

### 路线 B：React 19 + Tailwind CSS v4
可结合 `bilalgursen/liquid-glass` 的 WebGL2 组件，再用本规范的同心圆角阶梯、日间暖白薄晶配比与单层弹层规范做全局统合：
```bash
npx shadcn@latest add @liquid-glass/button
```

### 一键静态审校 CSS（上线前必跑）
内置静态审计脚本 `assets/concentric-audit.mjs` 自动检测圆角曲率混用、双层割裂弹层、冷灰偏色等高危反模式：
```bash
node assets/concentric-audit.mjs path/to/your-styles.css
```

### 作为 AI Agent Skill 安装使用
将本仓库目录复制到你的 Agent Skills 目录（如 `~/.agents/skills/apple-liquid-glass-ui`），以后只需对 AI 助手说“按苹果液态玻璃设计美学重构这个工作台界面 / 审查这个页面的圆角和质感”，即可自动调用全套规范与审计脚本。

---

## 四、仓库结构

```text
apple-liquid-glass-ui/
├── SKILL.md                           # Agent Skill 核心协议与 9 项审校清单
├── README.md                          # 仓库图文总览与双路线快速上手
├── docs/
│   ├── DESIGN.md                      # 完整设计哲学、光学公式与审校手册
│   └── images/                        # 日夜交互示例与真实工作台 2x Retina 展示图
├── examples/
│   └── showcase.html                  # 开箱即跑的交互式设计规范与物理控件示例页
├── assets/
│   ├── apple-liquid-glass-starter.css # 完整双模 CSS Token、单层弹层与液滴控件样式
│   ├── liquid-spring-engine.js        # 零依赖解析阻尼弹簧与边缘折射位移图引擎
│   └── concentric-audit.mjs           # 同心圆角与高危反模式静态审计 CLI
├── references/
│   ├── concentric-geometry.md         # 同心圆角数学阶梯与破环修复案例
│   ├── liquid-glass-optics.md         # WebGPU/WebGL2/CSS 光学管线与物理折射公式
│   ├── motion-and-manipulation.md     # 阻尼弹簧、透镜变形与画布直操交互规范
│   └── component-taxonomy.md          # 21 动词组件选型表与双技术栈指南
└── agents/openai.yaml                 # Agent 元数据声明
```

---

## 五、致谢与协议

- 物理折射着色器、解析阻尼弹簧与 21 动词组件分类灵感融合自 [`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass)（MIT License）。
- 本仓库遵循 **MIT License**，详见 [LICENSE](LICENSE)。
