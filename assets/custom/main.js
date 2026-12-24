(function () {
  var header = document.getElementById('header');
  if (header) initMenu(header);
  var banner = document.getElementById('footer-pinned');
  if (banner) initBanner(banner);
  var form = document.querySelector('#form form');
  if (form) initForm(form);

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

  // Нижняя плашка «Оставить заявку»: после закрытия не показываем до конца сеанса.
  function initBanner(banner) {
    var key = 'rts-banner-closed';
    var closed = false;
    try { closed = sessionStorage.getItem(key) === '1'; } catch (e) {}
    if (!closed) banner.classList.add('js-banner-open');
    banner.querySelector('.js-footer-close').addEventListener('click', function () {
      banner.classList.remove('js-banner-open');
      try { sessionStorage.setItem(key, '1'); } catch (e) {}
    });
  }

  // Заявка считается отправленной, только если Worker ответил {"ok": true}.
  // Если Worker недоступен или не настроен, посетитель увидит контакты для связи.
  function initForm(form) {
    var success = form.querySelector('[data-form-success]');
    var error = form.querySelector('[data-form-error]');
    var inputs = form.querySelectorAll('input');

    function setBusy(busy) {
      inputs.forEach(function (input) { input.disabled = busy; });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      success.hidden = error.hidden = true;
      var data = new FormData(form);
      setBusy(true);
      fetch(form.action, { method: 'POST', body: data })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (reply) {
          if (reply.ok !== true) throw new Error('Заявка не принята');
          form.reset();
          success.hidden = false;
        })
        .catch(function () { error.hidden = false; })
        .finally(function () { setBusy(false); });
    });
  }
})();
