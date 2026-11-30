/* Aliyah Jewelry sample: the collection, product details and the bag. */
(() => {
  const P = window.PRODUCTS || [];
  const byId = Object.fromEntries(P.map((p) => [p.id, p]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const money = (n) => '$' + n.toFixed(2);
  const FREE = 50;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const singular = { Necklaces: 'Necklace', Earrings: 'Earrings', Bracelets: 'Bracelet', Bangles: 'Bangle', Rings: 'Ring' };
  const FIELDS = ['var(--pearl)', 'var(--pearl)', 'var(--pearl)', 'var(--pearl)'];
  const finish = (p) => (p.metal === 'Gold' ? '18k gold-plated' : 'Silver-tone steel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- storage (per-viewer convenience only) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  /* ---------- toast ---------- */
  const toast = $('[data-toast]');
  let toastT;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('is-on'), 2200);
  }

  /* ---------- bag ---------- */
  let bag = store.get('aliyah-bag', []).filter((l) => byId[l.id]);
  const bagDlg = $('[data-bag]');
  const countEl = $('[data-bag-count]');
  const bagBtn = $('.bag-btn');

  function bagTotal() { return bag.reduce((s, l) => s + byId[l.id].price * l.qty, 0); }
  function addToBag(id, size, quiet) {
    const key = id + '|' + (size || '');
    const line = bag.find((l) => l.key === key);
    if (line) line.qty += 1; else bag.push({ key, id, size: size || null, qty: 1 });
    saveBag();
    if (!quiet) say('Added ' + byId[id].name + (size ? ', size ' + size : ''));
    bagBtn.classList.remove('is-bump'); void bagBtn.offsetWidth; bagBtn.classList.add('is-bump');
  }
  function saveBag() { store.set('aliyah-bag', bag); renderBag(); }
  function shipMeter(total, fill, text) {
    const left = Math.max(0, FREE - total);
    fill.style.width = Math.min(100, (total / FREE) * 100) + '%';
    text.textContent = left > 0 ? 'Add ' + money(left) + ' more for free shipping' : 'Free shipping in Canada unlocked';
    fill.closest('.ship').classList.toggle('is-free', left === 0 && total > 0);
  }
  function renderBag() {
    const n = bag.reduce((s, l) => s + l.qty, 0);
    countEl.textContent = n;
    bagBtn.setAttribute('aria-label', 'Open bag, ' + n + (n === 1 ? ' item' : ' items'));
    const list = $('[data-bag-lines]');
    list.innerHTML = bag.map((l) => {
      const p = byId[l.id];
      return `<li class="line-bag" data-key="${esc(l.key)}">
        <div class="line-bag__tile"><img src="${p.img}" alt="" width="900" height="900"></div>
        <div>
          <p class="line-bag__name">${esc(p.name)}</p>
          <p class="line-bag__meta">${finish(p)}${l.size ? ' · Size ' + esc(l.size) : ''}</p>
          <div class="qty"><button type="button" data-q="-1" aria-label="One less ${esc(p.name)}">−</button><span>${l.qty}</span><button type="button" data-q="1" aria-label="One more ${esc(p.name)}">+</button></div>
        </div>
        <p class="line-bag__price">${money(p.price * l.qty)}</p>
      </li>`;
    }).join('');
    $('[data-bag-empty]').hidden = bag.length > 0;
    $('[data-bag-total]').textContent = money(bagTotal());
    shipMeter(bagTotal(), $('[data-bag-ship-fill]'), $('[data-bag-ship-text]'));
  }
  $('[data-bag-lines]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const key = b.closest('[data-key]').dataset.key;
    const line = bag.find((l) => l.key === key);
    line.qty += Number(b.dataset.q);
    if (line.qty < 1) bag = bag.filter((l) => l !== line);
    saveBag();
  });
  $$('[data-open-bag]').forEach((b) => b.addEventListener('click', () => { $('[data-checkout-note]').hidden = true; bagDlg.showModal(); }));
  $('[data-checkout]').addEventListener('click', () => { $('[data-checkout-note]').hidden = false; });

  /* dialogs: close buttons + backdrop click */
  $$('dialog').forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('[data-close]')) d.close();
    });
  });

  /* ---------- quick view ---------- */
  const qv = $('[data-qv]');
  let qvId = null, qvSize = null;
  function openQV(id) {
    const p = byId[id]; if (!p) return;
    qvId = id; qvSize = null;
    $('[data-qv-name]').textContent = p.name;
    $('[data-qv-price]').textContent = money(p.price);
    $('[data-qv-meta]').textContent = finish(p) + ' · ' + singular[p.cat];
    $('[data-qv-desc]').textContent = p.desc;
    const tile = $('[data-qv-tile]'), img = $('[data-qv-img]');
    const show = (src, photo) => { img.src = src; img.alt = p.name + (photo ? ', worn' : ''); tile.classList.toggle('is-photo', photo); };
    show(p.img, false);
    tile.style.background = p.metal === 'Silver' ? FIELDS[1] : FIELDS[P.indexOf(p) % 4];
    const thumbs = $('[data-qv-thumbs]');
    const shots = [[p.img, false]].concat(p.alt ? [[p.alt, true]] : []);
    thumbs.innerHTML = shots.length > 1 ? shots.map((s, i) => `<button type="button" aria-pressed="${i === 0}" aria-label="${i ? 'Worn photo' : 'Product photo'}"><img src="${s[0]}" alt="" width="900" height="900"></button>`).join('') : '';
    $$('button', thumbs).forEach((b, i) => b.addEventListener('click', () => {
      $$('button', thumbs).forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true'); show(shots[i][0], shots[i][1]);
    }));
    const sizesBox = $('[data-qv-sizes]');
    sizesBox.hidden = !p.sizes.length;
    $('[data-size-warn]').hidden = true;
    const row = $('[data-qv-size-row]');
    row.innerHTML = p.sizes.map((s) => `<button type="button" role="radio" aria-checked="false">${esc(s)}</button>`).join('');
    $$('button', row).forEach((b) => b.addEventListener('click', () => {
      $$('button', row).forEach((x) => x.setAttribute('aria-checked', 'false'));
      b.setAttribute('aria-checked', 'true'); qvSize = b.textContent; $('[data-size-warn]').hidden = true;
    }));
    if (!qv.open) qv.showModal();
  }
  $('[data-qv-add]').addEventListener('click', () => {
    const p = byId[qvId];
    if (p.sizes.length && !qvSize) { $('[data-size-warn]').hidden = false; return; }
    addToBag(qvId, qvSize);
    qv.close();
  });

  /* quick add from anywhere: rings need a size, so they open the details */
  function quickAdd(id, btn) {
    const p = byId[id];
    if (p.sizes.length) { openQV(id); return; }
    addToBag(id);
    if (btn) { btn.classList.add('is-added'); btn.textContent = 'Added'; setTimeout(() => { btn.classList.remove('is-added'); btn.textContent = 'Add to bag'; }, 1600); }
  }

  /* ---------- the collection ---------- */
  const grid = $('[data-grid]');
  const PAGE = 16;
  let cat = 'All', metal = 'All', shown = PAGE;
  // interleave categories so "All" reads as a mixed case, not five blocks
  const order = (() => {
    const groups = {}; P.forEach((p) => (groups[p.cat] = groups[p.cat] || []).push(p));
    const keys = ['Necklaces', 'Earrings', 'Bangles', 'Rings', 'Bracelets'];
    const out = []; let added = true;
    for (let i = 0; added; i++) { added = false; keys.forEach((k) => { if (groups[k] && groups[k][i]) { out.push(groups[k][i]); added = true; } }); }
    return out;
  })();
  function filtered() { return order.filter((p) => (cat === 'All' || p.cat === cat) && (metal === 'All' || p.metal === metal)); }
  function tile(p, i, animate) {
    return `<article class="item${animate ? ' is-in' : ''}" style="--k:${animate ? i % PAGE : 0}">
      <div class="item__media">
        <button class="item__open" type="button" data-open="${p.id}" aria-label="${esc(p.name)}, ${money(p.price)}. View details">
          <div class="item__tile">
            <img class="item__main" src="${p.img}" alt="" width="900" height="900" loading="lazy">
            ${p.alt ? `<img class="item__worn" src="${p.alt}" alt="" width="900" height="1125" loading="lazy">` : ''}
          </div>
        </button>
        <button class="item__add" type="button" data-add="${p.id}" aria-label="${p.sizes.length ? 'Choose a size for' : 'Add to bag:'} ${esc(p.name)}">${p.sizes.length ? 'Choose size' : 'Add to bag'}</button>
      </div>
      <div class="item__row"><h3 class="item__name">${esc(p.name)}</h3><span class="item__price">${money(p.price)}</span></div>
    </article>`;
  }
  function renderGrid(fromIndex) {
    const list = filtered();
    const from = fromIndex || 0;
    const html = list.slice(from, shown).map((p, j) => tile(p, from + j, !reduce)).join('');
    if (from) grid.insertAdjacentHTML('beforeend', html); else grid.innerHTML = html;
    $('[data-more]').hidden = shown >= list.length;
    $('[data-count]').textContent = list.length + (list.length === 1 ? ' piece' : ' pieces');
  }
  $('[data-more]').addEventListener('click', () => { const from = shown; shown += PAGE; renderGrid(from); });
  function setCat(c) {
    cat = c; shown = PAGE;
    $$('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === c)));
    renderGrid();
  }
  $$('[data-cat]').forEach((b) => b.addEventListener('click', () => setCat(b.dataset.cat)));
  $$('[data-metal]').forEach((b) => b.addEventListener('click', () => {
    metal = b.dataset.metal; shown = PAGE;
    $$('[data-metal]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderGrid();
  }));
  // category pictures and "Shop bangles" filter the collection, then the link scrolls to it
  $$('[data-jump-cat]').forEach((a) => a.addEventListener('click', () => setCat(a.dataset.jumpCat)));
  renderGrid();

  /* one listener for every "open" and "add" control on the page */
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { openQV(o.dataset.open); return; }
    const a = e.target.closest('[data-add]');
    if (a) quickAdd(a.dataset.add, a.classList.contains('item__add') ? a : null);
  });

  /* ---------- newsletter (sample) ---------- */
  $('[data-news]').addEventListener('submit', (e) => {
    e.preventDefault();
    $('[data-news-done]').hidden = false;
    e.target.reset();
  });

  /* ---------- reveals: once, never left hidden ---------- */
  const revealTargets = $$('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduce) {
    revealTargets.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealTargets.forEach((el) => io.observe(el));
    addEventListener('load', () => setTimeout(() => revealTargets.forEach((el) => {
      const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in');
    }), 2500));
  }

  renderBag();
})();
