(function () {
  var header = document.getElementById('header');
  if (header) initMenu(header);

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  initReveal();
  initFaq();

  window.addEventListener('load', function () {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && window.scrollY === 0) target.scrollIntoView();
    document.documentElement.classList.add('rts-loaded');
  });

  // Блоки ниже экрана появляются один раз при прокрутке; без скрипта всё видно сразу
  function initReveal() {
    if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        var below = !entry.isIntersecting && entry.boundingClientRect.top > 0;
        if (below) {
          el.classList.add('rts-wait');
          return;
        }
        if (entry.isIntersecting && el.classList.contains('rts-wait')) el.classList.add('rts-in');
        el.classList.remove('rts-wait');
        observer.unobserve(el);
      });
      // Блоки, которые быстро пролистали, показываем сразу
      document.querySelectorAll('.rts-wait').forEach(function (el) {
        if (el.getBoundingClientRect().bottom < 0) {
          el.classList.remove('rts-wait');
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.rts-model .sb-container > :not(.rts-model__photos), .rts-model__photos img, .rts-social__item, #faq .sb-font-h3, #contacts .s-form-type-2__main').forEach(function (el) {
      observer.observe(el);
    });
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
