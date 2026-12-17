/* ==========================================================================
   HC Caixilharia : main.js
   01. Navegação mobile
   02. Carrossel de obras
   03. Modais legais + lightbox
   04. Formulário de contacto
   ========================================================================== */

(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 01. Navegação mobile
     ========================================================================== */
  function initNav() {
    var toggle = document.querySelector('[data-nav-toggle]');
    var nav = document.querySelector('[data-nav]');
    if (!toggle || !nav) return;

    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    }

    toggle.addEventListener('click', function () {
      setOpen(!nav.classList.contains('is-open'));
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setOpen(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 960) setOpen(false);
    });
  }

  /* 02. Carrossel de obras
     ========================================================================== */
  function initCarousel() {
    var carousel = document.querySelector('[data-carousel]');
    if (!carousel) return;

    var viewport = carousel.querySelector('[data-carousel-viewport]');
    var track = carousel.querySelector('[data-carousel-track]');
    var prevBtn = carousel.querySelector('[data-carousel-prev]');
    var nextBtn = carousel.querySelector('[data-carousel-next]');
    var dotsWrap = carousel.querySelector('[data-carousel-dots]');
    if (!viewport || !track) return;

    var slides = Array.prototype.slice.call(track.children);
    if (slides.length === 0) return;

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var AUTO_MS = 2500;
    var SCROLL_MS = 550;
    var dots = [];
    var autoTimer = null;
    var animFrameId = null;
    var isPaused = false;
    var isAnimating = false;

    function slideStep() {
      return viewport.clientWidth || 1;
    }

    function currentIndex() {
      return Math.min(slides.length - 1, Math.max(0, Math.round(viewport.scrollLeft / slideStep())));
    }

    function updateState(forcedIndex) {
      var index = typeof forcedIndex === 'number' ? forcedIndex : currentIndex();
      dots.forEach(function (dot, i) {
        dot.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
    }

    function stopScrollAnim() {
      if (animFrameId !== null) {
        window.cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
      viewport.style.scrollSnapType = '';
      isAnimating = false;
    }

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function goTo(index) {
      var count = slides.length;
      var wrapped = ((index % count) + count) % count;
      var targetLeft = wrapped * slideStep();

      stopScrollAnim();
      updateState(wrapped);

      if (reducedMotion || SCROLL_MS <= 0) {
        viewport.scrollLeft = targetLeft;
        return;
      }

      var startLeft = viewport.scrollLeft;
      var distance = targetLeft - startLeft;
      if (Math.abs(distance) < 1) {
        viewport.scrollLeft = targetLeft;
        return;
      }

      var startTime = null;
      isAnimating = true;
      viewport.style.scrollSnapType = 'none';

      function step(now) {
        if (!isAnimating) return;
        if (startTime === null) startTime = now;

        var progress = Math.min(1, (now - startTime) / SCROLL_MS);
        var eased = easeInOutCubic(progress);
        viewport.scrollLeft = startLeft + distance * eased;

        if (progress < 1) {
          animFrameId = window.requestAnimationFrame(step);
        } else {
          viewport.scrollLeft = targetLeft;
          viewport.style.scrollSnapType = '';
          animFrameId = null;
          isAnimating = false;
          updateState(wrapped);
        }
      }

      animFrameId = window.requestAnimationFrame(step);
    }

    function stopAuto() {
      if (autoTimer !== null) {
        window.clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    function startAuto() {
      stopAuto();
      if (isPaused || reducedMotion || slides.length < 2) return;
      if (document.hidden || document.body.classList.contains('has-dialog')) return;

      autoTimer = window.setInterval(function () {
        if (isPaused || document.hidden || document.body.classList.contains('has-dialog')) return;
        goTo(currentIndex() + 1);
      }, AUTO_MS);
    }

    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      slides.forEach(function (_, index) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-dot';
        dot.setAttribute('aria-label', 'Ir para a obra ' + (index + 1) + ' de ' + slides.length);
        dot.addEventListener('click', function () {
          goTo(index);
          startAuto();
        });
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        goTo(currentIndex() - 1);
        startAuto();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        goTo(currentIndex() + 1);
        startAuto();
      });
    }

    viewport.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(currentIndex() - 1);
        startAuto();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(currentIndex() + 1);
        startAuto();
      }
    });

    carousel.addEventListener('mouseenter', function () {
      isPaused = true;
      stopAuto();
    });

    carousel.addEventListener('mouseleave', function () {
      isPaused = false;
      startAuto();
    });

    carousel.addEventListener('focusin', function () {
      isPaused = true;
      stopAuto();
    });

    carousel.addEventListener('focusout', function () {
      isPaused = false;
      startAuto();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopAuto();
      } else {
        startAuto();
      }
    });

    var rafId = null;
    viewport.addEventListener('scroll', function () {
      if (isAnimating || rafId) return;
      rafId = window.requestAnimationFrame(function () {
        updateState();
        rafId = null;
      });
    }, { passive: true });

    window.addEventListener('resize', function () {
      stopScrollAnim();
      viewport.scrollLeft = currentIndex() * slideStep();
      updateState();
    });

    updateState(0);
    startAuto();
  }

  /* 02b. Carrossel de vídeos + diálogo de reprodução
     ========================================================================== */
  function initVideos() {
    var carousel = document.querySelector('[data-video-carousel]');
    if (carousel) {
      var viewport = carousel.querySelector('[data-videos-viewport]');
      var track = carousel.querySelector('[data-videos-track]');
      var prevBtn = carousel.querySelector('[data-videos-prev]');
      var nextBtn = carousel.querySelector('[data-videos-next]');

      if (viewport && track) {
        function getStep() {
          var firstSlide = track.querySelector('.videos-slide');
          if (!firstSlide) return viewport.clientWidth || 1;
          var gap = parseFloat(window.getComputedStyle(track).gap) || 0;
          return firstSlide.getBoundingClientRect().width + gap;
        }

        function updateButtons() {
          if (prevBtn) prevBtn.disabled = viewport.scrollLeft <= 2;
          if (nextBtn) {
            nextBtn.disabled = viewport.scrollLeft >= track.scrollWidth - viewport.clientWidth - 2;
          }
        }

        if (prevBtn) {
          prevBtn.addEventListener('click', function () {
            viewport.scrollBy({
              left: -getStep(),
              behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
          });
        }

        if (nextBtn) {
          nextBtn.addEventListener('click', function () {
            viewport.scrollBy({
              left: getStep(),
              behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
          });
        }

        viewport.addEventListener('scroll', updateButtons, { passive: true });
        window.addEventListener('resize', updateButtons, { passive: true });
        updateButtons();
      }
    }

    var dialog = document.getElementById('video-dialog');
    var player = document.getElementById('video-dialog-player');
    var tagEl = document.getElementById('video-dialog-tag');
    var titleEl = document.getElementById('video-dialog-title');
    var closeBtn = dialog ? dialog.querySelector('[data-video-close]') : null;

    if (!dialog || !player) return;

    function syncBodyLock() {
      document.body.classList.toggle('has-dialog', Boolean(document.querySelector('dialog[open]')));
    }

    document.querySelectorAll('[data-video-open]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var src = trigger.getAttribute('data-video-src') || '';
        var poster = trigger.getAttribute('data-video-poster') || '';
        var tag = trigger.getAttribute('data-video-tag') || '';
        var title = trigger.getAttribute('data-video-title') || 'Vídeo';

        if (tagEl) tagEl.textContent = tag;
        if (titleEl) titleEl.textContent = title;

        player.pause();
        player.poster = poster;
        player.src = src;
        player.load();

        if (typeof dialog.showModal === 'function') {
          if (!dialog.open) dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
        syncBodyLock();

        var playPromise = player.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () { });
        }
      });
    });

    function closeVideoDialog() {
      player.pause();
      player.removeAttribute('src');
      player.load();
      if (typeof dialog.close === 'function' && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
      syncBodyLock();
    }

    if (closeBtn) closeBtn.addEventListener('click', closeVideoDialog);

    dialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeVideoDialog();
    });

    dialog.addEventListener('close', function () {
      player.pause();
      player.removeAttribute('src');
      player.load();
      syncBodyLock();
    });

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeVideoDialog();
    });
  }


  /* 02c. Mini-carrosséis nos cartões de produtos
     ========================================================================== */
  function initCardCarousels() {
    document.querySelectorAll('[data-card-carousel]').forEach(function (cardImg) {
      var viewport = cardImg.querySelector('[data-card-viewport]');
      var track = cardImg.querySelector('[data-card-track]');
      var prevBtn = cardImg.querySelector('[data-card-prev]');
      var nextBtn = cardImg.querySelector('[data-card-next]');
      var dotsWrap = cardImg.querySelector('[data-card-dots]');
      if (!viewport || !track) return;

      var slides = Array.prototype.slice.call(track.children);
      if (slides.length <= 1) {
        if (prevBtn) prevBtn.style.display = 'none';
        if (nextBtn) nextBtn.style.display = 'none';
        if (dotsWrap) dotsWrap.style.display = 'none';
        return;
      }

      var dots = [];

      function stepWidth() {
        return viewport.clientWidth || 1;
      }

      function currentIndex() {
        return Math.min(slides.length - 1, Math.max(0, Math.round(viewport.scrollLeft / stepWidth())));
      }

      function updateDots(activeIdx) {
        dots.forEach(function (dot, i) {
          dot.setAttribute('aria-current', i === activeIdx ? 'true' : 'false');
        });
      }

      function goTo(index) {
        var count = slides.length;
        var wrapped = ((index % count) + count) % count;
        viewport.scrollTo({
          left: wrapped * stepWidth(),
          behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
        updateDots(wrapped);
      }

      if (dotsWrap) {
        dotsWrap.innerHTML = '';
        slides.forEach(function (_, index) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'card-dot';
          dot.setAttribute('aria-label', 'Ver foto ' + (index + 1) + ' de ' + slides.length);
          dot.addEventListener('click', function (event) {
            event.stopPropagation();
            goTo(index);
          });
          dotsWrap.appendChild(dot);
          dots.push(dot);
        });
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', function (event) {
          event.stopPropagation();
          goTo(currentIndex() - 1);
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', function (event) {
          event.stopPropagation();
          goTo(currentIndex() + 1);
        });
      }

      var rafId = null;
      viewport.addEventListener('scroll', function () {
        if (rafId) return;
        rafId = window.requestAnimationFrame(function () {
          updateDots(currentIndex());
          rafId = null;
        });
      }, { passive: true });

      updateDots(0);
    });
  }

  /* 03. Modais legais + lightbox
     ========================================================================== */
  function initDialogs() {
    var dialogIds = ['privacidade', 'cookies', 'termos'];

    function syncBodyLock() {
      document.body.classList.toggle('has-dialog', Boolean(document.querySelector('dialog[open]')));
    }

    function clearHash(id) {
      if (window.location.hash === '#' + id) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }

    function openDialog(dialog, id) {
      if (!dialog) return;
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      if (id) window.history.replaceState(null, '', '#' + id);
      syncBodyLock();
    }

    document.querySelectorAll('dialog').forEach(function (dialog) {
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) dialog.close();
      });
      dialog.addEventListener('close', function () {
        clearHash(dialog.id);
        syncBodyLock();
      });
      dialog.querySelectorAll('[data-close]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          dialog.close();
        });
      });
    });

    document.querySelectorAll('[data-legal-trigger]').forEach(function (trigger) {
      trigger.addEventListener('click', function (event) {
        event.preventDefault();
        openDialog(document.getElementById(trigger.getAttribute('data-legal-trigger')), trigger.getAttribute('data-legal-trigger'));
      });
    });

    var hashId = window.location.hash.replace('#', '');
    if (dialogIds.indexOf(hashId) !== -1) {
      openDialog(document.getElementById(hashId), hashId);
    }

    var lightbox = document.getElementById('lightbox');
    var lightboxImg = document.getElementById('lightbox-img');
    var lightboxCaption = document.getElementById('lightbox-caption');
    var lightboxItems = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
    var lightboxIndex = 0;

    function showLightboxItem(index) {
      if (!lightboxItems.length || !lightboxImg) return;
      var count = lightboxItems.length;
      lightboxIndex = ((index % count) + count) % count;
      var item = lightboxItems[lightboxIndex];
      var sourceImg = item.querySelector('img');
      lightboxImg.src = item.getAttribute('data-full');
      lightboxImg.alt = sourceImg ? sourceImg.alt : '';
      if (lightboxCaption) lightboxCaption.textContent = item.getAttribute('data-caption') || '';
    }

    lightboxItems.forEach(function (item, index) {
      item.addEventListener('click', function () {
        if (!lightbox || !lightboxImg) return;
        showLightboxItem(index);
        openDialog(lightbox, null);
      });
    });

    var lightboxPrev = document.querySelector('[data-lightbox-prev]');
    var lightboxNext = document.querySelector('[data-lightbox-next]');

    if (lightboxPrev) {
      lightboxPrev.addEventListener('click', function () {
        showLightboxItem(lightboxIndex - 1);
      });
    }

    if (lightboxNext) {
      lightboxNext.addEventListener('click', function () {
        showLightboxItem(lightboxIndex + 1);
      });
    }

    if (lightbox) {
      lightbox.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          showLightboxItem(lightboxIndex - 1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          showLightboxItem(lightboxIndex + 1);
        }
      });
    }
  }

  /* 04. Formulário de contacto
     ========================================================================== */
  function initForm() {
    var form = document.getElementById('quote-form');
    if (!form) return;

    var feedback = form.querySelector('[data-feedback]');
    var submitBtn = form.querySelector('[data-submit]');
    var originalLabel = submitBtn ? submitBtn.textContent : '';

    function showFeedback(kind, message, withMailto) {
      if (!feedback) return;
      feedback.className = 'form-feedback ' + kind;
      feedback.textContent = message;

      if (withMailto) {
        feedback.appendChild(document.createTextNode(' '));
        var link = document.createElement('a');
        link.href = 'mailto:geral@hcaixilharia.com';
        link.textContent = 'geral@hcaixilharia.com';
        feedback.appendChild(link);
      }

      feedback.tabIndex = -1;
      feedback.focus({ preventScroll: true });
    }

    function setBusy(busy) {
      if (!submitBtn) return;
      submitBtn.disabled = busy;
      submitBtn.setAttribute('aria-busy', String(busy));
      submitBtn.textContent = busy ? 'A enviar…' : originalLabel;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      if (submitBtn && submitBtn.disabled) return;

      var data = {};
      new FormData(form).forEach(function (value, key) {
        data[key] = value;
      });

      // Honeypot: se preenchido, é um bot. Fingimos sucesso sem enviar nada.
      if (data.website) {
        form.reset();
        showFeedback('is-ok', 'Pedido registado com sucesso. Entraremos em contacto brevemente.');
        return;
      }

      if (!data.rgpd) {
        showFeedback('is-error', 'Para continuar, aceite a Política de Privacidade.');
        return;
      }

      // Assunto dinâmico para evitar agrupamento no Formspree (threading).
      // O endpoint Resend (functions/api/contact.js) ignora este campo e define o seu próprio assunto.
      var when = new Date();
      var stamp = when.getFullYear() + '-' + String(when.getMonth() + 1).padStart(2, '0') + '-' + String(when.getDate()).padStart(2, '0') + ' ' + String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0');
      data._subject = 'Pedido de orçamento : ' + (data.nome || 'Website') + ' (' + stamp + ')';

      setBusy(true);

      fetch(form.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(data)
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (payload) {
            if (!response.ok) {
              var error = new Error(payload.message || 'Não foi possível enviar o pedido.');
              error.status = response.status;
              throw error;
            }
            return payload;
          });
        })
        .then(function () {
          form.reset();
          showFeedback('is-ok', 'Pedido enviado com sucesso! Entraremos em contacto brevemente.');
        })
        .catch(function (error) {
          if (error.status === 404 || error.status === 405 || error.status === 501 || error.name === 'TypeError') {
            showFeedback('is-error', 'O envio automático ainda não está disponível neste ambiente. Contacte-nos por email:', true);
          } else {
            showFeedback('is-error', error.message || 'Ocorreu um erro. Tente novamente ou contacte-nos por email.', true);
          }
        })
        .finally(function () {
          setBusy(false);
        });
    });
  }

  function init() {
    initNav();
    initCardCarousels();
    initCarousel();
    initVideos();
    initDialogs();
    initForm();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

(() => {
  const HERO_VIDEO = 'assets/video/hero.mp4';
  const OTHER_VIDEOS = [
    'assets/video/machinery.mp4',
    'assets/video/slice-of-life.mp4',
    'assets/video/work.mp4'
  ];
  const ALL_VIDEOS = [HERO_VIDEO, ...OTHER_VIDEOS];
  const FADE_MS = 700;

  const hero = document.getElementById('highlight');
  const vidA = document.getElementById('hero-video-a');
  const vidB = document.getElementById('hero-video-b');
  if (!hero || !vidA || !vidB) return;

  let activeEl = vidA;
  let standbyEl = vidB;
  let queue = [];
  let isTransitioning = false;
  let transitionTimer = null;
  let fallbackShown = false;
  const failed = new Set();

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function allVideosFailed() {
    return ALL_VIDEOS.every((src) => failed.has(src));
  }

  function buildCycle(excludeSrc) {
    const available = ALL_VIDEOS.filter((src) => !failed.has(src));
    const pool = available.filter((src) => src !== excludeSrc);
    const usable = pool.length ? pool : available;
    const others = shuffle(usable.filter((src) => src !== HERO_VIDEO));
    return usable.includes(HERO_VIDEO) ? [HERO_VIDEO, ...others] : others;
  }

  function ensureQueue() {
    if (!queue.length) {
      queue = buildCycle(activeEl.dataset.src);
    }
  }

  function markFailed(src) {
    if (!src) return;
    failed.add(src);
    queue = queue.filter((item) => item !== src);
  }

  function showFallback() {
    if (fallbackShown) return;
    fallbackShown = true;
    clearTimeout(transitionTimer);
    isTransitioning = false;
    hero.classList.add('is-fallback');
    activeEl.classList.remove('is-active');
    standbyEl.classList.remove('is-active');
    [vidA, vidB].forEach((el) => {
      try {
        el.pause();
      } catch (_) { }
    });
  }

  function setVideoSrc(el, src) {
    if (!src) return;
    el.muted = true;
    el.dataset.src = src;
    if (el.getAttribute('src') !== src) {
      el.src = src;
      el.load();
    }
  }

  function playElement(el) {
    el.muted = true;
    const promise = el.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => { });
    }
  }

  function prepareStandby(src) {
    if (!src || fallbackShown) return;
    setVideoSrc(standbyEl, src);
  }

  function startInitial() {
    if (typeof vidA.canPlayType === 'function' && vidA.canPlayType('video/mp4') === '') {
      showFallback();
      return;
    }

    ensureQueue();
    const firstSrc = queue.shift();
    if (!firstSrc) {
      showFallback();
      return;
    }

    setVideoSrc(activeEl, firstSrc);
    activeEl.classList.add('is-active');
    standbyEl.classList.remove('is-active');
    playElement(activeEl);

    ensureQueue();
    prepareStandby(queue[0]);
  }

  function finishSwap() {
    if (fallbackShown) return;
    clearTimeout(transitionTimer);
    const previous = activeEl;
    activeEl = standbyEl;
    standbyEl = previous;
    standbyEl.classList.remove('is-active');
    try {
      standbyEl.pause();
    } catch (_) { }
    isTransitioning = false;

    ensureQueue();
    if (queue.length) {
      prepareStandby(queue[0]);
    } else if (allVideosFailed()) {
      showFallback();
    }
  }

  function triggerTransition(nextSrc) {
    if (isTransitioning || fallbackShown || !nextSrc) return;
    isTransitioning = true;
    setVideoSrc(standbyEl, nextSrc);

    let onReady;
    let onStandbyError;

    const cleanup = () => {
      if (onReady) standbyEl.removeEventListener('canplay', onReady);
      if (onStandbyError) standbyEl.removeEventListener('error', onStandbyError);
    };

    const runFade = () => {
      cleanup();
      if (fallbackShown) return;
      try {
        standbyEl.currentTime = 0;
      } catch (_) { }
      playElement(standbyEl);
      standbyEl.classList.add('is-active');
      activeEl.classList.remove('is-active');
      clearTimeout(transitionTimer);
      transitionTimer = setTimeout(finishSwap, FADE_MS);
    };

    onReady = () => {
      runFade();
    };

    onStandbyError = () => {
      cleanup();
      markFailed(nextSrc);
      isTransitioning = false;
      clearTimeout(transitionTimer);
      standbyEl.classList.remove('is-active');

      ensureQueue();
      const skipSrc = queue.shift();
      if (skipSrc && !fallbackShown) {
        triggerTransition(skipSrc);
      } else {
        showFallback();
      }
    };

    if (standbyEl.readyState >= 3) {
      runFade();
    } else {
      standbyEl.addEventListener('canplay', onReady, { once: true });
      standbyEl.addEventListener('error', onStandbyError, { once: true });
      playElement(standbyEl);
    }
  }

  function playNextOnActive() {
    if (fallbackShown) return;
    ensureQueue();
    const nextSrc = queue.shift();
    if (!nextSrc) {
      showFallback();
      return;
    }

    activeEl.classList.add('is-active');
    standbyEl.classList.remove('is-active');
    setVideoSrc(activeEl, nextSrc);
    playElement(activeEl);

    ensureQueue();
    prepareStandby(queue[0]);
  }

  function handleEnded(el) {
    if (el !== activeEl || isTransitioning || fallbackShown) return;
    ensureQueue();
    const nextSrc = queue.shift();
    if (nextSrc) {
      triggerTransition(nextSrc);
    } else {
      showFallback();
    }
  }

  function handleVideoError(el) {
    if (fallbackShown) return;

    const src = el.dataset.src;
    if (!src) return;

    if (el === activeEl) {
      if (isTransitioning) return;
      markFailed(src);
      clearTimeout(transitionTimer);
      isTransitioning = false;
      activeEl.classList.remove('is-active');
      playNextOnActive();
      return;
    }

    if (el === standbyEl && !isTransitioning) {
      markFailed(src);
      standbyEl.classList.remove('is-active');
      ensureQueue();
      if (queue.length) {
        prepareStandby(queue[0]);
      } else {
        showFallback();
      }
    }
  }

  vidA.addEventListener('ended', () => handleEnded(vidA));
  vidB.addEventListener('ended', () => handleEnded(vidB));
  vidA.addEventListener('error', () => handleVideoError(vidA));
  vidB.addEventListener('error', () => handleVideoError(vidB));

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startInitial, { once: true });
  } else {
    startInitial();
  }
})();



//CARDS
const lightbox = document.querySelector('[data-img-lightbox]');
const lightboxImg = lightbox?.querySelector('[data-lightbox-img]');
const lightboxCaption = lightbox?.querySelector('[data-lightbox-caption]');
const lightboxCounter = lightbox?.querySelector('[data-lightbox-counter]');
const lightboxClose = lightbox?.querySelector('[data-lightbox-close]');
const lightboxPrev = lightbox?.querySelector('[data-lightbox-prev]');
const lightboxNext = lightbox?.querySelector('[data-lightbox-next]');

let activeGallerySlides = [];
let activeGalleryIndex = 0;
let activeSyncCallback = null;

function renderLightboxSlide(index) {
  if (!lightbox || !lightboxImg || !activeGallerySlides.length) return;
  activeGalleryIndex = ((index % activeGallerySlides.length) + activeGallerySlides.length) % activeGallerySlides.length;

  const slide = activeGallerySlides[activeGalleryIndex];
  const img = slide?.querySelector('img');
  const caption = slide?.dataset.caption || img?.alt || '';

  if (img) {
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt || caption;
  }
  if (lightboxCaption) lightboxCaption.textContent = caption;
  if (lightboxCounter) lightboxCounter.textContent = `${activeGalleryIndex + 1} / ${activeGallerySlides.length}`;

  // Mantém o carrossel pequeno do cartão sincronizado na mesma foto
  if (typeof activeSyncCallback === 'function') {
    activeSyncCallback(activeGalleryIndex);
  }
}

function openLightbox(slides, startIndex, syncCallback) {
  if (!lightbox || !slides.length) return;
  activeGallerySlides = slides;
  activeSyncCallback = syncCallback || null;

  const hasMultiple = slides.length > 1;
  if (lightboxPrev) lightboxPrev.hidden = !hasMultiple;
  if (lightboxNext) lightboxNext.hidden = !hasMultiple;

  renderLightboxSlide(startIndex);
  lightbox.hidden = false;
}

function closeLightbox() {
  if (!lightbox || !lightboxImg) return;
  lightbox.hidden = true;
  lightboxImg.src = '';
  activeGallerySlides = [];
  activeSyncCallback = null;
}

lightboxPrev?.addEventListener('click', (e) => {
  e.stopPropagation();
  renderLightboxSlide(activeGalleryIndex - 1);
});

lightboxNext?.addEventListener('click', (e) => {
  e.stopPropagation();
  renderLightboxSlide(activeGalleryIndex + 1);
});

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (e) => {
  if (!lightbox || lightbox.hidden) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') renderLightboxSlide(activeGalleryIndex - 1);
  if (e.key === 'ArrowRight') renderLightboxSlide(activeGalleryIndex + 1);
});

document.querySelectorAll('[data-card-carousel]').forEach((carousel) => {
  const viewport = carousel.querySelector('[data-card-viewport]');
  const slides = Array.from(carousel.querySelectorAll('[data-card-track] > li'));
  const prevBtn = carousel.querySelector('[data-card-prev]');
  const nextBtn = carousel.querySelector('[data-card-next]');
  const dotsWrap = carousel.querySelector('[data-card-dots]');
  const captionEl = carousel.querySelector('[data-card-caption]');
  const expandBtn = carousel.querySelector('[data-card-expand]');
  const pdfLink = carousel.closest('.product-card')?.querySelector('[data-card-pdf]');

  if (!viewport || !slides.length) return;

  let currentIndex = 0;
  let isProgrammaticScroll = false;
  let scrollTimeout = null;
  const dots = [];

  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'card-dot';
      dot.setAttribute('aria-label', `Ver imagem ${i + 1}`);
      if (i === 0) dot.setAttribute('aria-current', 'true');
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        goToSlide(i);
      });
      dotsWrap.appendChild(dot);
      dots.push(dot);
    });
  }

  function updateUI(index) {
    currentIndex = Math.max(0, Math.min(slides.length - 1, index));

    dots.forEach((d, i) => {
      if (i === currentIndex) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });

    const activeSlide = slides[currentIndex];
    const img = activeSlide?.querySelector('img');

    if (captionEl) {
      captionEl.textContent = activeSlide?.dataset.caption || img?.alt || '';
    }

    if (pdfLink) {
      const pdfUrl = activeSlide?.dataset.pdf?.trim();
      if (pdfUrl) {
        pdfLink.href = pdfUrl;
        pdfLink.textContent = activeSlide?.dataset.pdfLabel?.trim() || 'Abrir catálogo (PDF)';
        pdfLink.hidden = false;
      } else {
        pdfLink.hidden = true;
        pdfLink.textContent = '';
        pdfLink.removeAttribute('href');
      }
    }
  }

  function goToSlide(index, instant = false) {
    const clamped = ((index % slides.length) + slides.length) % slides.length;
    const width = viewport.clientWidth || 1;

    updateUI(clamped);

    isProgrammaticScroll = true;
    clearTimeout(scrollTimeout);
    viewport.scrollTo({
      left: clamped * width,
      behavior: instant ? 'auto' : 'smooth'
    });

    scrollTimeout = setTimeout(() => {
      isProgrammaticScroll = false;
    }, instant ? 50 : 450);
  }

  prevBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    goToSlide(currentIndex - 1);
  });

  nextBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    goToSlide(currentIndex + 1);
  });

  viewport.addEventListener('scroll', () => {
    if (isProgrammaticScroll) return;
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      const width = viewport.clientWidth || 1;
      const idx = Math.min(slides.length - 1, Math.max(0, Math.round(viewport.scrollLeft / width)));
      if (idx !== currentIndex) {
        updateUI(idx);
      }
    }, 80);
  }, { passive: true });

  function handleOpen() {
    openLightbox(slides, currentIndex, (newIdx) => goToSlide(newIdx, true));
  }

  expandBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    handleOpen();
  });

  viewport.addEventListener('click', handleOpen);

  updateUI(0);
});