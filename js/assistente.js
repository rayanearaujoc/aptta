/* =========================================================
   Aptta — Assistente (protótipo)
   - O botão pode ser arrastado para qualquer lugar da tela; ao soltar,
     encosta na lateral mais próxima e a posição fica salva.
   - O microfone só simula a conversa por voz (não usa voz de verdade).
   ========================================================= */
(function(){
  const fab = document.getElementById('fab');
  const box = document.getElementById('chatbox');
  const POS_KEY = 'apttaAssistentePos', M = 16;

  /* ---------- arrastar ---------- */
  function place(p, animate){
    const s = fab.offsetWidth || 54, w = window.innerWidth, h = window.innerHeight;
    const c = { x: Math.min(Math.max(M, p.x), w - s - M), y: Math.min(Math.max(M + 56, p.y), h - s - M) };
    fab.classList.toggle('snap', !!animate);
    Object.assign(fab.style, { left: c.x + 'px', top: c.y + 'px', right: 'auto', bottom: 'auto' });
    return c;
  }
  function restore(){
    try{ const s = JSON.parse(localStorage.getItem(POS_KEY)); if (s) place({ x: s.side === 'left' ? M : window.innerWidth, y: s.y * window.innerHeight }); }catch(e){}
  }
  let drag = null;
  fab.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const r = fab.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false };
    fab.setPointerCapture(e.pointerId);
  });
  fab.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
    if (!drag.moved){ drag.moved = true; fab.classList.add('dragging'); app.classList.remove('chat-open'); }
    place({ x: e.clientX - drag.ox, y: e.clientY - drag.oy });
  });
  fab.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved; drag = null;
    fab.classList.remove('dragging');
    if (!moved) return toggle();
    const r = fab.getBoundingClientRect(), left = r.left + r.width / 2 < window.innerWidth / 2;
    const c = place({ x: left ? M : window.innerWidth, y: r.top }, true);
    try{ localStorage.setItem(POS_KEY, JSON.stringify({ side: left ? 'left' : 'right', y: c.y / window.innerHeight })); }catch(err){}
  });
  fab.addEventListener('pointercancel', () => { drag = null; fab.classList.remove('dragging'); });
  fab.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggle(); } });
  window.addEventListener('resize', () => { if (fab.style.left) restore(); });

  /* a janela abre ao lado do botão, para cima ou para baixo conforme o espaço */
  function placeBox(){
    const st = box.style; st.left = st.right = st.top = st.bottom = st.maxHeight = '';
    if (!fab.style.left) return;
    const r = fab.getBoundingClientRect(), w = window.innerWidth, h = window.innerHeight;
    const up = r.top + r.height / 2 > h / 2;
    if (up) st.bottom = (h - r.top + 12) + 'px'; else st.top = (r.bottom + 12) + 'px';
    st.maxHeight = (up ? r.top : h - r.bottom) - 12 - M + 'px';
    if (w <= 640){ st.left = '12px'; st.right = '12px'; return; }
    if (r.left + r.width / 2 > w / 2) st.right = (w - r.right) + 'px'; else st.left = r.left + 'px';
  }
  function toggle(){ if (!app.classList.contains('chat-open')) placeBox(); app.classList.toggle('chat-open'); }
  AptChat.mount(box, 'panel');

  restore();
})();
