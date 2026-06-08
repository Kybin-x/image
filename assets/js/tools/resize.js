/* resize.js · 调整尺寸 */
import { initTool } from '../core.js';
import { setupBatch } from '../batch.js';
import { section, segmented, range, dualNumber, checkbox } from '../ui.js';

initTool({
  id: 'resize',
  title: '调整尺寸',
  intro: '按百分比或目标像素批量缩放图片。锁定宽高比时图片会等比适配到指定方框内。',
  onLoad(ctx) {
    const { panel, helpers, files } = ctx;
    const { makeCanvas, canvasToBlob, baseName, changeExt } = helpers;

    let mode = 'percent', pct = 50, lock = true, pxW = files[0].width, pxH = files[0].height;

    const seg = segmented({
      label: '调整方式', value: 'percent',
      options: [{ v: 'percent', label: '按百分比' }, { v: 'pixel', label: '按像素' }],
      onChange: (v) => { mode = v; pctF.field.style.display = v === 'percent' ? 'flex' : 'none'; pxBlock.style.display = v === 'pixel' ? 'block' : 'none'; },
    });

    const pctF = range({ label: '缩放比例', min: 5, max: 200, step: 5, value: 50, fmt: (v) => v + '%', onInput: (v) => (pct = v) });

    const dual = dualNumber({
      label: '目标尺寸 (px)', av: files[0].width, bv: files[0].height,
      onA: (v) => { pxW = +v || 0; if (lock && pxW) { pxH = Math.round(pxW * files[0].height / files[0].width); dual.ib.value = pxH; } },
      onB: (v) => { pxH = +v || 0; if (lock && pxH) { pxW = Math.round(pxH * files[0].width / files[0].height); dual.ia.value = pxW; } },
    });
    const lockF = checkbox({ label: '锁定宽高比（等比缩放）', checked: true, onChange: (v) => (lock = v) });
    const pxBlock = document.createElement('div'); pxBlock.append(dual.field, lockF.field); pxBlock.style.display = 'none';

    panel.append(section('尺寸设置'), seg.field, pctF.field, pxBlock);

    const processOne = async (f) => {
      let w = f.width, h = f.height;
      if (mode === 'percent') { w = f.width * pct / 100; h = f.height * pct / 100; }
      else {
        if (lock) {
          const sw = pxW ? pxW / f.width : Infinity;
          const sh = pxH ? pxH / f.height : Infinity;
          let s = Math.min(sw, sh); if (!isFinite(s)) s = 1;
          w = f.width * s; h = f.height * s;
        } else { w = pxW || f.width; h = pxH || f.height; }
      }
      w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
      const c = makeCanvas(w, h); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      const type = f.type === 'image/jpeg' ? 'image/jpeg' : (f.type.startsWith('image/') ? f.type : 'image/png');
      if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
      g.drawImage(f.source, 0, 0, w, h);
      const blob = await canvasToBlob(c, type, type === 'image/png' ? undefined : 0.92);
      const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
      return { blob, name: baseName(f.name) + `-${w}x${h}.` + ext };
    };

    panel.appendChild(setupBatch(ctx, { runLabel: (n) => `调整 ${n} 张图片`, processOne, zipName: 'resized-images.zip', hint: '同一设置会应用到所有图片' }));
  },
});
