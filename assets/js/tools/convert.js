/* convert.js · 格式转换 */
import { initTool } from '../core.js';
import { setupBatch } from '../batch.js';
import { section, segmented, range, colorField } from '../ui.js';

initTool({
  id: 'convert',
  title: '格式转换',
  intro: '在 JPG、PNG、WebP 之间互相转换。转为 JPG 时可为透明区域指定填充底色。',
  onLoad(ctx) {
    const { panel, helpers } = ctx;
    const { makeCanvas, canvasToBlob, baseName } = helpers;

    let target = 'jpeg', quality = 90, bg = '#ffffff';

    const seg = segmented({
      label: '目标格式', value: 'jpeg',
      options: [{ v: 'jpeg', label: 'JPG' }, { v: 'png', label: 'PNG' }, { v: 'webp', label: 'WebP' }],
      onChange: (v) => {
        target = v;
        q.field.style.display = v === 'png' ? 'none' : 'flex';
        bgF.field.style.display = v === 'jpeg' ? 'flex' : 'none';
      },
    });
    const q = range({ label: '质量', min: 40, max: 100, step: 1, value: 90, fmt: (v) => v + '%', onInput: (v) => (quality = v) });
    const bgF = colorField({ label: 'JPG 透明区域底色', value: '#ffffff', onChange: (v) => (bg = v) });

    panel.append(section('转换设置'), seg.field, q.field, bgF.field);

    const processOne = async (f) => {
      const c = makeCanvas(f.width, f.height); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      const type = 'image/' + target;
      if (type === 'image/jpeg') { g.fillStyle = bg; g.fillRect(0, 0, f.width, f.height); }
      g.drawImage(f.source, 0, 0);
      const blob = await canvasToBlob(c, type, type === 'image/png' ? undefined : quality / 100);
      const ext = target === 'jpeg' ? 'jpg' : target;
      return { blob, name: baseName(f.name) + '.' + ext };
    };

    panel.appendChild(setupBatch(ctx, { runLabel: (n) => `转换 ${n} 张图片`, processOne, zipName: 'converted-images.zip', hint: 'PNG 保留透明，JPG 体积最小' }));
  },
});
