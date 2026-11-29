'use strict';
// PROJECT K - FINAL (адрес записан в NFC-метку ключа). Экран - как панель ящика FINAL (реф. 4).
// До 07.01.2027 - LOCKED + T-MINUS; с 07.01 - ACCESS GRANTED и место под видео Марины (пока заглушка).
(function () {
  const el = document.getElementById('fin');
  function draw() {
    const S = PK.state();
    const screen = S.final
      ? `<div class="a">PROJECT K</div><div class="d">ACCESS GRANTED</div><div class="b">FINAL AUTHORIZATION · 07.01.2027</div>
         <div class="fin-video" id="video">VIDEO MESSAGE · UPLOAD PENDING</div>`
      : `<div class="a">PROJECT K</div><div class="b">classified contents</div><div class="c">KEY REQUIRED</div>
         <div class="d">LOCKED UNTIL 07.01.2027</div><div class="tm">T-MINUS <span id="tm">${PK.tminus(PK.D.fin)}</span></div>`;
    el.innerHTML = `<div class="fin"><div class="fin-title">FINAL</div><div class="fin-panel"><div class="fin-screen">${screen}</div></div>
      <a href="${PK.keep('../index.html')}">‹ CONTROL CENTER</a></div>`;
  }
  draw();
  setInterval(() => { const t = document.getElementById('tm'); if (t) t.textContent = PK.tminus(PK.D.fin); if (!t && !PK.state().final) draw(); }, 1000);
})();
