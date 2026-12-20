/* Conviction Club — script.js (ES6+, 0 libs)
   Header, menú móvil, reveal, modales de coaching y formulario de aplicación */
(() => {
  'use strict';

  const WHATSAPP = '584123074064';
  const COMMIT_WORD = 'CONVICTION';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clean = (v, max = 120) =>
    String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

  const initHeader = () => {
    const header = $('[data-header]');
    const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const toggle = $('[data-menu-toggle]');
    const menu = $('[data-mobile-menu]');
    if (!toggle || !menu) return;

    const closeMenu = () => {
      menu.classList.remove('open');
      toggle.classList.remove('active');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    };

    toggle.addEventListener('click', () => {
      const open = !menu.classList.contains('open');
      menu.classList.toggle('open', open);
      toggle.classList.toggle('active', open);
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu();
    });
  };

  const initReveal = () => {
    const heroImg = $('.hero-media img');
    if (heroImg) {
      if (heroImg.complete) heroImg.classList.add('loaded');
      else heroImg.addEventListener('load', () => heroImg.classList.add('loaded'), { once: true });
    }

    const els = $$('.reveal, .reveal-media');
    if (!els.length) return;

    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );

    els.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) el.classList.add('is-visible');
      else io.observe(el);
    });
  };

  const initCoachingModals = () => {
    let lastTrigger = null;

    const openModal = (id, trigger) => {
      const modal = document.getElementById(id);
      if (!modal) return;
      lastTrigger = trigger || document.activeElement;
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      requestAnimationFrame(() => modal.classList.add('is-open'));
      document.body.style.overflow = 'hidden';
      $('input[name="nombre"]', modal)?.focus();
    };

    const closeModal = (modal) => {
      if (!modal) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!modal.classList.contains('is-open')) modal.hidden = true;
      }, 220);
      lastTrigger?.focus?.();
    };

    $$('[data-open-modal]').forEach((card) => {
      const id = card.dataset.openModal;
      card.addEventListener('click', () => openModal(id, card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(id, card);
        }
      });
    });

    $$('.coaching-modal').forEach((modal) => {
      $$('[data-close-modal]', modal).forEach((btn) =>
        btn.addEventListener('click', () => closeModal(modal))
      );

      const form = $('.modal-form', modal);
      const commitInput = $('.modal-commit-input', modal);
      const hint = $('.modal-hint', modal);
      const submitBtn = $('.modal-submit-btn', modal);
      const note = $('.modal-confirm-note', modal);
      if (!form || !commitInput || !submitBtn) return;

      const syncCommit = () => {
        const ok = commitInput.value.trim().toUpperCase() === COMMIT_WORD;
        submitBtn.disabled = !ok;
        if (hint) {
          hint.classList.toggle('is-valid', ok);
          hint.textContent = ok
            ? 'Compromiso confirmado. Ya puedes enviar tu aplicación.'
            : `Escribe "${COMMIT_WORD}" para desbloquear tu aplicación.`;
        }
      };

      commitInput.addEventListener('input', syncCommit);
      syncCommit();

      submitBtn.addEventListener('click', () => {
        const nombre = clean(form.elements.nombre?.value, 60);
        const apellido = clean(form.elements.apellido?.value, 60);
        const correo = clean(form.elements.correo?.value, 120);
        const telefono = clean(form.elements.telefono?.value, 30);
        const ruta = form.dataset.ruta || 'Coaching Conviction';

        if (!nombre || !correo || !telefono || submitBtn.disabled) {
          if (note) note.textContent = 'Completa nombre, correo, teléfono y CONVICTION.';
          return;
        }

        const msg = [
          `APLICACIÓN COACHING — ${ruta}`,
          `Nombre: ${nombre} ${apellido}`.trim(),
          `Correo: ${correo}`,
          `Teléfono: ${telefono}`,
          `Compromiso: ${COMMIT_WORD}`,
        ].join('\n');

        if (note) note.textContent = 'Abriendo WhatsApp…';
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const openModalEl = $('.coaching-modal.is-open');
      if (openModalEl) closeModal(openModalEl);
    });
  };

  const initApplicationForm = () => {
    const form = $('[data-application-form]');
    if (!form) return;
    const note = $('[data-form-note]', form);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = clean(form.elements.name?.value, 80);
      const email = clean(form.elements.email?.value, 120);
      const goal = clean(form.elements.goal?.value, 80);
      const message = clean(form.elements.message?.value, 500);

      if (!name || !email || !goal || !message) {
        if (note) note.textContent = 'Completa todos los campos antes de enviar.';
        return;
      }

      const msg = [
        'APLICACIÓN CONVICTION',
        `Nombre: ${name}`,
        `Email: ${email}`,
        `Objetivo: ${goal}`,
        `Cambio: ${message}`,
      ].join('\n');

      if (note) note.textContent = 'Abriendo WhatsApp con tu aplicación…';
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    });
  };

  const init = () => {
    initHeader();
    initReveal();
    initCoachingModals();
    initApplicationForm();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();