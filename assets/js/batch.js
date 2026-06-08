/* ============================================================
   batch.js · shared "process all + download" flow for the
   batch tools (compress / convert / resize / rotate).
   ============================================================ */

import { el, ICONS, downloadBlob, downloadZip, formatBytes } from './core.js';

/**
 * setupBatch(ctx, opts)
 *   opts.runLabel(n)   -> string for the run button
 *   opts.processOne(f) -> async {blob, name}
 *   opts.zipName       -> string
 *   opts.hint          -> optional hint text
 * Returns the actions element (append it to the panel).
 */
export function setupBatch(ctx, opts) {
  const actions = el('div', { class: 'actions' });
  const bar = el('div', { class: 'bar', style: { display: 'none' } });
  const fill = el('i'); bar.appendChild(fill);
  const runBtn = el('button', { class: 'btn btn-primary' });
  const dlBtn = el('button', { class: 'btn btn-ghost', style: { display: 'none' } });
  dlBtn.innerHTML = ICONS.zip + '打包下载 (ZIP)';
  const hint = el('div', { class: 'hint-row', html: ICONS.check + '<span>' + (opts.hint || '处理后点任意缩略图可单独下载') + '</span>' });
  actions.append(bar, runBtn, dlBtn, hint);

  let results = null;

  const label = () => (opts.runLabel ? opts.runLabel(ctx.files.length) : `处理 ${ctx.files.length} 张图片`);
  function updateBtn() { runBtn.innerHTML = ICONS.spark + label(); }
  updateBtn();

  function attachPicks() {
    if (!results) return;
    const cards = ctx.stage.querySelectorAll('.thumb');
    cards.forEach((card, i) => {
      const f = ctx.files[i]; const r = f && results.get(f.id);
      if (!r) return;
      card.style.cursor = 'pointer';
      card.title = '点击下载';
      card.addEventListener('click', (e) => {
        if (e.target.closest('.rm')) return;
        downloadBlob(r.blob, r.name);
      });
    });
  }

  function showThumbs() { ctx.renderThumbs({ results }); attachPicks(); }

  // when files added/removed after first load
  ctx.onChange = () => { results = null; dlBtn.style.display = 'none'; updateBtn(); showThumbs(); };

  runBtn.addEventListener('click', async () => {
    if (!ctx.files.length) return;
    runBtn.disabled = true; dlBtn.style.display = 'none';
    bar.style.display = 'block'; fill.style.width = '0%';
    results = new Map();
    let done = 0;
    for (const f of ctx.files) {
      try {
        const out = await opts.processOne(f);
        results.set(f.id, { blob: out.blob, name: out.name, size: out.blob.size });
      } catch (err) {
        console.error(err);
      }
      done++; fill.style.width = Math.round(done / ctx.files.length * 100) + '%';
    }
    showThumbs();
    runBtn.disabled = false;
    setTimeout(() => { bar.style.display = 'none'; }, 500);

    // size summary
    let before = 0, after = 0;
    for (const f of ctx.files) { const r = results.get(f.id); if (r) { before += f.size; after += r.size; } }
    const pct = before ? Math.round((1 - after / before) * 100) : 0;
    dlBtn.style.display = 'flex';

    if (results.size > 1) {
      dlBtn.onclick = () => {
        const entries = ctx.files.filter(f => results.get(f.id)).map(f => ({ name: results.get(f.id).name, blob: results.get(f.id).blob }));
        downloadZip(entries, opts.zipName || 'pixtoolkit.zip');
      };
    } else {
      dlBtn.innerHTML = ICONS.download + '下载结果';
      dlBtn.onclick = () => { const f = ctx.files[0]; const r = results.get(f.id); if (r) downloadBlob(r.blob, r.name); };
    }

    ctx.helpers.toast(
      pct > 0 ? `完成！整体减小约 ${pct}%（${formatBytes(before)} → ${formatBytes(after)}）` : '处理完成！',
      'ok'
    );
  });

  // initial thumbnails
  showThumbs();
  return actions;
}
