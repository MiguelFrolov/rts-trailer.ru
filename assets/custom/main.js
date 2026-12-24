(function () {
  var header = document.getElementById('header');
  if (header) initMenu(header);

  window.addEventListener('load', function () {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && window.scrollY === 0) target.scrollIntoView();
    document.documentElement.classList.add('rts-loaded');
  });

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
