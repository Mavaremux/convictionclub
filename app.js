/* Conviction Club & Gymwear — app.js (ES6+, 0 libs)
   07 — Conviction Gymwear + scrollspy + resguardo de imágenes.
   Header, reveal y modales de coaching viven en script.js */
(() => {
  'use strict';

  const CONFIG = Object.freeze({
    product: 'Compresion T-Shirt',
    price: 22.5,
    sizes: ['M', 'L', 'XL', '2XL'],
    defaultSize: 'M',
    colors: ['Rojo', 'Gris', 'Negro', 'Azul'],
    fallbackImages: [
      'assets/red-compresion.png',
      'assets/gray-compresion-3-recomended.png',
      'assets/black-compresion.png',
      'assets/gray-and-blue-compresion.png',
    ],
    maxQty: 10,
    folioTemplate: 'CW-XXXX',
    whatsapp: '584123074064',
    email: 'cvnclubb@gmail.com',
    pickup: 'Retiro personal',
  });

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const money = (n) => n.toFixed(2);
  const totalOf = (qty) => (Math.round(CONFIG.price * 100) * qty) / 100;
  const clean = (s, max = 120) =>
    String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

  const state = { index: 0, size: CONFIG.defaultSize, qty: 1, folio: CONFIG.folioTemplate };

  /* ── Radiogroup con teclado ── */
  const bindRadios = (group, selector, onPick) => {
    if (!group) return;
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    group.addEventListener('keydown', (e) => {
      if (!(e.key in keys)) return;
      const items = $$(selector, group);
      const cur = items.indexOf(document.activeElement);
      if (cur < 0) return;
      e.preventDefault();
      const next = items[(cur + keys[e.key] + items.length) % items.length];
      next.focus();
      onPick(next);
    });
  };

  /* ── Nav: scrollspy + cierre de menú móvil ── */
  const initNav = () => {
    const links = $$('.desktop-nav a, .mobile-menu a');
    const hashes = new Set(
      links.map((a) => a.getAttribute('href')).filter((h) => h && h.startsWith('#') && h.length > 1)
    );
    const sections = $$('body > main > section, body > section');
    const skip = new Set(['hero', 'ticker', 'brand-info']);
    const owner = new Map();
    let current = null;

    sections.forEach((sec) => {
      if ([...skip].some((c) => sec.classList.contains(c))) {
        current = null;
        owner.set(sec, null);
        return;
      }
      if (sec.id && hashes.has(`#${sec.id}`)) current = `#${sec.id}`;
      owner.set(sec, current);
    });

    const setActive = (hash) => {
      links.forEach((a) => {
        const on = a.getAttribute('href') === hash;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) setActive(owner.get(en.target));
          });
        },
        { rootMargin: '-45% 0px -50% 0px' }
      );
      sections.forEach((sec) => io.observe(sec));
    }

    const menu = document.querySelector('.mobile-menu');
    const toggle = document.querySelector('[data-menu-toggle]');
    menu?.addEventListener('click', (e) => {
      if (!e.target.closest('a')) return;
      menu.classList.remove('open');
      if (toggle) {
        toggle.classList.remove('active');
        toggle.setAttribute('aria-expanded', 'false');
      }
      document.body.style.overflow = '';
    });
  };

  /* ── Galería / color / talla / cantidad ── */
  const track = $('track');
  const slides = track ? $$('.wear-slide', track) : [];
  const swatches = $('swatches') ? $$('.wear-swatch', $('swatches')) : [];
  const thumbs = $('thumbs') ? $$('.wear-thumb', $('thumbs')) : [];
  const sizeBtns = $('sizes') ? $$('.wear-size', $('sizes')) : [];
  let lockUntil = 0;
  let scrollTimer = 0;
  let raf = 0;

  const slideLeft = (i) =>
    slides[i].getBoundingClientRect().left -
    track.getBoundingClientRect().left +
    track.scrollLeft -
    (parseFloat(getComputedStyle(track).paddingLeft) || 0);

  const goTo = (i, scroll = true) => {
    const n = slides.length;
    if (!n) return;
    state.index = ((i % n) + n) % n;
    const color = CONFIG.colors[state.index];

    swatches.forEach((b, k) => {
      const on = k === state.index;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });

    thumbs.forEach((b, k) => {
      const on = k === state.index;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });

    if ($('colorLabel')) $('colorLabel').textContent = color;
    if ($('descColor')) $('descColor').textContent = color;
    if ($('slideCounter')) $('slideCounter').textContent = `${state.index + 1} / ${n}`;
    if ($('progressBar')) $('progressBar').style.transform = `translateX(${state.index * 100}%)`;

    if (scroll && track) {
      lockUntil = Date.now() + 500;
      track.scrollTo({ left: slideLeft(state.index), behavior: smooth() });
    }
    renderOrder();
  };

  const onTrackScroll = () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { lockUntil = 0; }, 160);
    if (!track || raf || Date.now() < lockUntil) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const x = track.scrollLeft;
      let best = 0;
      let dist = Infinity;
      slides.forEach((_, k) => {
        const d = Math.abs(slideLeft(k) - x);
        if (d < dist) {
          dist = d;
          best = k;
        }
      });
      if (best !== state.index) goTo(best, false);
    });
  };

  const setSize = (size) => {
    if (!CONFIG.sizes.includes(size)) return;
    state.size = size;
    sizeBtns.forEach((b) => {
      const on = b.dataset.size === size;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    if ($('sizeLabel')) $('sizeLabel').textContent = size;
    renderOrder();
  };

  const setQty = (q) => {
    state.qty = Math.min(CONFIG.maxQty, Math.max(1, q));
    if ($('qtyValue')) $('qtyValue').textContent = String(state.qty);
    if ($('qtyMinus')) $('qtyMinus').disabled = state.qty <= 1;
    if ($('qtyPlus')) $('qtyPlus').disabled = state.qty >= CONFIG.maxQty;
    renderOrder();
  };

  const initProduct = () => {
    if (!track || !slides.length) return;
    if ($('unitPrice')) $('unitPrice').textContent = `$${money(CONFIG.price)}`;

    slides.forEach((slide, idx) => {
      const img = slide.querySelector('img');
      if (!img) return;
      img.addEventListener('error', () => {
        const fallback = CONFIG.fallbackImages[idx];
        if (fallback && img.dataset.retried !== '1') {
          img.dataset.retried = '1';
          img.src = fallback;
          return;
        }
        slide.dataset.imgBroken = '1';
        if (thumbs[idx]) thumbs[idx].dataset.imgBroken = '1';
      });
    });

    track.addEventListener('scroll', onTrackScroll, { passive: true });
    track.addEventListener('scrollend', () => { lockUntil = 0; }, { passive: true });
    track.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); goTo(state.index + d); }
    });

    $('prevBtn')?.addEventListener('click', () => goTo(state.index - 1));
    $('nextBtn')?.addEventListener('click', () => goTo(state.index + 1));

    [...swatches, ...thumbs].forEach((b) =>
      b.addEventListener('click', () => goTo(Number(b.dataset.index)))
    );
    bindRadios($('swatches'), '.wear-swatch', (b) => goTo(Number(b.dataset.index)));

    sizeBtns.forEach((b) => b.addEventListener('click', () => setSize(b.dataset.size)));
    bindRadios($('sizes'), '.wear-size', (b) => setSize(b.dataset.size));

    $('qtyMinus')?.addEventListener('click', () => setQty(state.qty - 1));
    $('qtyPlus')?.addEventListener('click', () => setQty(state.qty + 1));

    goTo(0, false);
    setSize(state.size);
    setQty(1);
  };

  /* ── Pedido: dialog + factura ── */
  const dlg = $('orderDialog');
  const form = $('orderForm');
  const f = {
    name: $('fName'),
    phone: $('fPhone'),
    delivery: $('fDelivery'),
    city: $('fCity'),
    address: $('fAddress'),
    note: $('fNote'),
  };
  const errs = { name: $('eName'), phone: $('ePhone'), city: $('eCity'), address: $('eAddress') };

  const needsAddress = () => Boolean(f.delivery && f.delivery.value !== CONFIG.pickup);
  const newFolio = () => {
    if (window.crypto?.getRandomValues) {
      const n = (crypto.getRandomValues(new Uint32Array(1))[0] % 9000) + 1000;
      return CONFIG.folioTemplate.replace('XXXX', String(n));
    }
    return CONFIG.folioTemplate.replace('XXXX', String(Math.floor(1000 + Math.random() * 9000)));
  };

  const buildMessage = () => {
    const color = CONFIG.colors[state.index];
    const total = money(totalOf(state.qty));
    const lines = [
      `PEDIDO CONVICTION GYMWEAR · ${state.folio}`,
      `Prenda: ${CONFIG.product} (${color})`,
      `Talla: ${state.size} | Cant: ${state.qty}`,
      `Unitario: $${money(CONFIG.price)} | Total: $${total}`,
      `Cliente: ${clean(f.name?.value, 80) || '[Nombre]'} (${clean(f.phone?.value, 30) || '[Teléfono]'})`,
      `Entrega: ${f.delivery?.value || CONFIG.pickup}`,
    ];
    if (needsAddress()) {
      lines.push(`Zona: ${clean(f.city?.value, 80) || '[Ciudad / Zona]'}`);
      lines.push(`Dirección: ${clean(f.address?.value, 160) || '[Dirección]'}`);
    }
    const note = clean(f.note?.value, 140);
    if (note) lines.push(`Nota: ${note}`);
    return lines.join('\n');
  };

  function renderOrder() {
    const total = money(totalOf(state.qty));
    if ($('ctaTotal')) $('ctaTotal').textContent = total;
    if (!dlg || !dlg.open) return;

    const color = CONFIG.colors[state.index];
    const img = slides[state.index]?.querySelector('img');
    const src = img?.getAttribute('src') || CONFIG.fallbackImages[state.index];

    if ($('sumImg')) {
      $('sumImg').src = src;
      $('sumImg').alt = `${CONFIG.product} en ${color}`;
    }
    if ($('sumName')) $('sumName').textContent = CONFIG.product;
    if ($('sumMeta')) $('sumMeta').textContent = `${color} · Talla ${state.size} · Cant. ${state.qty}`;
    if ($('sumUnit')) $('sumUnit').textContent = `Unitario: $${money(CONFIG.price)}`;
    if ($('sumTotal')) $('sumTotal').textContent = `Total: $${total}`;
    if ($('folio')) $('folio').textContent = state.folio;
    if ($('receipt')) $('receipt').textContent = buildMessage();
  }

  const setInvalid = (key, input, bad) => {
    if (!input || !errs[key]) return bad;
    input.setAttribute('aria-invalid', String(bad));
    errs[key].hidden = !bad;
    return bad;
  };

  const validate = () => {
    const digits = (f.phone?.value || '').replace(/\D/g, '');
    const checks = [
      ['name', f.name, clean(f.name?.value).length < 2],
      ['phone', f.phone, !/^[+\d\s().-]+$/.test((f.phone?.value || '').trim()) || digits.length < 7 || digits.length > 15],
    ];
    if (needsAddress()) {
      checks.push(['city', f.city, clean(f.city?.value).length < 2]);
      checks.push(['address', f.address, clean(f.address?.value).length < 5]);
    }
    const bad = checks.filter(([k, input, isBad]) => setInvalid(k, input, isBad));
    if (bad.length && bad[0][1]) bad[0][1].focus();
    return bad.length === 0;
  };

  const syncAddressBlock = () => {
    const need = needsAddress();
    if ($('addressBlock')) $('addressBlock').hidden = !need;
    [f.city, f.address].forEach((i) => { if (i) i.required = need; });
    if (!need) {
      setInvalid('city', f.city, false);
      setInvalid('address', f.address, false);
    }
  };

  const setStatus = (msg) => { if ($('status')) $('status').textContent = msg; };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  };

  const openOrder = () => {
    if (!dlg) return;
    state.folio = newFolio();
    Object.values(errs).forEach((e) => { if (e) e.hidden = true; });
    [f.name, f.phone, f.city, f.address].forEach((i) => i?.setAttribute('aria-invalid', 'false'));
    setStatus('');
    syncAddressBlock();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    renderOrder();
  };

  const closeOrder = () => {
    if (!dlg) return;
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  };

  const sendWhatsApp = async (e) => {
    e.preventDefault();
    if (!validate()) { setStatus('Revisa los campos marcados.'); return; }
    const msg = buildMessage();
    const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
    const w = window.open(url, '_blank', 'noopener,noreferrer');
    if (w) {
      setStatus('Abriendo WhatsApp…');
    } else {
      const ok = await copyText(msg);
      setStatus(
        ok
          ? 'No se pudo abrir WhatsApp. Resumen copiado: pégalo en el chat.'
          : 'No se pudo abrir WhatsApp ni copiar. Selecciona la vista previa y cópiala.'
      );
    }
  };

  const initOrder = () => {
    if (!dlg || !form || !$('openOrder')) return;
    $('openOrder').addEventListener('click', openOrder);
    $('closeOrder')?.addEventListener('click', closeOrder);

    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) closeOrder();
    });

    form.addEventListener('submit', sendWhatsApp);
    f.delivery?.addEventListener('change', () => { syncAddressBlock(); renderOrder(); });

    Object.entries({ name: f.name, phone: f.phone, city: f.city, address: f.address }).forEach(([k, input]) => {
      input?.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true' && input.value.trim()) setInvalid(k, input, false);
      });
    });

    [f.name, f.phone, f.city, f.address, f.note].forEach((i) => i?.addEventListener('input', renderOrder));

    $('copyBtn')?.addEventListener('click', async () => {
      const btn = $('copyBtn');
      const ok = await copyText(buildMessage());
      setStatus(ok ? 'Resumen copiado ✓' : 'No se pudo copiar. Selecciona la vista previa y cópiala.');
      if (!ok || !btn) return;
      btn.textContent = '✓ Copiado';
      setTimeout(() => { btn.textContent = 'Copiar resumen'; }, 1800);
    });
  };

  /* ── Contacto mailto opcional ── */
  const initMailtoForms = () => {
    $$('form[data-mailto-form]').forEach((formEl) => {
      formEl.noValidate = true;
      const note = formEl.querySelector('[data-form-note]');
      const say = (t) => { if (note) note.textContent = t; };
      const pick = (...names) => names.map((n) => formEl.elements[n]).find(Boolean);
      const ctl = {
        name: pick('name', 'nombre'),
        email: pick('email', 'correo'),
        msg: pick('message', 'mensaje'),
        goal: pick('goal'),
      };
      const mark = (c, bad) => { if (!c) return false; c.setAttribute('aria-invalid', String(bad)); return bad; };
      Object.values(ctl).forEach((c) => c?.addEventListener('input', () => c.setAttribute('aria-invalid', 'false')));

      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        const n = clean(ctl.name?.value, 80);
        const m = clean(ctl.email?.value, 120);
        const t = String(ctl.msg?.value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, 600);
        const g = clean(ctl.goal?.value, 60);
        const bad = [
          [ctl.name, n.length < 2],
          [ctl.email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)],
          [ctl.msg, t.length < 10],
        ].filter(([c, isBad]) => c && mark(c, isBad));
        if (bad.length) { bad[0][0].focus(); say('Revisa los campos marcados.'); return; }
        const subject = `Contacto Conviction — ${n}`;
        const body = `${g ? `Objetivo: ${g}\n\n` : ''}${t}\n\n— ${n} (${m})`;
        say('Abriendo tu app de correo…');
        window.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      });
    });
  };

  const init = () => {
    initNav();
    initProduct();
    initOrder();
    initMailtoForms();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();