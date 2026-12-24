(function () {
  var header = document.getElementById('header');
  if (header) initMenu(header);

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  initReveal();
  initFaq();
  initPhotos();

  window.addEventListener('load', function () {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && window.scrollY === 0) target.scrollIntoView();
    document.documentElement.classList.add('rts-loaded');
  });

  // Блоки появляются один раз, когда попадают на экран; без скрипта всё видно сразу
  function initReveal() {
    if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      var order = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.style.animationDelay = Math.min(order++, 5) * 80 + 'ms';
        entry.target.classList.add('rts-in');
        show(entry.target);
      });
      // Блоки, которые быстро пролистали, показываем сразу
      document.querySelectorAll('.rts-wait').forEach(function (el) {
        if (el.getBoundingClientRect().bottom < 0) show(el);
      });
    }, { threshold: 0.12 });
    // Переход клавишей Tab не должен попадать на скрытый блок
    document.addEventListener('focusin', function (e) {
      var hidden = e.target.closest('.rts-wait');
      if (hidden) show(hidden);
    });
    function show(el) {
      el.classList.remove('rts-wait');
      observer.unobserve(el);
    }
    document.querySelectorAll([
      '.rts-model .sb-container > :not(.rts-model__photos)', '.rts-model__photos img', '.rts-social__item',
      '#faq .sb-font-h3', '#contacts .s-form-type-2__main', '[data-type="about"] .sb-font-title', '.rts-specs__group',
      '.s-gallery-type-9__image', '.s-gallery-bricks-type-1__item', '.s-steps-type-2__image-wrapper',
      '.s-steps-type-2__block-wrapper', '.s-advantages-type-8__image-wrapper', '.s-advantages-type-8__item'
    ].join(',')).forEach(function (el) {
      el.classList.add('rts-wait');
      observer.observe(el);
    });
  }

  // Просмотр фото: на главной листаются фото одной модели, на страницах товаров все фото страницы
  function initPhotos() {
    if (!window.HTMLDialogElement) return;
    var dialog, picture, counter, photos, index;

    document.querySelectorAll('.rts-model__photos img, img.sb-image-crop').forEach(function (img, i) {
      var link = img.closest('a');
      var trigger = link || img;
      if (!link) {
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-label', 'Увеличить фото ' + (i + 1) + ': ' + img.alt);
      }
      img.classList.add('rts-photo');
      trigger.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        open(img);
      });
      if (!link) trigger.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        open(img);
      });
    });

    function open(img) {
      if (!dialog) build();
      var group = img.closest('.rts-model__photos') || document;
      photos = Array.prototype.slice.call(group.querySelectorAll('.rts-photo'));
      dialog.classList.toggle('rts-viewer_single', photos.length < 2);
      dialog.showModal();
      show(photos.indexOf(img));
    }

    function show(i) {
      index = (i + photos.length) % photos.length;
      var link = photos[index].closest('a');
      picture.style.visibility = 'hidden';
      picture.alt = photos[index].alt;
      picture.src = link ? link.href : photos[index].src;
      counter.textContent = photos.length > 1 ? index + 1 + ' из ' + photos.length : '';
      if (picture.complete) fit();
    }

    // Небольшие снимки увеличиваем не больше чем в полтора раза, чтобы не размывались
    function fit() {
      if (!dialog.open || !picture.complete || !picture.naturalWidth) return;
      var k = Math.min(window.innerWidth * 0.94 / picture.naturalWidth, window.innerHeight * 0.8 / picture.naturalHeight, 1.5);
      picture.style.width = Math.round(picture.naturalWidth * k) + 'px';
      picture.style.height = Math.round(picture.naturalHeight * k) + 'px';
      picture.style.visibility = '';
    }

    function build() {
      dialog = document.createElement('dialog');
      dialog.className = 'rts-viewer';
      dialog.setAttribute('aria-label', 'Просмотр фото');
      dialog.innerHTML = '<img class="rts-viewer__photo" alt="">' +
        '<button type="button" class="rts-viewer__button rts-viewer__prev" aria-label="Предыдущее фото">' + icon('M15 5l-7 7 7 7') + '</button>' +
        '<button type="button" class="rts-viewer__button rts-viewer__next" aria-label="Следующее фото">' + icon('M9 5l7 7-7 7') + '</button>' +
        '<button type="button" class="rts-viewer__button rts-viewer__close" aria-label="Закрыть">' + icon('M6 6l12 12M18 6L6 18') + '</button>' +
        '<span class="rts-viewer__counter" aria-live="polite"></span>';
      document.body.appendChild(dialog);
      picture = dialog.querySelector('img');
      counter = dialog.querySelector('.rts-viewer__counter');
      picture.addEventListener('load', fit);
      picture.addEventListener('error', function () {
        counter.textContent = 'Фото не загрузилось';
      });
      window.addEventListener('resize', fit);
      dialog.querySelector('.rts-viewer__prev').addEventListener('click', function () { show(index - 1); });
      dialog.querySelector('.rts-viewer__next').addEventListener('click', function () { show(index + 1); });
      dialog.addEventListener('click', function (e) {
        if (e.target === dialog || e.target.closest('.rts-viewer__close')) dialog.close();
      });
      dialog.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') show(index - 1);
        if (e.key === 'ArrowRight') show(index + 1);
      });
      var startX = null;
      var startY = 0;
      dialog.addEventListener('touchstart', function (e) {
        startX = e.touches.length === 1 ? e.touches[0].clientX : null;
        startY = e.touches[0].clientY;
      }, { passive: true });
      dialog.addEventListener('touchend', function (e) {
        if (startX === null || photos.length < 2) return;
        var shift = e.changedTouches[0].clientX - startX;
        var shiftY = e.changedTouches[0].clientY - startY;
        startX = null;
        if (Math.abs(shift) > 50 && Math.abs(shift) > Math.abs(shiftY)) show(index + (shift < 0 ? 1 : -1));
      });
    }

    function icon(path) {
      return '<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
    }
  }

  function initFaq() {
    document.querySelectorAll('details.s-faq-type-3__question').forEach(function (item) {
      var answer = item.querySelector('.s-faq-type-3__answer');
      var animation = null;
      item.querySelector('summary').addEventListener('click', function (e) {
        if (reducedMotion.matches || !answer.animate) return;
        e.preventDefault();
        var opening = !item.open || item.classList.contains('rts-closing');
        var from = item.open ? answer.offsetHeight : 0;
        if (animation) animation.cancel();
        item.open = true;
        item.classList.toggle('rts-closing', !opening);
        animation = answer.animate(
          { height: [from + 'px', (opening ? answer.scrollHeight : 0) + 'px'] },
          { duration: 300, easing: 'ease-out' }
        );
        animation.onfinish = function () {
          animation = null;
          if (!opening) item.open = false;
          item.classList.remove('rts-closing');
        };
      });
    });
  }

  function initMenu(header) {
    var burger = header.querySelector('.js-burger');
    var menu = header.querySelector('.js-menu');

    function setMenu(open) {
      header.classList.toggle('rts-menu-open', open);
      burger.classList.toggle('js-burger_open', open);
      menu.classList.toggle('js-menu_open', open);
      document.body.classList.toggle('rts-no-scroll', open);
      burger.setAttribute('aria-expanded', String(open));
    }

    burger.addEventListener('click', function () {
      setMenu(!menu.classList.contains('js-menu_open'));
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    header.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('js-menu_open')) {
        setMenu(false);
        burger.focus();
      }
    });
    window.matchMedia('(min-width: 960px)').addEventListener('change', function () {
      setMenu(false);
    });
  }
})();
