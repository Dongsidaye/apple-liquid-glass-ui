/**
 * Apple Liquid Glass Spring & Optics Engine (Zero-Dependency ES Module)
 * 融合 Apple macOS Tahoe / iOS 26 触感美学与 bilalgursen/liquid-glass (MIT) 物理弹簧核心：
 * - stepSpring(): 无条件稳定的封闭解析阻尼弹簧（欠/临界/过阻尼全解析解）
 * - createRefractionMap(): 生成 ratio^8 边缘集中折射位移图（用于 SVG feDisplacementMap 兜底）
 * - upgradeLiquidSliders(): 接管原生 <input type="range">，静置磨砂 → 按压清透放大液滴 + 速度挤拉伸
 * - initLiquidButtonPull(): 为核心玻璃按钮挂载异相 X/Y 弹簧指针微牵引（±3.5px）
 */

export const SPRING_PRESETS = Object.freeze({
  PRESS:  { omega: 26, zeta: 0.58 },
  SLIDE:  { omega: 22, zeta: 0.68 },
  PULL_X: { omega: 17, zeta: 0.42 },
  PULL_Y: { omega: 12, zeta: 0.34 },
});

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 封闭解析阻尼弹簧步进（绝不因帧率波动发散）
 * @param {{ x: number, v: number }} s 状态对象（原地更新）
 * @param {number} target 目标值
 * @param {number} omega 角频率 ω (rad/s)
 * @param {number} zeta 阻尼比 ζ (<1 欠阻尼, =1 临界, >1 过阻尼)
 * @param {number} dt 时间步长 (秒，自动钳位 <= 0.05s)
 * @returns {boolean} 是否仍有显著动能（false 表示已收敛可停循环）
 */
export function stepSpring(s, target, omega, zeta, dt) {
  if (prefersReducedMotion()) {
    s.x = target;
    s.v = 0;
    return false;
  }
  const h = Math.min(Math.max(dt, 0), 0.05);
  const dx = s.x - target;
  if (Math.abs(dx) < 1e-4 && Math.abs(s.v) < 1e-4) {
    s.x = target;
    s.v = 0;
    return false;
  }
  if (zeta < 1) {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const e = Math.exp(-zeta * omega * h);
    const c = Math.cos(wd * h);
    const sn = Math.sin(wd * h);
    const a = dx;
    const b = (s.v + zeta * omega * dx) / wd;
    s.x = target + e * (a * c + b * sn);
    s.v = e * ((b * wd - a * zeta * omega) * c - (a * wd + b * zeta * omega) * sn);
  } else if (zeta > 1) {
    const sq = Math.sqrt(zeta * zeta - 1);
    const r1 = -omega * (zeta - sq);
    const r2 = -omega * (zeta + sq);
    const c2 = (s.v - r1 * dx) / (r2 - r1);
    const c1 = dx - c2;
    const e1 = Math.exp(r1 * h);
    const e2 = Math.exp(r2 * h);
    s.x = target + c1 * e1 + c2 * e2;
    s.v = c1 * r1 * e1 + c2 * r2 * e2;
  } else {
    const e = Math.exp(-omega * h);
    const a = dx;
    const b = s.v + omega * dx;
    s.x = target + (a + b * h) * e;
    s.v = (b - omega * (a + b * h)) * e;
  }
  return Math.abs(s.x - target) >= 1e-4 || Math.abs(s.v) >= 1e-4;
}

/**
 * 生成圆角矩形边缘集中折射位移图（data:image/png），供 SVG <feDisplacementMap> 使用
 * 中心保持中性灰 (128,128) 无畸变，边缘按 ratio^8 集中编码法线位移
 */
export function createRefractionMap(width, height, radius = Math.min(width, height) / 2, strength = 1) {
  const w = Math.max(8, Math.round(width));
  const h = Math.max(8, Math.round(height));
  const r = Math.min(radius, w / 2, h / 2);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;
  const hx = w / 2 - r;
  const hy = h / 2 - r;
  const maxDist = Math.max(1, Math.min(w, h) / 2);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - hx;
      const qy = Math.abs(py) - hy;
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const distOut = Math.hypot(ox, oy);
      const distIn = Math.min(Math.max(qx, qy), 0);
      const sdf = distOut + distIn - r;

      let nx = 0;
      let ny = 0;
      if (sdf < 0) {
        const edgeRatio = Math.max(0, Math.min(1, 1 + sdf / maxDist));
        const mag = Math.pow(edgeRatio, 8) * strength;
        if (distOut > 0.0001) {
          nx = (Math.sign(px) * ox) / distOut;
          ny = (Math.sign(py) * oy) / distOut;
        } else if (qx > qy) {
          nx = Math.sign(px);
        } else {
          ny = Math.sign(py);
        }
        nx *= mag;
        ny *= mag;
      }

      const idx = (y * w + x) * 4;
      data[idx]     = Math.max(0, Math.min(255, Math.round(128 + nx * 127)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * 127)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * 批量升级容器内所有原生 <input type="range"> 为“静磨砂 → 按清透”液态玻璃滑块
 * - 100% 保留原生 DOM 节点、ID、min/max/step 与 input/change 事件
 * - 自动监听程序化 `input.value = ...` 赋值并同步轨道与液滴位置
 * - 零空转：弹簧收敛后彻底停止 RAF
 */
export function upgradeLiquidSliders(root = document) {
  const inputs = root.querySelectorAll('input[type="range"]:not([data-lg-slider="1"])');
  const valDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

  inputs.forEach((input) => {
    input.dataset.lgSlider = '1';
    const wrap = document.createElement('div');
    wrap.className = 'lg-slider-wrap';
    const track = document.createElement('div');
    track.className = 'lg-slider-track';
    const fill = document.createElement('div');
    fill.className = 'lg-slider-fill';
    track.appendChild(fill);
    const lens = document.createElement('div');
    lens.className = 'lg-slider-lens';

    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(track);
    wrap.appendChild(lens);
    wrap.appendChild(input);

    const syncPct = () => {
      const min = parseFloat(input.min || '0');
      const max = parseFloat(input.max || '100');
      const val = parseFloat(input.value || String(min));
      const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
      wrap.style.setProperty('--pct', `${pct.toFixed(2)}%`);
    };
    syncPct();

    if (valDesc && valDesc.set && valDesc.get) {
      Object.defineProperty(input, 'value', {
        configurable: true,
        get() { return valDesc.get.call(this); },
        set(v) { valDesc.set.call(this, v); syncPct(); },
      });
    }

    const clearState = { x: 0, v: 0 };
    const squashState = { x: 0, v: 0 };
    let targetClear = 0;
    let targetSquash = 0;
    let lastClientX = null;
    let lastMoveTs = 0;
    let rafId = 0;
    let lastTs = 0;

    const tick = (ts) => {
      const dt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
      lastTs = ts;
      const aliveA = stepSpring(clearState, targetClear, SPRING_PRESETS.PRESS.omega, SPRING_PRESETS.PRESS.zeta, dt);
      const aliveB = stepSpring(squashState, targetSquash, SPRING_PRESETS.SLIDE.omega, SPRING_PRESETS.SLIDE.zeta, dt);
      targetSquash *= Math.pow(0.05, dt);

      const cl = Math.max(0, Math.min(1.25, clearState.x));
      const sq = Math.max(-0.22, Math.min(0.22, squashState.x));
      wrap.style.setProperty('--lens-clear', cl.toFixed(4));
      wrap.style.setProperty('--lens-sx', (1 + Math.abs(sq)).toFixed(4));
      wrap.style.setProperty('--lens-sy', (1 - Math.abs(sq) * 0.45).toFixed(4));

      if (aliveA || aliveB || Math.abs(targetSquash) > 0.002) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastTs = 0;
      }
    };
    const wake = () => { if (!rafId) rafId = requestAnimationFrame(tick); };

    input.addEventListener('input', syncPct);
    input.addEventListener('change', syncPct);
    input.addEventListener('pointerdown', (e) => {
      targetClear = 1;
      lastClientX = e.clientX;
      lastMoveTs = performance.now();
      wake();
    });
    input.addEventListener('pointermove', (e) => {
      if (targetClear < 0.5 || lastClientX == null) return;
      const now = performance.now();
      const dtMs = Math.max(4, now - lastMoveTs);
      const vx = ((e.clientX - lastClientX) / dtMs) * 1000;
      targetSquash = Math.max(-0.18, Math.min(0.18, vx * 0.00018));
      lastClientX = e.clientX;
      lastMoveTs = now;
      wake();
    });
    const release = () => {
      targetClear = 0;
      targetSquash = 0;
      lastClientX = null;
      wake();
    };
    input.addEventListener('pointerup', release);
    input.addEventListener('pointercancel', release);
    input.addEventListener('lostpointercapture', release);
  });
}

/**
 * 为关键玻璃按钮/胶囊挂载异相 X/Y 阻尼弹簧指针牵引（最大偏移 ±3.5px）
 * @param {string} selector CSS 选择器
 * @param {ParentNode} root 根节点
 * @param {number} maxPull 最大牵引像素（默认 3.5）
 */
export function initLiquidButtonPull(selector = '.lg-pull-btn', root = document, maxPull = 3.5) {
  const els = root.querySelectorAll(selector);
  els.forEach((el) => {
    if (el.dataset.lgPull === '1') return;
    el.dataset.lgPull = '1';
    const sx = { x: 0, v: 0 };
    const sy = { x: 0, v: 0 };
    const sp = { x: 0, v: 0 };
    let tx = 0;
    let ty = 0;
    let tp = 0;
    let rafId = 0;
    let lastTs = 0;

    const tick = (ts) => {
      const dt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
      lastTs = ts;
      const a = stepSpring(sx, tx, SPRING_PRESETS.PULL_X.omega, SPRING_PRESETS.PULL_X.zeta, dt);
      const b = stepSpring(sy, ty, SPRING_PRESETS.PULL_Y.omega, SPRING_PRESETS.PULL_Y.zeta, dt);
      const c = stepSpring(sp, tp, SPRING_PRESETS.PRESS.omega, SPRING_PRESETS.PRESS.zeta, dt);

      const scale = 1 - sp.x * 0.035;
      if (Math.abs(sx.x) < 0.02 && Math.abs(sy.x) < 0.02 && Math.abs(sp.x) < 0.002) {
        el.style.transform = '';
        el.classList.remove('is-pulling');
      } else {
        el.classList.add('is-pulling');
        el.style.transform = `translate3d(${sx.x.toFixed(2)}px, ${sy.x.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }

      if (a || b || c) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastTs = 0;
      }
    };
    const wake = () => { if (!rafId) rafId = requestAnimationFrame(tick); };

    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      tx = Math.max(-maxPull, Math.min(maxPull, nx * maxPull));
      ty = Math.max(-maxPull, Math.min(maxPull, ny * maxPull));
      wake();
    });
    el.addEventListener('pointerdown', () => { tp = 1; wake(); });
    el.addEventListener('pointerup', () => { tp = 0; wake(); });
    el.addEventListener('pointercancel', () => { tx = 0; ty = 0; tp = 0; wake(); });
    el.addEventListener('pointerleave', () => { tx = 0; ty = 0; tp = 0; wake(); });
  });
}
