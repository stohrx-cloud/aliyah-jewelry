/* Aliyah Jewelry sample: shop, quick view, bag, stack builder, hero pane, card fan. */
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

  /* ---------- hero pane + where-to-start ---------- */
  // gold pieces cut out of their studio white, so they float on the navy like the shop's velvet
  const cut = (id) => 'img/cut/' + id + '.webp';
  const FAVS = ['double-layer-circle-necklace', 'spiral-hoop-earrings', 'molten-wave-bangle', 'twist-ring'].filter((id) => byId[id]);
  const favList = $('[data-favs]');
  favList.innerHTML = FAVS.map((id, i) => {
    const p = byId[id];
    return `<article class="fav" data-fav="${id}" data-i="${i}">
      <div class="fav__photo"><img src="${p.alt || p.img}" alt="${esc(p.name)}, worn" width="900" height="1125" loading="lazy"></div>
      <div>
        <h3 class="fav__name">${esc(p.name)}</h3>
        <p class="fav__price">${money(p.price)} <span class="fav__cat">· ${singular[p.cat]}</span></p>
        <div class="fav__actions">
          <button class="button" type="button" data-add="${id}">${p.sizes.length ? 'Choose size' : 'Add to bag'}</button>
          <button class="text-link" type="button" data-open="${id}">Details</button>
        </div>
      </div>
    </article>`;
  }).join('');

  const paneTile = $('[data-pane-tile]'), paneImg = $('[data-pane-img]');
  let paneCur = FAVS[0];
  const paneSticky = matchMedia('(min-width: 761px)');
  function setPane(id, i) {
    if (id === paneCur || !paneSticky.matches) return;   // on phones the pane is not pinned, so it keeps the first piece
    paneCur = id;
    const p = byId[id];
    paneImg.src = cut(id); paneImg.alt = p.name;
    paneImg.classList.remove('is-swap'); void paneImg.offsetWidth; paneImg.classList.add('is-swap');
    $('[data-pane-name]').textContent = p.name;
    $('[data-pane-fact]').textContent = money(p.price) + ' · ' + finish(p);
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setPane(e.target.dataset.fav, +e.target.dataset.i); }), { rootMargin: '-45% 0px -45% 0px' });
    $$('.fav').forEach((f) => io.observe(f));
    // back at the top, the pane returns to the first piece
    const heroEl = $('.hero'); heroEl.dataset.fav = FAVS[0]; heroEl.dataset.i = 0; io.observe(heroEl);
  }
  $$('.fav').forEach((f) => {
    f.addEventListener('mouseenter', () => setPane(f.dataset.fav, +f.dataset.i));
    f.addEventListener('focusin', () => setPane(f.dataset.fav, +f.dataset.i));
  });
  $('[data-pane]').addEventListener('click', () => openQV(paneCur));
  $('[data-pane]').style.cursor = 'pointer';

  /* ---------- the shop grid ---------- */
  const grid = $('[data-grid]');
  const PAGE = 14;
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
    const big = i % 7 === 0;
    // silver never sits on the champagne field (multiply would tint it gold)
    const f = p.metal === 'Silver' && i % 4 === 2 ? 1 : i % 4;
    return `<article class="item${big ? ' item--big' : ''}${animate ? ' is-in' : ''}" data-f="${f}" style="--k:${animate ? i % PAGE : 0}">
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
    const slice = list.slice(from, shown);
    const html = slice.map((p, j) => tile(p, from + j, !reduce)).join('');
    if (from) grid.insertAdjacentHTML('beforeend', html); else grid.innerHTML = html;
    const left = list.length - Math.min(shown, list.length);
    const more = $('[data-more]');
    more.hidden = left <= 0;
    more.textContent = 'See more pieces';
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
  $$('[data-jump-cat]').forEach((a) => a.addEventListener('click', () => setCat(a.dataset.jumpCat)));
  renderGrid();

  /* one listener for every "open" and "add" control on the page */
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { openQV(o.dataset.open); return; }
    const a = e.target.closest('[data-add]');
    if (a) quickAdd(a.dataset.add, a.classList.contains('item__add') ? a : null);
  });

  /* ---------- worn every day ---------- */
  const WORN = ['lariat-silhouette-necklace', 'tear-drop-earrings', 'petit-bloom-bracelet', 'aura-lace-ring', 'hammered-earrings', 'chunky-link-bracelet', 'star-stud-earrings', 'pave-circle-necklace', 'duo-diamond-bracelet', 'horseshoe-link-bracelet-gold'].filter((id) => byId[id] && byId[id].alt);
  $('[data-worn]').innerHTML = WORN.map((id, i) => {
    const p = byId[id];
    return `<button class="tag" type="button" data-open="${id}" style="--k:${i % 4}" aria-label="${esc(p.name)}, ${money(p.price)}. View details">
      <div class="tag__photo"><img src="${p.alt}" alt="${esc(p.name)}, worn" width="900" height="1125" loading="lazy"></div>
      <span class="tag__cap"><span class="n">${esc(p.name)}</span><span class="p">${money(p.price)}</span></span>
    </button>`;
  }).join('');

  /* ---------- stack builder (the live thing) ---------- */
  const PICKS = ['sculpt-bangle', 'slim-bar-bangle', 'molten-wave-bangle', 'thin-spike-bangle', 'starlane-bangle', 'heart-stone-bangle', 'leaf-bangle', 'thin-spark-bangle', 'petit-bloom-bracelet', 'oval-link-bracelet', 'touch-of-blue-bracelet', 'chunky-link-bracelet'].filter((id) => byId[id]);
  const MAX = 4;
  let stack = store.get('aliyah-stack', ['sculpt-bangle', 'slim-bar-bangle', 'petit-bloom-bracelet']).filter((id) => PICKS.includes(id)).slice(0, MAX);
  const picker = $('[data-picker]'), tray = $('[data-tray]');
  picker.innerHTML = PICKS.map((id) => {
    const p = byId[id];
    return `<button class="pick" type="button" data-pick="${id}" aria-pressed="false">
      <span class="pick__tile"><img src="${cut(id)}" alt="" width="800" height="800" loading="lazy"><span class="pick__check" aria-hidden="true"><svg viewBox="0 0 12 12" width="12" height="12"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></span></span>
      <span class="pick__name">${esc(p.name)}</span>
      <span class="pick__price">${money(p.price)}</span>
    </button>`;
  }).join('');
  function layout() {
    const n = stack.length, step = n > 3 ? 16 : 20;
    $$('.tray__layer', tray).forEach((el) => {
      const i = stack.indexOf(el.dataset.id);
      el.style.top = (24 + (i - (n - 1) / 2) * step) + '%';
      el.style.zIndex = i + 1;
    });
  }
  function renderStack(changed) {
    // tray layers: add new, remove gone
    $$('.tray__layer', tray).forEach((el) => { if (!stack.includes(el.dataset.id)) el.remove(); });
    stack.forEach((id) => {
      if ($(`.tray__layer[data-id="${id}"]`, tray)) return;
      const el = document.createElement('div');
      el.className = 'tray__layer' + (changed === id && !reduce ? ' is-new' : '');
      el.dataset.id = id;
      el.innerHTML = `<img src="${cut(id)}" alt="" width="800" height="800">`;
      tray.appendChild(el);
      if (el.classList.contains('is-new')) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-new')));
    });
    layout();
    $('[data-tray-empty]').hidden = stack.length > 0;
    $$('[data-pick]', picker).forEach((b) => {
      const on = stack.includes(b.dataset.pick);
      b.setAttribute('aria-pressed', String(on));
      b.disabled = !on && stack.length >= MAX;
    });
    const total = stack.reduce((s, id) => s + byId[id].price, 0);
    $('[data-sum-list]').innerHTML = stack.map((id) => `<li><span>${esc(byId[id].name)}</span><span class="price">${money(byId[id].price)}</span><button type="button" data-unpick="${id}" aria-label="Remove ${esc(byId[id].name)}">Remove</button></li>`).join('') || '<li><span>No pieces yet</span></li>';
    $('[data-sum-total]').textContent = money(total);
    shipMeter(total, $('[data-ship-fill]'), $('[data-ship-text]'));
    $('[data-add-stack]').disabled = !stack.length;
    store.set('aliyah-stack', stack);
  }
  picker.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]'); if (!b || b.disabled) return;
    const id = b.dataset.pick;
    if (stack.includes(id)) stack = stack.filter((x) => x !== id);
    else if (stack.length < MAX) stack.push(id);
    renderStack(id);
  });
  $('[data-sum-list]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-unpick]'); if (!b) return;
    stack = stack.filter((x) => x !== b.dataset.unpick); renderStack();
  });
  $('[data-clear-stack]').addEventListener('click', () => { stack = []; renderStack(); });
  $('[data-add-stack]').addEventListener('click', () => {
    if (!stack.length) return;
    stack.forEach((id) => addToBag(id, null, true));
    say('Added your stack of ' + stack.length + ' to the bag');
  });
  renderStack();

  /* ---------- newsletter (sample) ---------- */
  $('[data-news]').addEventListener('submit', (e) => {
    e.preventDefault();
    $('[data-news-done]').hidden = false;
    e.target.reset();
  });

  /* ---------- reveals ---------- */
  const revealTargets = $$('[data-reveal], [data-reveal-group], .fav, .tag');
  $$('.run__frames .frame').forEach((f, i) => f.style.setProperty('--k', i));
  if (!('IntersectionObserver' in window) || reduce) {
    revealTargets.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    revealTargets.forEach((el) => io.observe(el));
    addEventListener('load', () => setTimeout(() => revealTargets.forEach((el) => {
      const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in');
    }), 2500));
  }

  /* ---------- the fan: four cards dealt as the section scrolls ---------- */
  const fan = $('.fan'), cards = $$('[data-card]');
  const wide = matchMedia('(min-width: 1101px)');
  const ROT = [-4, -1.5, 1.5, 4];
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  function dealFan() {
    if (!wide.matches || reduce) { cards.forEach((c) => (c.style.transform = '')); return; }
    const r = fan.getBoundingClientRect();
    const span = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / span));
    cards.forEach((c, n) => {
      const local = n === 0 ? 1 : Math.min(1, Math.max(0, (p - (n - 1) * 0.26 - 0.04) / 0.24));
      const e = easeOut(local);
      const x = (n - 1.5) * 250;
      c.style.transform = `translate(${x}px, ${(1 - e) * 110}vh) rotate(${ROT[n] * e}deg)`;
    });
  }
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { dealFan(); ticking = false; }); } }, { passive: true });
  addEventListener('resize', dealFan);
  dealFan();

  renderBag();
})();
