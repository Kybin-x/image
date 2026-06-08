/* ============================================================
   ui.js · small form-control builders for the control panels
   Each returns { field, get, set? } where field is a DOM node.
   ============================================================ */

import { el } from './core.js';

export const section = (title) => el('h2', {}, title);

export function range({ label, min, max, step = 1, value, fmt = (v) => v, onInput }) {
  const val = el('span', { class: 'val' }, String(fmt(value)));
  const inp = el('input', { type: 'range', min, max, step, value });
  inp.addEventListener('input', () => { val.textContent = fmt(+inp.value); onInput && onInput(+inp.value); });
  const field = el('div', { class: 'field' }, [el('label', {}, [document.createTextNode(label), val]), inp]);
  return { field, get: () => +inp.value, set: (v) => { inp.value = v; val.textContent = fmt(+v); } };
}

export function segmented({ label, options, value, onChange }) {
  const seg = el('div', { class: 'seg' });
  let cur = value;
  options.forEach((o) => {
    const b = el('button', { class: o.v === value ? 'on' : '' }, o.label);
    b._v = o.v;
    b.addEventListener('click', () => {
      cur = o.v;
      seg.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      onChange && onChange(cur);
    });
    seg.appendChild(b);
  });
  const field = label ? el('div', { class: 'field' }, [el('label', {}, label), seg]) : seg;
  return { field, get: () => cur };
}

export function selectField({ label, options, value, onChange }) {
  const sel = el('select', { class: 'inp' });
  options.forEach((o) => { const op = el('option', { value: o.v }, o.label); if (o.v === value) op.selected = true; sel.appendChild(op); });
  sel.value = value;
  sel.addEventListener('change', () => onChange && onChange(sel.value));
  const field = el('div', { class: 'field' }, [el('label', {}, label), sel]);
  return { field, get: () => sel.value, set: (v) => { sel.value = v; } };
}

export function numberField({ label, value, min, max, step, onInput }) {
  const attrs = { class: 'inp', type: 'number', value };
  if (min != null) attrs.min = min; if (max != null) attrs.max = max; if (step != null) attrs.step = step;
  const inp = el('input', attrs);
  inp.addEventListener('input', () => onInput && onInput(inp.value));
  const field = el('div', { class: 'field' }, [el('label', {}, label), inp]);
  return { field, inp, get: () => inp.value, set: (v) => { inp.value = v; } };
}

export function dualNumber({ label, av, bv, sep = '×', aph = '宽', bph = '高', onA, onB }) {
  const ia = el('input', { class: 'inp', type: 'number', value: av, placeholder: aph, min: 1 });
  const ib = el('input', { class: 'inp', type: 'number', value: bv, placeholder: bph, min: 1 });
  ia.addEventListener('input', () => onA && onA(ia.value));
  ib.addEventListener('input', () => onB && onB(ib.value));
  const dual = el('div', { class: 'dual' }, [ia, el('span', { class: 'x' }, sep), ib]);
  const field = el('div', { class: 'field' }, [el('label', {}, label), dual]);
  return { field, ia, ib };
}

export function checkbox({ label, checked = false, onChange }) {
  const inp = el('input', { type: 'checkbox' }); inp.checked = checked;
  const lab = el('label', { class: 'check' }, [inp, document.createTextNode(label)]);
  inp.addEventListener('change', () => onChange && onChange(inp.checked));
  return { field: lab, get: () => inp.checked, set: (v) => { inp.checked = v; } };
}

export function colorField({ label, value = '#ffffff', onChange }) {
  const inp = el('input', { type: 'color', value });
  const txt = el('span', { class: 'muted' }, value);
  inp.addEventListener('input', () => { txt.textContent = inp.value; onChange && onChange(inp.value); });
  const sw = el('div', { class: 'swatch' }, [inp, txt]);
  const field = el('div', { class: 'field' }, [el('label', {}, label), sw]);
  return { field, get: () => inp.value };
}

export function chips({ label, options, value, onChange }) {
  const wrap = el('div', { class: 'chips' });
  let cur = value;
  options.forEach((o) => {
    const b = el('button', { class: o.v === value ? 'on' : '' }, o.label);
    b._v = o.v;
    b.addEventListener('click', () => {
      cur = o.v;
      wrap.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      onChange && onChange(cur, o);
    });
    wrap.appendChild(b);
  });
  const field = el('div', { class: 'field' }, [el('label', {}, label), wrap]);
  return { field, get: () => cur, set: (v) => { cur = v; wrap.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x._v === v)); } };
}

export function posGrid({ label, value = 'se', onChange }) {
  const order = ['nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se'];
  const wrap = el('div', { class: 'pos-grid' });
  let cur = value;
  order.forEach((p) => {
    const b = el('button', { class: p === value ? 'on' : '' }, el('span', {}));
    b._v = p;
    b.addEventListener('click', () => {
      cur = p;
      wrap.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      onChange && onChange(cur);
    });
    wrap.appendChild(b);
  });
  const field = el('div', { class: 'field' }, [el('label', {}, label), wrap]);
  return { field, get: () => cur };
}
