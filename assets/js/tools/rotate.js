/* rotate.js · 旋转 / 翻转 */
import { initTool, el, ICONS, downloadBlob, downloadZip } from '../core.js';
import { section } from '../ui.js';

initTool({
  id: 'rotate',
  title: '旋转 / 翻转',
  intro: '按 90° 旋转或水平、垂直镜像翻转。预览第一张图的效果，确认后一键应用到全部图片。',
  onLoad(ctx) {
    const { stage, panel, files, helpers } = ctx;
    const { makeCanvas, canvasToBlob, baseName, toast } = helpers;

    let rot = 0, flipH = false, flipV = false;

    /* ---- stage: live preview ---- */
    stage.innerHTML = '';
    const bar = el('div', { class: 'stage-bar' });
    bar.innerHTML = `<span class="count">预览第一张 · 将应用到全部 <b>${files.length}</b> 张</span><span class="grow"></span>`;
    const add = el('button', { class: 'mini', html: ICONS.plus + '添加更多' });
    add.addEventListener('click', () => ctx.openPicker());
    const clr = el('button', { class: 'mini', html: ICONS.x + '清空' });
    clr.addEventListener('click', () => { files.length = 0; location.reload(); });
    bar.append(add, clr);

    const wrap = el('div', { class: 'preview-wrap' });
    const canvas = el('canvas'); wrap.appendChild(canvas);
    stage.append(bar, wrap);

    ctx.onChange = () => { bar.querySelector('b').textContent = files.length; };

    function transform(source, sw, sh) {
      const swap = rot === 90 || rot === 270;
      const cw = swap ? sh : sw, ch = swap ? sw : sh;
      const c = makeCanvas(cw, ch); const g = c.getContext('2d');
      g.save();
      g.translate(cw / 2, ch / 2);
      g.rotate(rot * Math.PI / 180);
      g.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      g.drawImage(source, -sw / 2, -sh / 2, sw, sh);
      g.restore();
      return c;
    }

    function drawPreview() {
      const f = files[0];
      const c = transform(f.source, f.width, f.height);
      canvas.width = c.width; canvas.height = c.height;
      canvas.getContext('2d').drawImage(c, 0, 0);
    }
    drawPreview();

    /* ---- panel: transform controls ---- */
    const mk = (label, icon, fn) => { const b = el('button', { class: 'btn btn-ghost', html: icon + label }); b.addEventListener('click', () => { fn(); drawPreview(); }); return b; };
    const rotateIcon = ICONS.rotate;
    const flipIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4"/></svg>';

    const grid = el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } }, [
      mk('向左 90°', rotateIcon, () => (rot = (rot + 270) % 360)),
      mk('向右 90°', rotateIcon, () => (rot = (rot + 90) % 360)),
      mk('旋转 180°', rotateIcon, () => (rot = (rot + 180) % 360)),
      mk('复位', ICONS.x, () => { rot = 0; flipH = false; flipV = false; }),
      mk('水平翻转', flipIcon, () => (flipH = !flipH)),
      mk('垂直翻转', flipIcon, () => (flipV = !flipV)),
    ]);

    const actions = el('div', { class: 'actions' });
    const bar2 = el('div', { class: 'bar', style: { display: 'none' } }); const fill = el('i'); bar2.appendChild(fill);
    const runBtn = el('button', { class: 'btn btn-primary', html: ICONS.spark + '应用到全部并下载' });
    const hint = el('div', { class: 'hint-row', html: ICONS.check + '<span>多张图片会打包成 ZIP 下载</span>' });
    actions.append(bar2, runBtn, hint);

    runBtn.addEventListener('click', async () => {
      runBtn.disabled = true; bar2.style.display = 'block'; fill.style.width = '0%';
      const entries = []; let done = 0;
      for (const f of files) {
        const c = transform(f.source, f.width, f.height);
        const type = f.type === 'image/jpeg' ? 'image/jpeg' : (f.type.startsWith('image/') ? f.type : 'image/png');
        const blob = await canvasToBlob(c, type, type === 'image/png' ? undefined : 0.92);
        const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
        entries.push({ name: baseName(f.name) + '-rotated.' + ext, blob });
        done++; fill.style.width = Math.round(done / files.length * 100) + '%';
      }
      if (entries.length === 1) downloadBlob(entries[0].blob, entries[0].name);
      else await downloadZip(entries, 'rotated-images.zip');
      runBtn.disabled = false; setTimeout(() => (bar2.style.display = 'none'), 500);
      toast('已应用并下载', 'ok');
    });

    panel.append(section('变换'), grid, actions);
  },
});
