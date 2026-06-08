/* compress.js · 压缩图像 */
import { initTool } from '../core.js';
import { setupBatch } from '../batch.js';
import { section, range, segmented, checkbox, numberField } from '../ui.js';

initTool({
  id: 'compress',
  title: '压缩图像',
  intro: '在保持清晰度的前提下显著减小文件体积。拖入图片，调整质量，立即查看每张图的压缩效果。',
  onLoad(ctx) {
    const { panel, helpers } = ctx;
    const { makeCanvas, canvasToBlob, baseName } = helpers;

    let format = 'webp', quality = 80, limit = false, maxEdge = 2000;

    const fmt = segmented({
      label: '输出格式', value: 'webp',
      options: [{ v: 'webp', label: 'WebP' }, { v: 'jpeg', label: 'JPG' }, { v: 'keep', label: '保持原格式' }],
      onChange: (v) => { format = v; q.field.style.display = (v === 'keep') ? 'none' : 'flex'; },
    });
    const q = range({ label: '质量', min: 30, max: 95, step: 1, value: 80, fmt: (v) => v + '%', onInput: (v) => (quality = v) });
    const lim = checkbox({ label: '限制最大边长（缩小超大图）', onChange: (v) => { limit = v; edge.field.style.display = v ? 'flex' : 'none'; } });
    const edge = numberField({ label: '最大边长 (px)', value: 2000, min: 100, onInput: (v) => (maxEdge = +v || 2000) });
    edge.field.style.display = 'none';

    panel.append(section('压缩设置'), fmt.field, q.field, lim.field, edge.field);

    const processOne = async (f) => {
      let w = f.width, h = f.height;
      if (limit && Math.max(w, h) > maxEdge) { const s = maxEdge / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
      const c = makeCanvas(w, h); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      const type = format === 'keep' ? f.type : 'image/' + format;
      if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
      g.drawImage(f.source, 0, 0, w, h);
      const useQ = type === 'image/png' ? undefined : quality / 100;
      const blob = await canvasToBlob(c, type, useQ);
      const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
      return { blob, name: baseName(f.name) + '-min.' + ext };
    };

    panel.appendChild(setupBatch(ctx, {
      runLabel: (n) => `压缩 ${n} 张图片`,
      processOne, zipName: 'compressed-images.zip',
      hint: 'WebP 通常压得最小，JPG 兼容性最好',
    }));
  },
});
