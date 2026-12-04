'use strict';
// Регистрация сервис-воркера (пуш-уведомления CORE). Страница в подпапке (final/) регистрирует тот же воркер из корня.
(() => {
  if (!('serviceWorker' in navigator)) return;
  const root = /\/final\/?(index\.html)?$/.test(location.pathname) ? '../' : './';
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(root + 'sw.js', { scope: root }).catch(() => {});
  });
})();
