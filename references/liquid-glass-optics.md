# Apple 液态玻璃光学架构规范（Liquid Glass Optics）

真正的 Apple Liquid Glass 不是“白色半透明 + `blur(10px)` 糊一块”，而是基于真实物理折射、边缘弯月面光学聚焦、环境色耦合与单层无缝光学通透度构建的界面材质体系。本规范融合了实战工作台 WebGPU/WebGL2 管线与 [`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass)（MIT）的核心物理光学模型。

## 一、二级弹出菜单与浮层：整块一体式 4 层结构

### 经典反模式：双环切分导致“外白内灰”双层假玻璃
```css
/* ❌ 错误示范：把外圈 6px 单独挖空做亮框，中心 inset: 6px 另做重模糊 */
.bad-bevel { inset: 0; padding: 6px; backdrop-filter: blur(2px) brightness(1.06); mask-composite: exclude; }
.bad-frost { inset: 6px; backdrop-filter: blur(13px); }
```
该写法会在 `6px` 处产生一道极其生硬的边界：外圈 6px 发亮偏白，内部矩形因重度模糊底层文字而发灰，视觉上像“玻璃壳里套了块灰色纸板”。

### 正确做法：单块全幅连续玻璃体（Zero-Seam Single Slab）
DOM 结构严格按从底到顶顺序挂载在浮层内：
```html
<div class="lg-overlay-glass" aria-hidden="true">
  <div class="lg-overlay-frost"></div>  <!-- 底层：整块全幅连续模糊采样 -->
  <div class="lg-overlay-bevel"></div>  <!-- 顶层：柔和方向性折光高光（不被 frost 模糊） -->
</div>
<div class="lg-lens-scrim" aria-hidden="true"></div> <!-- 可读蒙层 + 内反光 -->
<div class="lg-lens-rim" aria-hidden="true"></div>   <!-- 1px 菲涅尔细边环 -->
<!-- 所有实际内容 z-index: 3 -->
```
核心要点：
1. `.lg-overlay-frost` 必须为 `inset: 0; border-radius: inherit;`，从最外缘到中心是一整块无缝 `backdrop-filter: blur(var(--overlay-blur)) saturate(195%)`。
2. `.lg-overlay-bevel` 必须排在 `.lg-overlay-frost` **之后**，仅使用平滑的斜向微光渐变与多层柔化 `inset box-shadow` 表达边缘玻璃厚度的光学亮晕，**绝不单独施加第二个 `backdrop-filter`**。
3. `.lg-lens-rim` 用 `padding: 1px` + `mask-composite: exclude` 仅画 `1px` 极细菲涅尔外缘高光，杜绝 2~3px 的厚重白雾框。

## 二、持久浮岛：WebGPU (WGSL) + WebGL2 (GLSL) + CSS 三级物理光学管线

对于顶部导航岛、左右侧栏、底部 Dock 等常驻悬浮面板，推荐使用单画布全视口 GPU 着色器统一渲染（零 DOM 克隆、零黑角伪影、60fps）：

### 1. 五大物理着色核心公式
1. **解析圆角矩形 SDF**：
   `sdRoundedBox(local, halfSize, radius)` 配合 `smoothstep(0.65, -0.65, d)` 实现 `1px` 完美亚像素抗锯齿，永不出现切角或黑边。
2. **弯月面幂次集中折射（Meniscus Edge-Concentrated Bend）**：
   相比普通 `smoothstep` 的均匀凸起，真实液滴玻璃的中央几乎平整、弯折集中在边缘 `bevelPx` 内。定义归一化边缘因子 `rimT = 1.0 - clamp(depth / bevelPx, 0.0, 1.0)`：
   - 表面斜率采用幂次曲线：`dome = pow(rimT, 1.65)`（数值越大，中央越平直、边缘折射越锐利通透）；
   - 由 SDF 解析梯度推导 3D 表面法线 `N`，按斯涅尔定律（`IOR = 1.52`）偏移 UV 采样背景，并叠加柯西 RGB 三通道微色散（红 `+` / 绿 `0` / 蓝 `-`）；
   - 中心区域叠加 9-Tap 渐进光学柔焦，边缘保留锐利折光过渡。
3. **对侧暖色光学焦散（Warm Opposite-Side Caustic）**：
   穿过曲面边缘的光线会在主光源对侧聚焦成一道柔暖亮弧：
   ```glsl
   float dirDiag = dot(grad, normalize(vec2(-0.66, -0.75)));
   float causticArc = pow(max(-dirDiag, 0.0), 2.2) * pow(rimT, 3.6);
   glassCol += vec3(1.0, 0.96, 0.90) * causticArc * (lightMode ? 0.14 : 0.22);
   ```
4. **保亮度按压辉光（Luminance-Preserving Press Glow）**：
   当浮岛或玻璃按钮被按下时，**切忌**直接做线性加法 `+ vec3(0.2)`（会把深色背景洗成灰白雾，失去通透感）。采用幂函数提亮：
   $$L' = L^{\frac{1}{1 + \text{pressGlow}}}$$
   ```glsl
   // 仅作用于 RGB，保留纯黑 (0^p = 0) 与纯白 (1^p = 1)，让中间调由内而外发光
   if (pressGlow > 0.002) {
     float lumExp = 1.0 / (1.0 + pressGlow * (lightMode ? 0.22 : 0.42));
     glassCol = pow(max(glassCol, vec3(0.0001)), vec3(lumExp));
   }
   ```
5. **UV 零错位与 Schlick 菲涅尔**：
   - 着色器内严格复现 CSS `background-size: cover` 的纵横比裁切矩阵，确保玻璃内外背景 0px 错位；
   - 叠加 Schlick 菲涅尔掠射反光 `F0 + (1 - F0) * pow(1 - N·V, 5)` 与跟随鼠标位置的动态 Blinn-Phong 边缘流光。

### 2. 三档光学材质预设

| 材质档位 | `bevel` | `refract` | `dispersion` | `blur` | `fresnel` | `spec` | 适用场景 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`thin` 轻盈薄晶（默认推荐）** | `8.0px` | `14.0px` | `0.22` | `1.4px` | `0.16` | `0.10` | 专业工作台、长期阅读与高频编辑，清透不抢戏 |
| **`regular` 标准液态** | `13.0px` | `22.0px` | `0.34` | `2.0px` | `0.24` | `0.14` | 通用工具与中等视觉表现力场景 |
| **`thick` 厚晶透镜** | `20.0px` | `34.0px` | `0.48` | `2.6px` | `0.34` | `0.20` | 展示型首页、强烈折光沉浸氛围 |

### 3. 零空转共享渲染循环（Zero-Idle-Cost Scheduling）
绝对不要无脑每帧 `requestAnimationFrame` 空转烧 GPU 电量：
- 仅在以下事件触发时调用 `markDirty()` 唤醒下一帧：鼠标移动（流光更新）、`pointerdown`/`pointerup`（按压辉光弹簧尚未收敛至 `< 0.001`）、视口缩放/滚动、背景底图或主题/通透度参数切换；
- 所有弹簧衰减结束且画面稳定后，自动停止 `requestAnimationFrame`，页面静置时 **GPU/CPU 占用归零**；
- 监听 `prefers-reduced-motion: reduce` 与 `prefers-reduced-transparency: reduce`，自动冻结弹簧或切回高对比安全样式。

### 4. 无 WebGL 时的 SVG 边缘位移图兜底（`ratio^8` Refraction Map）
当局部小组件（如悬浮徽章、滑块透镜）无法走全屏 GPU 画布但希望在 Chromium 中获得边缘折光时，可用 [assets/liquid-spring-engine.js](../assets/liquid-spring-engine.js) 内置的 `createRefractionMap(width, height, radius)` 动态生成 SVG `<feDisplacementMap>` 所需的 `data:image/png` 纹理：
- 沿圆角矩形法线方向，以 `ratio^8`（高次边缘集中函数）编码位移至 `R`（X 轴）与 `G`（Y 轴）通道（中值 `128` 代表零位移）；
- 既保证中心区域文字 100% 清晰无畸变，又在边缘呈现出微妙真实的玻璃折边。

## 三、昼夜双模与“背景柔化遮罩”系统

为什么很多液态玻璃界面看起来“花、乱、字看不清”？因为缺少**独立的背景柔化遮罩层**（`.studio-wall-veil`）：
- 将全视口背景拆为：`背景图 (z=0)` → `背景柔化遮罩 (z=1, rgba(veilRgb, veilAlpha) + blur(2px))` → `GPU 玻璃层 (z=2)` → `UI 浮岛 (z>=10)`。
- GPU 着色器内对背景纹理采样后同步执行 `mix(col, veilRgb, veilAlpha)`，确保浮岛内折射底色与主舞台背景 100% 统一。

### 实战验证的黄金默认参数（日间轻盈薄晶基准）
- **默认模式**：浅色日间模式（`data-ui-mode="light"`）
- **折射背景**：跟随当前作品/画布主底图（`sync-content`），无主图时降级为极简建筑冷暖微光渐变
- **光学玻璃材质**：`thin`（轻盈薄晶）
- **背景柔化遮罩 (`wallVeil`)**：`76%`（浅色 `veilRgb = 236, 243, 250`；深色 `veilRgb = 7, 10, 15`）
- **主浮岛晶透度 (`glassClear`)**：`84%`（映射 `--glass-scrim-scale = max(0.22, 1.35 - 0.84 * 1.12) ≈ 0.41`）
- **弹出菜单通透度 (`overlayClear`)**：`62%`（映射 `--overlay-alpha = 0.42`，`--overlay-blur = 13.4px`）
- **默认值版本迁移**：若 UI 默认参数使用 `localStorage` 持久化，迭代新默认配比时应增加一次性版本号键（如 `ui_defaults_ver`），防止旧缓存锁死老参数，同时保留用户后续手动微调。
