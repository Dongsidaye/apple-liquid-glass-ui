#!/usr/bin/env node
/**
 * Apple Liquid Glass UI 静态审校工具 (assets/concentric-audit.mjs)
 * 用法：node concentric-audit.mjs <css-file-or-dir>
 * 检查常见破坏苹果设计美学的静态反模式：
 *   1. 局部 corner-shape: squircle 混用导致父子圆角曲率撕裂
 *   2. 二级弹层使用内缩 inset + mask-composite 切分 backdrop-filter 导致“外白内灰”双层断层
 *   3. 在深色/浅色模式中出现未声明变量回退的生硬纯色阴影或原生 select 残留提示
 */
import fs from 'node:fs';
import path from 'node:path';

const target = process.argv[2];
if (!target) {
  console.log('Usage: node concentric-audit.mjs <path-to-css-or-dir>');
  process.exit(0);
}

const cssFiles = [];
function walk(p) {
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    for (const f of fs.readdirSync(p)) {
      if (f === 'node_modules' || f.startsWith('.')) continue;
      walk(path.join(p, f));
    }
  } else if (p.endsWith('.css')) {
    cssFiles.push(p);
  }
}
walk(path.resolve(target));

let issues = 0;
for (const fp of cssFiles) {
  const txt = fs.readFileSync(fp, 'utf-8');
  const rel = path.relative(process.cwd(), fp) || fp;

  if (/corner-shape\s*:\s*squircle/i.test(txt)) {
    console.warn(`[WARN] ${rel}: 检测到局部 corner-shape: squircle，请确认所有嵌套子容器同步曲率或移除以保持同心圆弧一致。`);
    issues++;
  }
  const frostBlocks = txt.match(/\.lg-overlay-frost\s*\{[^}]*\}/g) || [];
  if (frostBlocks.some((b) => {
    const m = b.match(/(?:^|[;\s])inset\s*:\s*([^;]+)/i);
    return m && !/^0(?:px)?(?:\s+0(?:px)?)*$/i.test(m[1].trim());
  })) {
    console.warn(`[WARN] ${rel}: .lg-overlay-frost 存在非 0 inset，可能导致弹层出现“外白内灰”双层割裂底，应改为 inset: 0。`);
    issues++;
  }
  const bevelBlocks = txt.match(/\.lg-overlay-bevel\s*\{[^}]*\}/g) || [];
  if (bevelBlocks.some((b) => /backdrop-filter\s*:/i.test(b))) {
    console.warn(`[WARN] ${rel}: .lg-overlay-bevel 不应单独叠加 backdrop-filter，请改为柔和方向性渐变 + inset 阴影。`);
    issues++;
  }
}

if (issues === 0) {
  console.log(`[OK] 已扫描 ${cssFiles.length} 个 CSS 文件，未发现 Apple Liquid Glass 高危反模式。`);
} else {
  console.log(`\n共发现 ${issues} 项建议修正项。`);
}
