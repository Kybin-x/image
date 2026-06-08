/* crop.js · 裁剪图片 (interactive) */
import { initTool, el, ICONS, downloadBlob } from '../core.js';
import { section, chips, selectField } from '../ui.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const MIN = 0.04;

initTool({
  id: 'crop',
  title: '裁剪图片',
  intro: '拖动裁剪框自由取景，或选择固定比例。所有计算在本地完成，输出与原图同分辨率。',
  multiple: false,
  onLoad(ctx) {
    const { stage, panel, files, helpers } = ctx;
    const { makeCanvas, canvasToBlob, baseName, toast } = helpers;
    const f = files[0];
    const W = f.width, H = f.height;

    let crop = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    let aspect = null;     // null = free; else w/h in pixels
    let outFmt = 'keep';

    /* ---- stage ---- */
    stage.innerHTML = '';
    const bar = el('div', { class: 'stage-bar' });
    bar.innerHTML = `<span class="count"><b id="dims"></b></span><span class="grow"></span>`;
    const re = el('button', { class: 'mini', html: ICONS.x + '重新选择' });
    re.addEventListener('click', () => { files.length = 0; location.reload(); });
    bar.appendChild(re);

    const wrap = el('div', { class: 'preview-wrap' });
    const host = el('div', { class: 'crop-host' });
    const canvas = el('canvas'); canvas.width = W; canvas.height = H;
    canvas.getContext('2d').drawImage(f.source, 0, 0);
    const box = el('div', { class: 'crop-box' });
    box.innerHTML = `
      <div class="grid-l v" style="left:33.33%"></div><div class="grid-l v" style="left:66.66%"></div>
      <div class="grid-l h" style="top:33.33%"></div><div class="grid-l h" style="top:66.66%"></div>
      <div class="hd nw"></div><div class="hd ne"></div><div class="hd sw"></div><div class="hd se"></div>`;
    host.append(canvas, box);
    wrap.appendChild(host);
    stage.append(bar, wrap);
    const dims = bar.querySelector('#dims');

    function render() {
      box.style.left = crop.x * 100 + '%';
      box.style.top = crop.y * 100 + '%';
      box.style.width = crop.w * 100 + '%';
      box.style.height = crop.h * 100 + '%';
      dims.textContent = `${Math.round(crop.w * W)} × ${Math.round(crop.h * H)} px`;
    }

    /* ---- pointer drag (move + 4 corners) ---- */
    let drag = null;
    const rect = () => canvas.getBoundingClientRect();

    function onDown(e, mode) {
      e.preventDefault();
      drag = { mode, sx: e.clientX, sy: e.clientY, start: { ...crop } };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    }
    function onMove(e) {
      if (!drag) return;
      const r = rect();
      const dx = (e.clientX - drag.sx) / r.width;
      const dy = (e.clientY - drag.sy) / r.height;
      const s = drag.start;
      if (drag.mode === 'move') {
        crop = { ...s, x: clamp(s.x + dx, 0, 1 - s.w), y: clamp(s.y + dy, 0, 1 - s.h) };
      } else {
        // anchor = opposite corner, (sx,sy) = extension direction
        const A = { se: [s.x, s.y, 1, 1], nw: [s.x + s.w, s.y + s.h, -1, -1], ne: [s.x, s.y + s.h, 1, -1], sw: [s.x + s.w, s.y, -1, 1] }[drag.mode];
        const [ax, ay, ex, ey] = A;
        const maxW = ex > 0 ? 1 - ax : ax;
        const maxH = ey > 0 ? 1 - ay : ay;
        let w = clamp(s.w + ex * dx, MIN, maxW);
        let h = clamp(s.h + ey * dy, MIN, maxH);
        if (aspect) {
          const fr = aspect * (H / W);          // target w/h in fraction units
          w = Math.min(w, maxH * fr);
          h = w / fr;
          if (h > maxH) { h = maxH; w = h * fr; }
          w = Math.max(w, MIN); h = Math.max(h, MIN);
        }
        crop = { x: ex > 0 ? ax : ax - w, y: ey > 0 ? ay : ay - h, w, h };
      }
      render();
    }
    function onUp() { drag = null; window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); }

    box.addEventListener('pointerdown', (e) => { if (e.target.classList.contains('hd')) return; onDown(e, 'move'); });
    box.querySelectorAll('.hd').forEach((hd) => {
      const m = ['nw', 'ne', 'sw', 'se'].find((c) => hd.classList.contains(c));
      hd.addEventListener('pointerdown', (e) => { e.stopPropagation(); onDown(e, m); });
    });

    function setAspect(a) {
      aspect = a;
      if (a) {
        const fr = a * (H / W);
        let w = 0.9, h = w / fr;
        if (h > 0.9) { h = 0.9; w = h * fr; }
        crop = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
      }
      render();
    }

    /* ---- panel ---- */
    const ar = chips({
      label: '裁剪比例', value: 'free',
      options: [
        { v: 'free', label: '自由' }, { v: 'orig', label: '原图' }, { v: '1', label: '1:1' },
        { v: '43', label: '4:3' }, { v: '34', label: '3:4' }, { v: '169', label: '16:9' }, { v: '916', label: '9:16' },
      ],
      onChange: (v) => {
        const map = { free: null, orig: W / H, 1: 1, 43: 4 / 3, 34: 3 / 4, 169: 16 / 9, 916: 9 / 16 };
        setAspect(map[v]);
      },
    });
    const fmt = selectField({
      label: '输出格式', value: 'keep',
      options: [{ v: 'keep', label: '保持原格式' }, { v: 'jpeg', label: 'JPG' }, { v: 'png', label: 'PNG' }, { v: 'webp', label: 'WebP' }],
      onChange: (v) => (outFmt = v),
    });

    const actions = el('div', { class: 'actions' });
    const runBtn = el('button', { class: 'btn btn-primary', html: ICONS.spark + '裁剪并下载' });
    const hint = el('div', { class: 'hint-row', html: ICONS.check + '<span>输出分辨率与原图一致，不会模糊</span>' });
    actions.append(runBtn, hint);

    runBtn.addEventListener('click', async () => {
      const cx = Math.round(crop.x * W), cy = Math.round(crop.y * H);
      const cw = Math.max(1, Math.round(crop.w * W)), ch = Math.max(1, Math.round(crop.h * H));
      const c = makeCanvas(cw, ch); const g = c.getContext('2d');
      const type = outFmt === 'keep' ? (f.type.startsWith('image/') ? f.type : 'image/png') : 'image/' + outFmt;
      if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); }
      g.drawImage(f.source, cx, cy, cw, ch, 0, 0, cw, ch);
      const blob = await canvasToBlob(c, type, type === 'image/png' ? undefined : 0.92);
      const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
      downloadBlob(blob, baseName(f.name) + '-crop.' + ext);
      toast('已裁剪并下载', 'ok');
    });

    panel.append(section('裁剪设置'), ar.field, fmt.field, actions);
    render();
  },
});
