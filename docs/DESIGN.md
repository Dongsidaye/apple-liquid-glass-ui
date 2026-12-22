# Apple Liquid Glass UI 设计说明与工程审校手册（v1.1.0）

本文档系统阐述 `apple-liquid-glass-ui` 的设计决策依据、物理光学数学模型、同心几何约束与上线前 9 项视觉审校标准。

---

## 1. 为什么传统“毛玻璃”显得廉价？

市面上大量“Glassmorphism”模板之所以充满廉价 AI 味，通常踩中四个致命陷阱：
1. **双层割裂底**：外层加白边框或模糊环、内层再套一块 `inset: 6px` 的灰色半透明块，肉眼在接缝处一眼看到硬折线；
2. **圆角不共心**：外卡片 `16px`、内边距 `12px`、内部按钮却给 `12px` 甚至 `999px` 胶囊，拐角处缝隙忽宽忽窄；
3. **发冷偏青的灰蓝底色**：日间模式大面积使用 `#DCE7F2` / `#E2E8F0` 冷蓝灰，叠加冷白模糊后整体发灰发脏，缺乏苹果画廊般的温润高级感；
4. **死板静态控件**：直接暴露浏览器原生蓝底 `<select>`、直角 `<progress>` 与僵硬线性 `ease` 滑块，毫无物理阻尼与触感反馈。

本体系通过「**同心圆角铁律 + 单层一体 4 层光学 + 暖白轻盈薄晶基准 + 解析阻尼弹簧**」四位一体彻底解决上述问题。

---

## 2. 光学与物理数学核心

### 2.1 弯月面幂次集中折射（Meniscus Power Refraction）
真实液滴玻璃中央平坦清澈、仅在边缘 `8~20px` 发生强烈光学弯折。着色器与 SVG 位移图避免使用平庸的线性坡度，改用幂次集中函数：
- **WebGPU / WebGL2 边缘曲率**：`refractFactor = pow(rimT, 1.65)`
- **SVG `<feDisplacementMap>` 兜底**：法线位移幅度按 `pow(edgeRatio, 8)` 集中于边缘，中心保持中性灰 `(128, 128)` 零文字畸变。

### 2.2 保亮度按压辉光（Luminance-Preserving Press Glow）
传统按压高亮喜欢直接叠加一层白色 `rgba(255,255,255,0.2)`，会把深色表面洗成灰白。采用幂函数提亮：
$$L' = L^{\frac{1}{1 + \text{amount}}}$$
可保证纯黑仍黑、纯白仍白，仅让中间调通透发光。

### 2.3 解析阻尼弹簧（Analytical Damped Spring）
`assets/liquid-spring-engine.js` 中的 `stepSpring(s, target, omega, zeta, dt)` 采用封闭解析解（覆盖欠阻尼 $\zeta < 1$、临界阻尼 $\zeta = 1$、过阻尼 $\zeta > 1$），无论屏幕刷新率是 60Hz、120Hz 还是掉帧都**绝不发散抖动**，且收敛后自动停止 `requestAnimationFrame` 实现 **0 FPS 静息零功耗**。

---

## 3. 工程落地检查表（上线必查 9 项）

在每次交付前端工作台或产品界面前，先运行 `node assets/concentric-audit.mjs <css>`，再于 2x Retina 屏的浅色 + 深色双模下逐项目检：

1. **同心圆角逐层平行**：抽查 浮岛 → 卡片 → 按钮 / 缩略帧，确认严格满足 $R_{\text{inner}} = \max(0, R_{\text{outer}} - \text{padding})$；
2. **曲率模型统一**：确认无局部 `corner-shape: squircle` 与标准圆弧混用；
3. **弹层整块无缝**：下拉菜单、模态窗、悬浮编辑条 0 双层灰底断层；
4. **物理光学零报错**：WebGPU/WebGL2/CSS 降级链路无控制台报错，缩放动画后 SVG 折射映射尺寸与真实布局盒 (`offsetWidth × offsetHeight`) 严格一致；
5. **双模对比度与底色自适应**：悬浮条覆盖深色图片自动切白字深透，覆盖浅色画布切 `#1D1D1F` 深墨字；全屏模态窗严格跟随用户所选日/夜模式；
6. **原生丑控件归零**：无可见原生 `<select>`、无 0px 直角 `<progress>`；
7. **顶栏光学居中与共轴**：三岛式顶栏中央胶囊锁定视口 `50.0%` 中轴；
8. **悬浮交互零遮挡**：上下文悬浮条、最小化任务胶囊不压住属性台滑块，且不穿透全屏弹窗的 `z-index`；
9. **无障碍优雅降级**：开启 `prefers-reduced-motion` 或 `prefers-reduced-transparency` 时瞬时平稳降级。

---

## 4. 延伸参考文档

- [references/concentric-geometry.md](../references/concentric-geometry.md) — 完整同心阶梯参数与常见破环案例
- [references/liquid-glass-optics.md](../references/liquid-glass-optics.md) — WebGPU/WebGL2/CSS 三级光学架构与昼夜参数表
- [references/motion-and-manipulation.md](../references/motion-and-manipulation.md) — 弹簧参数、透镜变形与画布直操交互规范
- [references/component-taxonomy.md](../references/component-taxonomy.md) — 21 动词组件选型表与 React 19 / 原生 Web 双路线对照
