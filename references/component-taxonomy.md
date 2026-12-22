# Liquid Glass 21 动词组件选型表与双技术栈落地指南

本选型体系融合自 [`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass)（MIT 协议）的非重叠组件设计哲学：**每一个界面交互动词只对应一种标准液态玻璃原语**，避免设计师与 AI 混淆弹窗、抽屉、菜单与选择器。

## 一、21 动词组件速查表

| 交互动词 | 语义职责 | 对应组件原语 | 推荐物理光学特征 |
| :--- | :--- | :--- | :--- |
| **Press** | 单次即时动作 | `GlassButton` | 弹簧指针微牵引 + 保亮度按压辉光 |
| **Merge** | 液态融合的组合操作 | `GlassActionButton` | 主按钮与辅助操作共用玻璃液滴融合态 |
| **Travel** | 视图/面板页签切换 | `GlassTabs` | 底层 `.lg-glider` 液态胶囊弹簧滑行 |
| **Flow** | 状态标签与轻量计数 | `GlassBadge` | 薄晶细边胶囊，低折射不抢主体视线 |
| **Drag** | 高危或确认类滑动解锁 | `GlassSlideToConfirm` | 轨道渐变光晕 + 拖拽清透液滴滑块 |
| **Hold** | 内容容器与悬浮浮岛 | `GlassCard` / Island | 严格同心圆角 + WebGPU/WebGL2 弯月面折射 |
| **Share** | 相关操作无缝连排 | `GlassButtonGroup` | 外框大圆角，内部分割细线共享单块玻璃 |
| **Slide** | 连续数值调节 | `RangeSlider` | **静磨砂 → 按清透**透镜变形 + 速度挤拉伸 |
| **Flip** | 二元状态切换 | `Switch` | 次表面透光跑道 + 按压放大清透拨片 |
| **Tick** | 多项勾选 | `Checkbox` | 微圆角同心框 + 弹簧勾选路径动画 |
| **Stretch** | 单选值弹层切换 | `GlassSelect` | 接管原生 `<select>` + 整块一体式溶解下拉 |
| **Open** | 按钮触发的操作菜单 | `GlassDropdownMenu` | 4 层无缝单块玻璃 + 列表项 18ms 阶梯浮入 |
| **Unfold** | 附着在触发器旁的轻量表单 | `GlassPopover` | 同心圆角网格/表单弹层 + 自动防视口溢出 |
| **Grow** | 多级/上下文命令面板 | `GlassMenu` | 上下文悬浮编辑横条 / 右键菜单 |
| **Find** | 即时检索与过滤 | `GlassSearch` | 聚焦态平滑伸展 + 内部微清透底槽 |
| **Type** | 文本录入 | `GlassInput` | 严格同心子圆角 + 克制内凹底色，零刺眼蓝框 |
| **Rise** | 阻断式确认与详情弹窗 | `GlassDialog` | `R=28px` 大浮岛模态窗 + 光学模糊溶解浮现 |
| **Expand** | 折叠内容区展开 | `GlassAccordion` | 细线分组 + 弹簧高度平滑展开 |
| **Arrive** | 非阻断全局状态通知 | `GlassToaster` | 顶部灵动胶囊（`filter: blur(6px→0)` 溶解滑入） |
| **Spin** | 滚轮式日期/时间选择 | `GlassDateReel` | 中央选中行带清透放大透镜条 |
| **Turn** | 卡片/画廊横向轮播 | `GlassCarousel` | 边缘微衰减 + 弹簧惯性吸附 |

---

## 二、双技术栈落地路线选择

在启动新项目或重构现有项目时，按技术栈直接选用最合适路径，避免重复造轮子或引入沉重依赖：

### 路线 A：零依赖原生 Web / Vue / 桌面工作台（本 Skill 内置开箱即用）
适用场景：无需 React 运行时的工具、HTML 工作台、Electron/Tauri 编辑器、PPT/设计画布或追求极致轻量的单页应用。
1. 引入 [assets/apple-liquid-glass-starter.css](../assets/apple-liquid-glass-starter.css)：获得严格同心圆角阶梯、日/夜双模变量、整块一体式 4 层弹层、透镜变形滑块、触感开关与上下文悬浮横条基础样式。
2. 引入 [assets/liquid-spring-engine.js](../assets/liquid-spring-engine.js)：零依赖调用 `stepSpring()`、`createRefractionMap()`、`upgradeLiquidSliders()` 与 `initLiquidButtonPull()`。
3. 若需全视口 GPU 浮岛实时折射，按 [references/liquid-glass-optics.md](liquid-glass-optics.md) 接入 WebGPU WGSL + WebGL2 GLSL 单画布管线（弯月面 `pow(rimT, 1.65)`、对侧暖焦散、保亮度按压辉光与零空转循环）。

### 路线 B：React 19 + Tailwind CSS v4 + shadcn 项目（直接融合 `bilalgursen/liquid-glass`）
适用场景：现代 Next.js / Vite + React 19 + Tailwind CSS v4 产品前端。
1. 直接通过 shadcn registry 按需安装真实 WebGL2 玻璃组件，而非手写低质量 CSS 仿制品：
   ```bash
   npx shadcn@latest add @liquid-glass/button @liquid-glass/range-slider @liquid-glass/switch @liquid-glass/tabs
   ```
2. **必须叠加本 Skill 的苹果美学约束**：
   - 检查所有外层卡片与内层组件是否严格遵循 `R_inner = max(0, R_outer - padding)`（运行 [assets/concentric-audit.mjs](../assets/concentric-audit.mjs) 校验）；
   - 日间模式工作台引入独立 `.studio-wall-veil`（默认 `76%`）避免背景花乱抢字；
   - 保持“一个页面中真正折射的玻璃焦点数克制在 3~6 个核心交互浮岛/控件”，杜绝满屏玻璃堆砌导致视觉疲劳。
