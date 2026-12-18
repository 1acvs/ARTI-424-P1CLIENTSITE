/* Kade's Creations — script.js
   Pages and styling are plain HTML + CSS. JavaScript only powers: cart, quick view,
   shop filter/sort/search, mobile menu, package pre-select, and form validation. */
   const $ = (s, r = document) => r.querySelector(s);
   const $$ = (s, r = document) => [...r.querySelectorAll(s)];
   const money = n => '$' + Number(n).toFixed(2);
   
   /* ---------- Cart (saved in localStorage so it follows you between pages) ---------- */
   let cart = [];
   const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
   const clean = a => Array.isArray(a) ? a.filter(c => c && c.id && isFinite(c.price) && c.q > 0).map(c => ({ id: String(c.id), name: String(c.name), price: +c.price, q: Math.min(99, Math.floor(c.q)), size: c.size ? String(c.size) : '', color: c.color ? String(c.color) : '' })) : [];
   const live = Object.assign(document.createElement('div'), { className: 'sr-only', role: 'status' });
   document.body.append(live);
   const say = m => { live.textContent = ''; setTimeout(() => live.textContent = m, 50); };
   try { cart = clean(JSON.parse(localStorage.getItem('kc-cart'))); } catch (e) {}
   const save = () => { try { localStorage.setItem('kc-cart', JSON.stringify(cart)); } catch (e) {} };
   const drawer = $('#drawer'), scrim = $('#scrim'), menu = $('#mobile-menu'), qv = $('#quick-view');
   const bg = $$('.header, main, .footer');
   let lastFocus = null;
   function overlay(el, open, focusSel) {
     bg.forEach(x => x.inert = open);
     document.body.classList.toggle('no-scroll', open);
     if (open) { lastFocus = document.activeElement; setTimeout(() => $(focusSel, el)?.focus(), 30); }
     else { lastFocus?.focus?.({ preventScroll: true }); lastFocus = null; }
   }
   function setMenu(o) {
     if (o === menu.classList.contains('mobile-menu--open')) return;
     menu.classList.toggle('mobile-menu--open', o);
     $('.header__menu-btn').setAttribute('aria-expanded', o);
     overlay(menu, o, '.mobile-menu__link');
   }
   drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); menu.setAttribute('aria-modal', 'true');
   
   function toggleCart(open) {
     const o = open ?? !drawer.classList.contains('drawer--open');
     if (o === drawer.classList.contains('drawer--open')) return;
     drawer.classList.toggle('drawer--open', o);
     scrim.classList.toggle('scrim--open', o);
     $('[data-open-cart]').setAttribute('aria-expanded', o);
     overlay(drawer, o, '[data-close-cart]');
   }
   function drawCart() {
     const n = cart.reduce((a, c) => a + c.q, 0);
     const sub = cart.reduce((a, c) => a + c.q * c.price, 0);
     $('#cart-count').textContent = n; $('#cart-count').hidden = !n;
     $('[data-open-cart]').setAttribute('aria-label', n ? `Open cart, ${n} item${n > 1 ? 's' : ''}` : 'Open cart');
     $('#cart-subtotal').textContent = money(sub);
     $('#checkout').disabled = !cart.length;
     $('#cart-items').innerHTML = cart.length ? cart.map(c => `
       <div class="cart-item"><div class="placeholder cart-item__thumb">img</div>
       <div><strong>${esc(c.name)}</strong>${c.size || c.color ? `<div class="cart-item__opts">${esc([c.size, c.color].filter(Boolean).join(' · '))}</div>` : ''}<div>${money(c.price)}</div>
       <div class="qty"><button class="qty__btn" data-qty="${esc(c.id)}" data-d="-1" aria-label="Decrease quantity">−</button><span class="qty__value">${c.q}</span><button class="qty__btn" data-qty="${esc(c.id)}" data-d="1" aria-label="Increase quantity">+</button></div></div>
       <button class="header__icon-btn" data-remove="${esc(c.id)}" aria-label="Remove ${esc(c.name)}">✕</button></div>`).join('')
       : '<p class="drawer__empty">Your cart is empty.</p>';
   }
   function addItem(d, q = 1, v = {}) {
  const id = [d.id, v.size, v.color].filter(Boolean).join('|'); // different size/color = separate cart line
  const f = cart.find(c => c.id === id);
  f ? f.q += q : cart.push({ id, name: d.name, price: +d.price, q, size: v.size || '', color: v.color || '' });
  const opts = [v.size, v.color].filter(Boolean).join(', ');
  save(); drawCart(); say(`${d.name}${opts ? ` (${opts})` : ''} added to cart`); toggleCart(true);
}

/* ---------- Product options (size + color) ---------- */
const SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
const SWATCH = { Black: '#111111', White: '#ffffff', Navy: '#1e2a4a', Gray: '#8a8f98', Red: '#c62828', Royal: '#2563eb', Forest: '#1f5d3a', Sand: '#d8c8a6' };
const sizesOf = d => d.sizes ? d.sizes.split(',').map(x => x.trim()) : SIZES;
const colorsOf = d => (d.colors || 'Black,White,Navy').split(',').map(x => x.trim()).filter(Boolean);
const sizeOptions = (d, first = 'Size') => `<option value="">${first}</option>` + sizesOf(d).map(x => `<option>${esc(x)}</option>`).join('');
const swatchesHTML = d => colorsOf(d).map((c, i) => `<button type="button" class="swatch" aria-pressed="${i === 0}" data-swatch="${esc(c)}" aria-label="${esc(c)}" title="${esc(c)}" style="--sw:${SWATCH[c] || '#999999'}"></button>`).join('');
$$('.card[data-id] .card__options').forEach(o => {
  const d = o.closest('.card').dataset;
  o.innerHTML = `<div class="swatches" role="group" aria-label="Color">${swatchesHTML(d)}</div><select class="card__size" data-size-select aria-label="Size">${sizeOptions(d)}</select><p class="opt-error" role="alert" hidden>Choose a size.</p>`;
});
function readOptions(root) {
  const sel = $('[data-size-select]', root);
  if (!sel.value) { $('.opt-error', root).hidden = false; sel.setAttribute('aria-invalid', 'true'); sel.focus(); return null; }
  return { size: sel.value, color: $('.swatch[aria-pressed=true]', root)?.dataset.swatch || '' };
}
document.addEventListener('change', e => {
  if (!e.target.matches?.('[data-size-select]')) return;
  e.target.setAttribute('aria-invalid', 'false');
  const er = $('.opt-error', e.target.closest('.card, .quick-view__details')); if (er) er.hidden = true;
});
   
   /* ---------- Quick view (product detail popup) ---------- */
   function openQuick(id) {
     const all = $$('.card[data-id]').filter((x,i,a)=>a.findIndex(y=>y.dataset.id===x.dataset.id)===i), c = all.find(x => x.dataset.id === id), d = c.dataset;
     const rel = all.filter(x => x.dataset.id !== id).slice(0, 3);
     qv.innerHTML = `<div class="quick-view__header"><h2 class="quick-view__title">${d.name}</h2><button class="header__icon-btn" data-close-quick aria-label="Close">✕</button></div>
     <div class="grid grid--2" style="margin-top:1rem"><div class="placeholder placeholder--photo">${c.querySelector('img') ? `<img src="${c.querySelector('img').getAttribute('src')}" alt="${esc(d.name)}">` : '[Placeholder: Gallery — large product photo]'}</div>
     <div class="quick-view__details"><div class="price" style="font-size:1.6rem">${money(d.price)}</div><p class="card__text">[Placeholder: product description]</p>
    <label class="field">Size <select data-size-select>${sizeOptions(d, 'Select size')}</select></label>
    <div class="field">Color: <span data-color-name>${esc(colorsOf(d)[0])}</span><div class="swatches" role="group" aria-label="Color">${swatchesHTML(d)}</div></div><p class="opt-error" role="alert" hidden>Choose a size.</p>
     <div class="qty" style="align-self:start"><button class="qty__btn" data-qq="-1" aria-label="Decrease">−</button><span class="qty__value" id="qq">1</span><button class="qty__btn" data-qq="1" aria-label="Increase">+</button></div>
     <button class="btn" data-add-quick="${id}">Add to Cart</button>
     <details class="faq__item"><summary class="faq__question">Size Guide</summary><p class="faq__answer">[Placeholder: size chart]</p></details>
     <details class="faq__item"><summary class="faq__question">Shipping &amp; Returns</summary><p class="faq__answer">[Placeholder: shipping &amp; returns policy]</p></details></div></div>
     <h3 style="margin:1.5rem 0 .8rem">Related Products</h3><div class="grid grid--3">${rel.map(r => `<button class="pill pill--card" data-quick-id="${r.dataset.id}">${r.dataset.name}<br><b>${money(r.dataset.price)}</b></button>`).join('')}</div>`;
     qv.setAttribute('aria-label', d.name); $('.quick-view__title', qv).tabIndex = -1;
     if (!qv.open) qv.showModal(); else { qv.scrollTop = 0; $('.quick-view__title', qv).focus(); }
   }
   
   /* ---------- Shop: filter, sort, search ---------- */
   const grid = $('#product-grid');
   let setCat = () => {};
   if (grid) {
     const st = { cat: 'All', sort: 'Featured', q: '' };
     const cards = $$('.card', grid);
     cards.forEach((c, i) => c.dataset.i = i);
     const apply = () => {
       let shown = 0;
       cards.forEach(c => {
         const ok = (st.cat === 'All' || c.dataset.cat === st.cat) && c.dataset.name.toLowerCase().includes(st.q.toLowerCase());
         c.hidden = !ok; if (ok) shown++;
         
         
       });
       const k = c => st.sort.includes('Low') ? +c.dataset.price : st.sort.includes('High') ? -c.dataset.price : +c.dataset.i;
       [...cards].sort((a, b) => k(a) - k(b)).forEach(c => grid.insertBefore(c, $('#no-results')));
       $('#no-results').hidden = shown > 0;
       say(shown ? `${shown} product${shown > 1 ? 's' : ''} shown` : 'No products match');
     };
     setCat = cat => {
       st.cat = cat;
       $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === cat));
       apply();
     };
     $('#sort').addEventListener('change', e => { st.sort = e.target.value; apply(); });
     $('#search').addEventListener('input', e => { st.q = e.target.value; apply(); });
     const fromUrl = new URLSearchParams(location.search).get('cat');
     if (fromUrl && $$('[data-filter]').some(b => b.dataset.filter === fromUrl)) setCat(fromUrl);
   }
   
   /* ---------- Click handling ---------- */
   document.addEventListener('click', e => {
     const t = e.target.closest('[data-add],[data-quick],[data-quick-id],[data-add-quick],[data-qq],[data-close-quick],[data-open-cart],[data-close-cart],[data-menu],[data-qty],[data-remove],[data-checkout],[data-filter],[data-package],[data-swatch],[data-unattach]');
     if (!t) return;
     const d = t.dataset;
    if ('add' in d) { const card = t.closest('.card'), v = readOptions(card); if (v) addItem(card.dataset, 1, v); }
     else if ('quick' in d) openQuick(t.closest('.card').dataset.id);
     else if (d.quickId) openQuick(d.quickId);
else if (d.addQuick) { const v = readOptions(qv); if (!v) return; const c = $$('.card[data-id]').find(x => x.dataset.id === d.addQuick); const q = +$('#qq').textContent; qv.close(); addItem(c.dataset, q, v); }
     else if (d.qq) { const q = $('#qq'); q.textContent = Math.max(1, +q.textContent + +d.qq); }
     else if ('closeQuick' in d) qv.close();
     else if ('openCart' in d) toggleCart();
     else if ('closeCart' in d) toggleCart(false);
     else if ('menu' in d) setMenu(!menu.classList.contains('mobile-menu--open'));
     else if (d.qty) { const c = cart.find(x => x.id === d.qty); c.q = Math.min(99, Math.max(1, c.q + +d.d)); save(); drawCart(); $(`[data-qty="${d.qty}"][data-d="${d.d}"]`)?.focus(); }
     else if (d.remove) { cart = cart.filter(x => x.id !== d.remove); save(); drawCart(); ($('[data-remove]') || $('[data-close-cart]')).focus(); }
     else if ('checkout' in d) $('#checkout-note').hidden = false;
     else if ('swatch' in d) { $$('.swatch', t.parentElement).forEach(b => b.setAttribute('aria-pressed', b === t)); const n = t.closest('.quick-view__details')?.querySelector('[data-color-name]'); if (n) n.textContent = d.swatch; }
else if ('unattach' in d) { const input = $('.attach__input', t.closest('.attach')); attached.get(input).splice(+d.unattach, 1); drawFiles(input); say('File removed'); input.focus(); }
     else if (d.filter) setCat(d.filter);
     else if (d.package) { const s = $('[name="Selected Logo Package"]'); if (s) { s.value = d.package; mark(); } } // link itself scrolls to #inquiry
   });
   scrim.addEventListener('click', () => toggleCart(false));
   addEventListener('keydown', e => { if (e.key === 'Escape') { toggleCart(false); setMenu(false); } });
   
   /* ---------- Form validation + honest preview confirmation ---------- */
   document.addEventListener('submit', e => {
     const f = e.target.closest('form.form'); if (!f) return;
     e.preventDefault();
     let bad = 0;
     $$('.field', f).forEach(l => {
       const i = $('input:not([type=file]),select,textarea', l); if (!i) return;
       let msg = '';
       if (i.required && !i.value.trim()) msg = 'This field is required.';
       else if (i.type === 'email' && i.value && !/^\S+@\S+\.\S+$/.test(i.value)) msg = 'Enter a valid email address.';
       else if (i.type === 'number' && i.value && +i.value < 1) msg = 'Enter a quantity of 1 or more.';
       $('.field__error', l).textContent = msg;
       i.setAttribute('aria-invalid', !!msg);
       if (msg) bad++;
     });
     if (bad) { $('[aria-invalid=true]', f).focus(); return; }
     const rows = [...new FormData(f)].filter(([k, v]) => v && !(v instanceof File && !v.name));
     /* TODO: Connect Formspree / EmailJS / your backend endpoint here and POST the FormData.
        Nothing is sent in this preview. */
     const wrap = f.parentElement;
     const box = document.createElement('div');
     box.innerHTML = `<div class="confirm" role="status"><h3>Frontend Preview — Inquiry Ready</h3>
       <p class="confirm__note">This request has not been sent or stored. Review the summary below; sending is enabled once an endpoint is connected.</p>
       <dl class="confirm__list">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v instanceof File ? v.name : v)}</dd>`).join('')}</dl>
       <button class="btn btn--outline" type="button" data-edit>Edit request</button></div>`;
     f.hidden = true; wrap.append(box);
     $('[data-edit]', box).onclick = () => { box.remove(); f.hidden = false; $('input,select,textarea', f).focus(); };
     $('.confirm', box).tabIndex = -1; $('.confirm', box).focus();
   });
   
   $('#year').textContent = new Date().getFullYear();
   drawCart();
   
   /* Preview-only router: the downloadable build uses six separate .html files; this single file swaps sections instead. */
   const main = $('#main');
   let current = null;
   function route(first) {
     const h = decodeURIComponent(location.hash);
     let pg = null, target = null;
     if (h.startsWith('#/')) pg = $(`[data-page="${h.slice(2)}"]`);
     else if (h.length > 1) { target = document.getElementById(h.slice(1)); pg = target?.closest('[data-page]'); if (!pg) return; } // e.g. #packages or #main
     pg = pg || $('[data-page="index"]');
     const key = pg.dataset.page, changed = key !== current;
     if (changed) {
       $$('[data-page]').forEach(p => p.hidden = p !== pg);
       $$('.nav__link, .mobile-menu__link').forEach(a => {
         const on = a.getAttribute('href') === '#/' + key;
         a.classList.toggle('nav__link--active', on && a.matches('.nav__link'));
         on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
       });
       document.title = ($(`.nav__link[href="#/${key}"]`)?.textContent || 'Home') + ' | Kade’s Creations';
       current = key;
       if (!first) { scrollTo({ top: 0, behavior: 'instant' }); main.focus({ preventScroll: true }); }
     }
     setMenu(false);
     if (target && (changed || first)) setTimeout(() => target.scrollIntoView(), 0);
   }
   addEventListener('hashchange', () => route());
   route(true);
   document.addEventListener('click', e => {
     const a = e.target.closest('a[data-scroll],a[data-cat],.footer__link[href="#/shop"]'); if (!a) return;
     setTimeout(() => {
       if (a.dataset.cat) setCat(a.dataset.cat); else if (a.matches('.footer__link')) setCat('All');
       if (a.dataset.scroll) document.getElementById(a.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' });
     }, 80);
   });
   
   /* ---------- Enhancements ---------- */
   menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); }); // closes even when the hash doesn't change
   qv.addEventListener('click', e => { // click on the backdrop closes the quick view
     const r = qv.getBoundingClientRect();
     if (e.target === qv && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) qv.close();
   });
   addEventListener('storage', e => { if (e.key === 'kc-cart') { try { cart = clean(JSON.parse(e.newValue)); } catch (_) { cart = []; } drawCart(); } }); // other tabs
   if ('IntersectionObserver' in window) { // pause the heavy orb animation when it's off screen or on a hidden page
     const io = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('orb--paused', !en.isIntersecting)));
     $$('.orb').forEach(o => io.observe(o));
   }
   const sel = () => $('[name="Selected Logo Package"]');
   const mark = () => $$('[data-package]').forEach(a => a.closest('.package')?.classList.toggle('package--selected', a.dataset.package === sel()?.value));
   sel()?.addEventListener('change', mark);
   $$('.field').forEach((l, n) => { // link errors to inputs for screen readers
     const er = $('.field__error', l), i = $('input:not([type=file]),select,textarea', l);
     if (er && i) { er.id = 'err-' + n; i.setAttribute('aria-describedby', er.id); if (i.required) i.setAttribute('aria-required', 'true'); }
   });
   document.addEventListener('input', e => { // clear an error as soon as the person fixes the field
     const i = e.target;
     if (i.getAttribute?.('aria-invalid') === 'true' && i.value.trim()) {
       i.setAttribute('aria-invalid', 'false');
       const er = i.closest('.field')?.querySelector('.field__error'); if (er) er.textContent = '';
     }
   });
   /* ---------- File attach (Additional Info / Additional Details) ---------- */
const MAX_FILES = 10, MAX_MB = 10;
const attached = new WeakMap();
const fmtSize = b => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
function drawFiles(input) {
  const files = attached.get(input) || [], dt = new DataTransfer();
  files.forEach(f => dt.items.add(f));
  input.files = dt.files;
  $('.attach__list', input.closest('.attach')).innerHTML = files.map((f, i) => `<li class="attach__item"><span class="attach__name">${esc(f.name)}</span><span class="attach__size">${fmtSize(f.size)}</span><button class="attach__remove" type="button" data-unattach="${i}" aria-label="Remove ${esc(f.name)}">✕</button></li>`).join('');
}
document.addEventListener('change', e => {
  const input = e.target; if (!input.matches?.('.attach__input')) return;
  const files = attached.get(input) || [], problems = [];
  for (const f of input.files) {
    if (files.some(x => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified)) continue;
    if (f.size > MAX_MB * 1048576) problems.push(`${f.name} is over ${MAX_MB} MB.`);
    else if (files.length >= MAX_FILES) { problems.push(`You can attach up to ${MAX_FILES} files.`); break; }
    else files.push(f);
  }
  attached.set(input, files); drawFiles(input);
  $('.attach__msg', input.closest('.attach')).textContent = problems.join(' ');
  say(`${files.length} file${files.length === 1 ? '' : 's'} attached`);
});