/* compress.js · 压缩图像
   - 改设置自动在本地重算预计大小(防抖)
   - 缩略图显示 原大小 → 预计大小 (↓xx%)
   - 点击缩略图预览(可对比原图),不直接下载
   - 导出文件名:保持原名 / 添加后缀
   - 保持原格式时若压不动则保留原图(绝不增大) */
import { initTool, el, ICONS, downloadBlob, downloadZip, formatBytes, baseName, openLightbox } from '../core.js';
import { section, range, segmented, checkbox, numberField, selectField } from '../ui.js';

initTool({
  id: 'compress',
  title: '压缩图像',
  intro: '在保持清晰度的前提下减小文件体积。改动设置会立即在本地重新估算大小,点缩略图可预览效果。',
  onLoad(ctx) {
    const { panel, files, helpers } = ctx;
    const { makeCanvas, canvasToBlob, toast } = helpers;

    const cfg = { format: 'webp', quality: 80, limit: false, maxEdge: 2000, naming: 'keep', suffix: '-min' };
    let results = new Map();   // id -> { blob, size, ext, url, fromOriginal }
    let estimating = false, runId = 0, timer = null;

    /* ---------- format / quality / size helpers ---------- */
    const KEEPABLE = ['image/jpeg', 'image/png', 'image/webp'];
    function targetType(f) {
      if (cfg.format === 'keep') return KEEPABLE.includes(f.type) ? f.type : 'image/png';
      return 'image/' + cfg.format;
    }
    const extOf = (type) => (type === 'image/jpeg' ? 'jpg' : type.split('/')[1]);
    function targetExt(f) {
      // keep-format on a normal image: preserve the original extension exactly (don't rename .jpeg -> .jpg)
      if (cfg.format === 'keep' && KEEPABLE.includes(f.type)) {
        const m = f.name.match(/\.([^.]+)$/);
        if (m) return m[1];
      }
      return extOf(targetType(f));
    }
    function outName(f) {
      const base = baseName(f.name);
      const nm = cfg.naming === 'suffix' ? base + (cfg.suffix || '') : base;
      return nm + '.' + targetExt(f);
    }

    async function encode(f) {
      let w = f.width, h = f.height;
      if (cfg.limit && Math.max(w, h) > cfg.maxEdge) { const s = cfg.maxEdge / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
      const c = makeCanvas(w, h); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      const type = targetType(f);
      if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
      g.drawImage(f.source, 0, 0, w, h);
      const blob = await canvasToBlob(c, type, type === 'image/png' ? undefined : cfg.quality / 100);
      return { blob, type };
    }

    /* ---------- live estimate (debounced) ---------- */
    function scheduleEstimate() { renderStage(); updateActions(); clearTimeout(timer); timer = setTimeout(runEstimate, 250); }
    async function runEstimate() {
      const my = ++runId; estimating = true; renderStage(); updateActions();
      const next = new Map();
      for (const f of files) {
        if (my !== runId) return;                 // superseded by newer run
        const { blob, type } = await encode(f);
        let useBlob = blob, fromOriginal = false;
        if (cfg.format === 'keep' && blob.size >= f.size) { useBlob = f.file; fromOriginal = true; } // never inflate
        next.set(f.id, { blob: useBlob, size: useBlob.size, ext: targetExt(f), url: URL.createObjectURL(useBlob), fromOriginal });
      }
      if (my !== runId) { for (const r of next.values()) URL.revokeObjectURL(r.url); return; }
      for (const r of results.values()) if (r.url) URL.revokeObjectURL(r.url);
      results = next; estimating = false; renderStage(); updateActions();
    }

    /* ---------- stage (thumbnails) ---------- */
    function preview(f) {
      const r = results.get(f.id); if (!r) return;
      const pct = Math.round((1 - r.size / f.size) * 100);
      openLightbox({
        url: r.url, title: outName(f),
        subtitle: `${formatBytes(f.size)} → ${formatBytes(r.size)}${pct !== 0 ? ` (${pct > 0 ? '减小' : '增大'} ${Math.abs(pct)}%)` : ''}${r.fromOriginal ? ' · 已保留原图' : ''}`,
        blob: r.blob, downloadName: outName(f),
        compareUrl: f.url, compareLabel: '查看原图',
      });
    }

    function renderStage() {
      const stage = ctx.stage; stage.innerHTML = '';
      const bar = el('div', { class: 'stage-bar' });
      bar.innerHTML = `<span class="count"><b>${files.length}</b> 张图片</span>${estimating ? '<span class="muted" style="margin-left:12px">正在估算大小…</span>' : ''}<span class="grow"></span>`;
      const add = el('button', { class: 'mini', html: ICONS.plus + '添加更多' }); add.addEventListener('click', () => ctx.openPicker());
      const clr = el('button', { class: 'mini', html: ICONS.x + '清空' }); clr.addEventListener('click', () => ctx.reset());
      bar.append(add, clr);

      const grid = el('div', { class: 'thumbs' });
      for (const f of files) {
        const r = results.get(f.id);
        const card = el('div', { class: 'thumb' });
        let szHtml;
        if (r) {
          const pct = Math.round((1 - r.size / f.size) * 100);
          const tag = pct > 0 ? `↓${pct}%` : pct < 0 ? `↑${-pct}%` : '';
          szHtml = `${formatBytes(f.size)} <span class="arrow">→</span> <b>${formatBytes(r.size)}</b>${tag ? ` (${tag})` : ''}${r.fromOriginal ? ' · 原图更小' : ''}`;
        } else szHtml = `${formatBytes(f.size)} · 估算中…`;
        card.innerHTML = `
          ${r ? `<div class="badge-done">${ICONS.check}</div>` : ''}
          <button class="rm" title="移除">${ICONS.x}</button>
          <div class="img-box"><img src="${f.url}" alt=""></div>
          <div class="meta"><div class="nm">${outName(f)}</div><div class="sz">${szHtml}</div></div>`;
        if (r) { card.style.cursor = 'zoom-in'; card.title = '点击预览'; }
        card.querySelector('.rm').addEventListener('click', (e) => {
          e.stopPropagation();
          const i = files.indexOf(f); if (i >= 0) files.splice(i, 1);
          if (!files.length) { ctx.reset(); return; }
          scheduleEstimate();
        });
        card.addEventListener('click', (e) => { if (e.target.closest('.rm')) return; preview(f); });
        grid.appendChild(card);
      }
      stage.append(bar, grid);
    }

    /* ---------- controls ---------- */
    const fmt = segmented({
      label: '输出格式', value: 'webp',
      options: [{ v: 'webp', label: 'WebP' }, { v: 'jpeg', label: 'JPG' }, { v: 'png', label: 'PNG' }, { v: 'keep', label: '保持原格式' }],
      onChange: (v) => { cfg.format = v; q.field.style.display = v === 'png' ? 'none' : 'flex'; tip.style.display = v === 'keep' ? 'flex' : 'none'; scheduleEstimate(); },
    });
    const q = range({ label: '质量', min: 30, max: 95, step: 1, value: 80, fmt: (v) => v + '%', onInput: (v) => { cfg.quality = v; scheduleEstimate(); } });
    const tip = el('div', { class: 'hint-row', style: { display: 'none' }, html: ICONS.spark + '<span>PNG 为无损格式,保持原格式时几乎压不动;想显著减小请选 WebP 或 JPG。</span>' });

    const lim = checkbox({ label: '限制最大边长（缩小超大图）', onChange: (v) => { cfg.limit = v; edge.field.style.display = v ? 'flex' : 'none'; scheduleEstimate(); } });
    const edge = numberField({ label: '最大边长 (px)', value: 2000, min: 100, onInput: (v) => { cfg.maxEdge = +v || 2000; scheduleEstimate(); } });
    edge.field.style.display = 'none';

    const naming = selectField({
      label: '导出文件名', value: 'keep',
      options: [{ v: 'keep', label: '保持原文件名' }, { v: 'suffix', label: '添加后缀' }],
      onChange: (v) => { cfg.naming = v; suffixField.style.display = v === 'suffix' ? 'flex' : 'none'; renderStage(); },
    });
    const suffixInp = el('input', { class: 'inp', type: 'text', value: '-min' });
    suffixInp.addEventListener('input', () => { cfg.suffix = suffixInp.value; renderStage(); });
    const suffixField = el('div', { class: 'field', style: { display: 'none' } }, [el('label', {}, '名称后缀'), suffixInp]);

    /* ---------- actions ---------- */
    const actions = el('div', { class: 'actions' });
    const dlBtn = el('button', { class: 'btn btn-primary' });
    const hint = el('div', { class: 'hint-row', html: ICONS.check + '<span>改设置自动重算 · 点缩略图预览 · 换格式时扩展名会自动调整</span>' });
    actions.append(dlBtn, hint);
    dlBtn.addEventListener('click', async () => {
      const ready = files.filter((f) => results.get(f.id));
      if (!ready.length) return;
      if (ready.length === 1) { const f = ready[0]; downloadBlob(results.get(f.id).blob, outName(f)); }
      else { await downloadZip(ready.map((f) => ({ name: outName(f), blob: results.get(f.id).blob })), 'compressed-images.zip'); }
    });
    function updateActions() {
      const n = files.length;
      dlBtn.disabled = estimating || !n;
      dlBtn.innerHTML = ICONS.download + (n > 1 ? ` 打包下载 (ZIP)` : ` 下载结果`);
    }

    panel.append(section('压缩设置'), fmt.field, q.field, tip, lim.field, edge.field, naming.field, suffixField, actions);

    /* re-estimate when files added later */
    ctx.onChange = () => scheduleEstimate();

    /* initial run */
    scheduleEstimate();
  },
});
