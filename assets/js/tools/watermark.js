/* watermark.js · 添加水印 */
import { initTool, el, ICONS, downloadBlob, downloadZip } from '../core.js';
import { section, segmented, range, colorField, posGrid, checkbox } from '../ui.js';

const SANS = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
const PADF = 0.04; // padding as fraction of min(W,H)

initTool({
  id: 'watermark',
  title: '添加水印',
  intro: '为图片加上文字或图片水印,自定义位置、透明度、旋转与平铺。预览第一张,应用到全部。',
  onLoad(ctx) {
    const { stage, panel, files, helpers } = ctx;
    const { makeCanvas, canvasToBlob, baseName, loadImage, toast } = helpers;

    const o = { type: 'text', text: '© PixToolkit', sizePct: 6, color: '#ffffff', opacity: 0.5, pos: 'se', rot: 0, tile: false, logo: null, scalePct: 20 };

    /* ---- stage: live preview ---- */
    stage.innerHTML = '';
    const bar = el('div', { class: 'stage-bar' });
    bar.innerHTML = `<span class="count">预览第一张 · 将应用到全部 <b>${files.length}</b> 张</span><span class="grow"></span>`;
    const add = el('button', { class: 'mini', html: ICONS.plus + '添加更多' });
    add.addEventListener('click', () => ctx.openPicker());
    bar.appendChild(add);
    const wrap = el('div', { class: 'preview-wrap' });
    const canvas = el('canvas'); wrap.appendChild(canvas);
    stage.append(bar, wrap);
    ctx.onChange = () => { bar.querySelector('b').textContent = files.length; };

    /* ---- shared paint routine (used for preview + export) ---- */
    function paint(g, source, W, H) {
      g.clearRect(0, 0, W, H);
      g.drawImage(source, 0, 0, W, H);
      g.globalAlpha = o.opacity;
      const pad = PADF * Math.min(W, H);

      if (o.type === 'text' && o.text) {
        const fs = Math.max(10, o.sizePct / 100 * Math.min(W, H));
        g.font = `700 ${fs}px ${SANS}`;
        g.fillStyle = o.color;
        g.textBaseline = 'middle'; g.textAlign = 'center';
        g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = fs * 0.08;
        const tw = g.measureText(o.text).width;

        if (o.tile) {
          g.save();
          g.translate(W / 2, H / 2); g.rotate(-Math.PI / 6); g.translate(-W / 2, -H / 2);
          const stepX = tw + fs * 2.5, stepY = fs * 3;
          for (let y = -H; y < H * 2; y += stepY)
            for (let x = -W; x < W * 2; x += stepX)
              g.fillText(o.text, x + (Math.round(y / stepY) % 2 ? stepX / 2 : 0), y);
          g.restore();
        } else {
          const cx = o.pos[1] === 'w' || o.pos === 'w' ? pad + tw / 2
            : o.pos[1] === 'e' || o.pos === 'e' ? W - pad - tw / 2
              : W / 2;
          const cy = o.pos[0] === 'n' || o.pos === 'n' ? pad + fs / 2
            : o.pos[0] === 's' || o.pos === 's' ? H - pad - fs / 2
              : H / 2;
          g.save(); g.translate(cx, cy); g.rotate(o.rot * Math.PI / 180); g.fillText(o.text, 0, 0); g.restore();
        }
      } else if (o.type === 'image' && o.logo) {
        const lw = o.scalePct / 100 * W;
        const lh = lw * o.logo.height / o.logo.width;
        const x = o.pos[1] === 'w' || o.pos === 'w' ? pad : o.pos[1] === 'e' || o.pos === 'e' ? W - pad - lw : (W - lw) / 2;
        const y = o.pos[0] === 'n' || o.pos === 'n' ? pad : o.pos[0] === 's' || o.pos === 's' ? H - pad - lh : (H - lh) / 2;
        g.drawImage(o.logo.source, x, y, lw, lh);
      }
      g.globalAlpha = 1; g.shadowColor = 'transparent'; g.shadowBlur = 0;
    }

    function drawPreview() {
      const f = files[0];
      canvas.width = f.width; canvas.height = f.height;
      paint(canvas.getContext('2d'), f.source, f.width, f.height);
    }

    /* ---- panel controls ---- */
    const typeSeg = segmented({
      label: '水印类型', value: 'text',
      options: [{ v: 'text', label: '文字' }, { v: 'image', label: '图片' }],
      onChange: (v) => { o.type = v; textBlock.style.display = v === 'text' ? 'block' : 'none'; imgBlock.style.display = v === 'image' ? 'block' : 'none'; drawPreview(); },
    });

    // text controls
    const txtInp = el('input', { class: 'inp', type: 'text', value: o.text, placeholder: '输入水印文字' });
    txtInp.addEventListener('input', () => { o.text = txtInp.value; drawPreview(); });
    const txtField = el('div', { class: 'field' }, [el('label', {}, '水印文字'), txtInp]);
    const sizeR = range({ label: '文字大小', min: 2, max: 20, step: 0.5, value: o.sizePct, fmt: (v) => v + '%', onInput: (v) => { o.sizePct = v; drawPreview(); } });
    const colorF = colorField({ label: '颜色', value: o.color, onChange: (v) => { o.color = v; drawPreview(); } });
    const rotR = range({ label: '旋转角度', min: -45, max: 45, step: 1, value: o.rot, fmt: (v) => v + '°', onInput: (v) => { o.rot = v; drawPreview(); } });
    const tileF = checkbox({ label: '平铺铺满整张图片', onChange: (v) => { o.tile = v; posF.field.style.display = v ? 'none' : 'flex'; rotR.field.style.display = v ? 'none' : 'flex'; drawPreview(); } });
    const textBlock = el('div'); textBlock.append(txtField, sizeR.field, colorF.field, rotR.field, tileF.field);

    // image controls
    const logoInput = el('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
    document.body.appendChild(logoInput);
    const pickLogo = el('button', { class: 'btn btn-ghost', html: ICONS.upload + '选择水印图片', style: { width: '100%' } });
    pickLogo.addEventListener('click', () => logoInput.click());
    const logoName = el('div', { class: 'muted' }, '未选择');
    logoInput.addEventListener('change', async () => {
      const lf = logoInput.files[0]; if (!lf) return;
      o.logo = await loadImage(lf); logoName.textContent = lf.name; drawPreview();
    });
    const scaleR = range({ label: '水印大小', min: 5, max: 60, step: 1, value: o.scalePct, fmt: (v) => v + '%', onInput: (v) => { o.scalePct = v; drawPreview(); } });
    const imgBlock = el('div', { style: { display: 'none' } }); imgBlock.append(el('div', { class: 'field' }, [el('label', {}, '水印图片'), pickLogo, logoName]), scaleR.field);

    // shared opacity + position
    const opR = range({ label: '不透明度', min: 5, max: 100, step: 5, value: o.opacity * 100, fmt: (v) => v + '%', onInput: (v) => { o.opacity = v / 100; drawPreview(); } });
    const posF = posGrid({ label: '位置', value: o.pos, onChange: (v) => { o.pos = v; drawPreview(); } });

    /* ---- actions ---- */
    const actions = el('div', { class: 'actions' });
    const pbar = el('div', { class: 'bar', style: { display: 'none' } }); const fill = el('i'); pbar.appendChild(fill);
    const runBtn = el('button', { class: 'btn btn-primary', html: ICONS.spark + '应用到全部并下载' });
    const hint = el('div', { class: 'hint-row', html: ICONS.check + '<span>多张图片会打包成 ZIP 下载</span>' });
    actions.append(pbar, runBtn, hint);

    runBtn.addEventListener('click', async () => {
      if (o.type === 'image' && !o.logo) { toast('请先选择水印图片', 'err'); return; }
      runBtn.disabled = true; pbar.style.display = 'block'; fill.style.width = '0%';
      const entries = []; let done = 0;
      for (const f of files) {
        const c = makeCanvas(f.width, f.height);
        paint(c.getContext('2d'), f.source, f.width, f.height);
        const type = f.type === 'image/jpeg' ? 'image/jpeg' : (f.type.startsWith('image/') ? f.type : 'image/png');
        const blob = await canvasToBlob(c, type, type === 'image/png' ? undefined : 0.92);
        const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
        entries.push({ name: baseName(f.name) + '-wm.' + ext, blob });
        done++; fill.style.width = Math.round(done / files.length * 100) + '%';
      }
      if (entries.length === 1) downloadBlob(entries[0].blob, entries[0].name);
      else await downloadZip(entries, 'watermarked-images.zip');
      runBtn.disabled = false; setTimeout(() => (pbar.style.display = 'none'), 500);
      toast('已添加水印并下载', 'ok');
    });

    panel.append(section('水印设置'), typeSeg.field, textBlock, imgBlock, opR.field, posF.field, actions);
    drawPreview();
  },
});
