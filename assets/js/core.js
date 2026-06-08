/* ============================================================
   core.js · shared library for every page
   - TOOLS registry + icon set
   - shell (header/footer) injection
   - image loading & canvas helpers
   - download / zip / toast
   - initTool(): builds the standard workspace + dropzone
   ============================================================ */

import { createZip } from './zip.js';

/* ---------- icon set (inline SVG, stroke-based) ---------- */
export const ICONS = {
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M12 18v3M5 12H2M22 12h-3M6 6l-2-2M20 20l-2-2M6 18l-2 2M20 4l-2 2"/><circle cx="12" cy="12" r="3.2"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z"/><path d="m9 12 2 2 4-4"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 16v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
  zip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v3M12 8v2M12 12v2M12 16h.01"/></svg>',
  /* tool icons */
  compress: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3v4M9 17v4M3 9h4M17 9h4M3 15h4M17 15h4M15 3v4M15 17v4"/><rect x="8" y="8" width="8" height="8" rx="1.5"/></svg>',
  resize: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M14 10l5-5M19 9V5h-4M10 14l-5 5M5 15v4h4"/></svg>',
  crop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v16h16M2 6h16v16"/></svg>',
  convert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
  rotate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>',
  watermark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 15l3-4 2 2.5L15 10l2 5"/><circle cx="8.5" cy="8" r="1.3"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  api: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9l-4 3 4 3M16 9l4 3-4 3M14 6l-4 12"/></svg>',
};

/* ---------- tool registry (single source of truth) ---------- */
const HUE = { optimize: 'var(--c-optimize)', edit: 'var(--c-edit)', convert: 'var(--c-convert)', secure: 'var(--c-secure)' };
const CAT_LABEL = { optimize: '优化', edit: '编辑', convert: '转换', secure: '安全' };

export const TOOLS = [
  { id: 'compress',  href: 'compress.html',  cat: 'optimize', icon: 'compress',  title: '压缩图像',   tag: '常用',
    desc: '在保持清晰度的同时大幅减小 JPG、PNG、WebP 文件体积。' },
  { id: 'resize',    href: 'resize.html',    cat: 'edit',     icon: 'resize',    title: '调整尺寸',
    desc: '按像素或百分比批量改变图片大小，可锁定宽高比。' },
  { id: 'crop',      href: 'crop.html',      cat: 'edit',     icon: 'crop',      title: '裁剪图片',
    desc: '拖拽裁剪框自由取景，支持 1:1、16:9 等常用比例。' },
  { id: 'convert',   href: 'convert.html',   cat: 'convert',  icon: 'convert',   title: '格式转换',
    desc: '在 JPG、PNG、WebP 之间互转，批量处理一键完成。' },
  { id: 'rotate',    href: 'rotate.html',    cat: 'edit',     icon: 'rotate',    title: '旋转 / 翻转',
    desc: '批量旋转 90°、180°，或水平、垂直镜像翻转。' },
  { id: 'watermark', href: 'watermark.html', cat: 'secure',   icon: 'watermark', title: '添加水印',
    desc: '为图片加上文字或图片水印，自定义位置、透明度与平铺。' },
];

export const toolHue = (cat) => HUE[cat] || 'var(--accent)';
export const catLabel = (cat) => CAT_LABEL[cat] || cat;

/* ---------- tiny DOM helper ---------- */
export function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'html') n.innerHTML = v;
    else if (k === 'class') n.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v);
  }
  for (const c of [].concat(children)) {
    if (c == null) continue;
    n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return n;
}

/* ---------- formatting helpers ---------- */
export function formatBytes(b) {
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB';
  return (b / 1024 / 1024).toFixed(2) + ' MB';
}
export const baseName = (n) => n.replace(/\.[^.]+$/, '');
export const changeExt = (n, ext) => baseName(n) + '.' + ext;

/* ---------- image loading (EXIF-orientation aware) ---------- */
export async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    if ('createImageBitmap' in window) {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bmp, width: bmp.width, height: bmp.height, url };
    }
  } catch (_) { /* fall through */ }
  const img = await new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im); im.onerror = () => rej(new Error('decode failed'));
    im.src = url;
  });
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, url };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}

export function canvasToBlob(canvas, type = 'image/png', quality) {
  return new Promise((res) => canvas.toBlob((b) => res(b), type, quality));
}

/* ---------- download helpers ---------- */
export function downloadBlob(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function downloadZip(entries, zipName = 'pixtoolkit.zip') {
  const blob = await createZip(entries);
  downloadBlob(blob, zipName);
}

/* ---------- toast ---------- */
let toastHost;
export function toast(msg, kind = '') {
  if (!toastHost) { toastHost = el('div', { class: 'toast-host' }); document.body.appendChild(toastHost); }
  const ic = kind === 'ok' ? ICONS.check : kind === 'err' ? ICONS.x : ICONS.spark;
  const t = el('div', { class: 'toast ' + kind, html: ic + '<span></span>' });
  t.querySelector('span').textContent = msg;
  toastHost.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 2600);
}

/* ---------- shell: header + footer ---------- */
export function mountShell(activeId) {
  const head = el('header', { class: 'site-head' });
  head.innerHTML = `
    <div class="wrap">
      <a class="brand" href="index.html" aria-label="PixToolkit 首页">
        <span class="mark">${ICONS.spark}</span>
        <span class="name">Pix<b>Toolkit</b></span>
      </a>
      <span class="head-spacer"></span>
      <a class="head-link hide-sm" href="index.html">全部工具</a>
      <span class="badge-private">${ICONS.shield}<span>本地处理 · 不上传</span></span>
    </div>`;

  const cols = TOOLS.map(t => `<a href="${t.href}">${t.title}</a>`).join('');
  const foot = el('footer', { class: 'site-foot' });
  foot.innerHTML = `
    <div class="wrap">
      <div class="foot-top">
        <div class="foot-about">
          <a class="brand" href="index.html"><span class="mark">${ICONS.spark}</span><span class="name">Pix<b>Toolkit</b></span></a>
          <p>免费的在线图片工具集。所有处理都在你的浏览器本地完成，图片绝不上传到服务器，安全又快速。</p>
        </div>
        <div class="foot-cols">
          <div class="foot-col"><h4>工具</h4>${cols}</div>
          <div class="foot-col"><h4>关于</h4>
            <a href="index.html">首页</a>
            <a href="index.html#why">为什么本地处理</a>
            <a href="index.html#tools">浏览全部</a>
          </div>
        </div>
      </div>
      <div class="foot-bottom">
        <span>© ${new Date().getFullYear()} PixToolkit · 你的本地图片工作台</span>
        <span>100% 浏览器端 · 无需注册</span>
      </div>
    </div>`;

  document.body.prepend(head);
  document.body.appendChild(foot);
  return { head, foot };
}

/* ---------- lightbox / image preview ---------- */
export function openLightbox({ url, title, subtitle, blob, downloadName, compareUrl, compareLabel }) {
  const ov = el('div', { class: 'lightbox' });
  ov.innerHTML = `
    <div class="lb-inner">
      <div class="lb-bar">
        <div><div class="lb-title"></div><div class="lb-sub"></div></div>
        <div class="lb-actions"></div>
      </div>
      <div class="lb-stage"><img src="${url}" alt=""></div>
    </div>`;
  ov.querySelector('.lb-title').textContent = title || '预览';
  ov.querySelector('.lb-sub').textContent = subtitle || '';
  const acts = ov.querySelector('.lb-actions');
  const img = ov.querySelector('.lb-stage img');

  if (compareUrl) {
    let showing = 'after';
    const cmp = el('button', { class: 'btn btn-ghost btn-sm' }, compareLabel || '查看原图');
    cmp.addEventListener('click', () => {
      showing = showing === 'after' ? 'before' : 'after';
      img.src = showing === 'after' ? url : compareUrl;
      cmp.textContent = showing === 'after' ? (compareLabel || '查看原图') : '查看压缩后';
    });
    acts.appendChild(cmp);
  }
  if (blob && downloadName) {
    const b = el('button', { class: 'btn btn-primary btn-sm', html: ICONS.download + '下载' });
    b.addEventListener('click', () => downloadBlob(blob, downloadName));
    acts.appendChild(b);
  }
  const close = el('button', { class: 'btn btn-ghost btn-sm', html: ICONS.x + '关闭' });
  close.addEventListener('click', () => destroy());
  acts.appendChild(close);

  function destroy() { ov.remove(); window.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') destroy(); }
  ov.addEventListener('click', (e) => { if (e.target === ov) destroy(); });
  window.addEventListener('keydown', onKey);
  document.body.appendChild(ov);
  return destroy;
}

/* ============================================================
   initTool(config): standard workspace + dropzone + intake
   config = {
     id, title, intro, accept='image/*', multiple=true,
     onLoad(ctx)   // fired once after first successful load
   }
   ctx = { stage, panel, files, helpers, renderThumbs(opts), openPicker(),
           onChange (settable) , process helpers }
   ============================================================ */
export function initTool(config) {
  const tool = TOOLS.find(t => t.id === config.id) || {};
  const hue = toolHue(tool.cat);
  mountShell(config.id);

  const app = document.getElementById('app') || document.body.appendChild(el('div', { id: 'app' }));

  const main = el('main', { class: 'ws wrap' });
  main.style.setProperty('--hue', hue);

  const head = el('div', { class: 'ws-head' });
  head.innerHTML = `
    <a class="back" href="index.html">${ICONS.back}返回全部工具</a>
    <div class="title-row">
      <span class="ic">${ICONS[tool.icon] || ICONS.spark}</span>
      <h1>${config.title}</h1>
    </div>
    <p class="intro">${config.intro || ''}</p>`;

  const stage = el('section', { class: 'stage' });
  const panel = el('aside', { class: 'panel', id: 'panel' });
  const body = el('div', { class: 'ws-body' + (config.noPanel ? ' no-panel' : '') }, config.noPanel ? [stage] : [stage, panel]);

  main.append(head, body);
  app.appendChild(main);

  /* ---- file intake ---- */
  const files = [];
  const accept = config.accept || 'image/*';
  const multiple = config.multiple !== false;
  const input = el('input', { type: 'file', accept, multiple, style: { display: 'none' } });
  document.body.appendChild(input);

  let loaded = false;
  const ctx = {
    stage, panel, files, hue,
    helpers: { loadImage, makeCanvas, canvasToBlob, downloadBlob, downloadZip, formatBytes, baseName, changeExt, el, toast, ICONS },
    openPicker: () => input.click(),
    onChange: null,
    renderThumbs,
  };

  function drawDropzone() {
    stage.innerHTML = '';
    const dz = el('div', { class: 'dz' });
    dz.innerHTML = `
      <div class="dz-ic">${ICONS.upload}</div>
      <h3>把图片拖到这里</h3>
      <p>或点击选择文件${multiple ? '（支持多选）' : ''} · 也可直接 Ctrl/⌘+V 粘贴</p>
      <span class="btn btn-primary dz-cta">${ICONS.plus}选择图片</span>
      <span class="hint">JPG · PNG · WebP · GIF · 图片不会离开你的设备</span>`;
    dz.addEventListener('click', () => input.click());
    stage.appendChild(dz);

    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('hot'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('hot'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('hot'); intake(e.dataTransfer.files); });
  }

  async function intake(fileList) {
    const imgs = [...fileList].filter(f => f.type.startsWith('image/'));
    if (!imgs.length) { toast('请选择图片文件', 'err'); return; }
    const take = multiple ? imgs : imgs.slice(0, 1);
    if (!multiple) files.length = 0;

    let ok = 0;
    for (const f of take) {
      try {
        const im = await loadImage(f);
        files.push({ id: Math.random().toString(36).slice(2), file: f, name: f.name, type: f.type, size: f.size, ...im });
        ok++;
      } catch (_) { toast('无法读取：' + f.name, 'err'); }
    }
    if (!ok) return;

    if (!loaded) {
      loaded = true;
      stage.innerHTML = '';
      panel.innerHTML = '';
      config.onLoad && config.onLoad(ctx);
    } else if (typeof ctx.onChange === 'function') {
      ctx.onChange();
    }
    toast(`已添加 ${ok} 张图片`, 'ok');
  }

  input.addEventListener('change', () => { intake(input.files); input.value = ''; });

  function reset() {
    files.length = 0; loaded = false; ctx.onChange = null;
    panel.innerHTML = ''; drawDropzone();
  }
  ctx.reset = () => reset();

  /* global paste support */
  window.addEventListener('paste', (e) => {
    const items = [...(e.clipboardData?.items || [])].filter(i => i.type.startsWith('image/'));
    if (items.length) intake(items.map(i => i.getAsFile()).filter(Boolean));
  });

  /* default thumbnail grid renderer for batch tools.
     results: Map(id -> {blob, name, size}) for after-state display */
  function renderThumbs(opts = {}) {
    const { container = stage, results = null, showRemove = true, onRemove } = opts;
    container.innerHTML = '';

    const bar = el('div', { class: 'stage-bar' });
    bar.innerHTML = `<span class="count"><b>${files.length}</b> 张图片</span><span class="grow"></span>`;
    if (multiple) {
      const add = el('button', { class: 'mini', html: ICONS.plus + '添加更多' });
      add.addEventListener('click', () => input.click());
      bar.appendChild(add);
    }
    const clr = el('button', { class: 'mini', html: ICONS.x + '清空' });
    clr.addEventListener('click', () => reset());
    bar.appendChild(clr);
    container.appendChild(bar);

    const grid = el('div', { class: 'thumbs' });
    for (const f of files) {
      const r = results && results.get(f.id);
      const card = el('div', { class: 'thumb' });
      const done = r ? `<div class="badge-done">${ICONS.check}</div>` : '';
      let sz = `<div class="sz">${formatBytes(f.size)}</div>`;
      if (r) {
        const pct = Math.round((1 - r.size / f.size) * 100);
        const tag = pct > 0 ? `↓${pct}%` : `${pct}%`;
        sz = `<div class="sz">${formatBytes(f.size)} <span class="arrow">→</span> <b>${formatBytes(r.size)}</b> ${pct !== 0 ? `(${tag})` : ''}</div>`;
      }
      card.innerHTML = `
        ${done}
        ${showRemove ? `<button class="rm" title="移除">${ICONS.x}</button>` : ''}
        <div class="img-box"><img src="${f.url}" alt=""></div>
        <div class="meta"><div class="nm">${r ? r.name : f.name}</div>${sz}</div>`;
      if (showRemove) card.querySelector('.rm').addEventListener('click', () => {
        const i = files.indexOf(f); if (i >= 0) files.splice(i, 1);
        if (!files.length) { reset(); }
        else (onRemove || renderThumbs)(opts);
      });
      grid.appendChild(card);
    }
    container.appendChild(grid);
  }

  drawDropzone();
  return ctx;
}
