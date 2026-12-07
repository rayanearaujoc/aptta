/* =========================================================
   Aptta — Entrar, criar conta (dados, consultoria, plano) e recuperar senha
   ========================================================= */
const view = document.getElementById('authView');
const icons = () => { if (window.lucide) lucide.createIcons(); };
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const okMail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

const S = {
  mode: location.hash === '#criar-conta' ? 'signup' : 'login',
  step: 1, tried: false, showPass: false, sent: false,
  login: { mail:'', pass:'', keep:true },
  me: { nome:'', mail:'', zap:'', pass:'', terms:false },
  biz: { logo:'', nome:'', crn:'', cidade:'', uf:'GO' },
  plan: { id:'pro', cycle:'mensal' },
};
const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const PLANS = [
  { id:'essencial', name:'Essencial', price:49, desc:'Para quem está começando a carteira.',
    feats:['Até 10 clientes ativos','Checklists e visitas técnicas','Relatórios em PDF','Calendário de visitas'] },
  { id:'pro', name:'Profissional', price:89, tag:'Mais escolhido', desc:'Para a consultora com a agenda cheia.',
    feats:['Clientes ilimitados','Plano de ação com apoio de IA','Relatórios com a sua logo','Cobrança por link de pagamento'] },
  { id:'equipe', name:'Equipe', price:159, desc:'Para consultorias com mais de uma pessoa.',
    feats:['Tudo do Profissional','Até 3 consultoras','Modelos de checklist compartilhados','Painel da equipe'] },
];
const price = p => S.plan.cycle === 'anual' ? Math.round(p.price * 10 / 12) : p.price;

function err(cond, msg){ return S.tried && cond ? `<small class="f-err">${msg}</small>` : ''; }
function passRules(p){ return [{ ok: p.length >= 8, t:'Pelo menos 8 caracteres' }, { ok: /[A-Za-z]/.test(p) && /\d/.test(p), t:'Letras e números' }]; }

/* ---------- telas ---------- */
function draw(){
  if (S.mode === 'login') view.innerHTML = loginView();
  else if (S.mode === 'forgot') view.innerHTML = forgotView();
  else view.innerHTML = signupView();
  const wide = S.mode === 'signup' && S.step === 3;
  document.querySelector('.auth-main').classList.toggle('wide', wide);
  document.querySelector('.auth-wrap').classList.toggle('is-wide', wide);
  window.scrollTo(0, 0);
  document.querySelector('.auth-legal').hidden = S.mode !== 'login';
  icons();
  bind();
}

function loginView(){
  const L = S.login;
  return `<div class="auth-card">
    <h1>Entrar</h1>
    <p class="auth-sub">Que bom te ver de novo. Acesse sua conta para continuar.</p>
    <form class="auth-form" data-form="login" novalidate>
      <div class="field"><label for="lMail">E-mail</label><input id="lMail" type="email" data-m="login.mail" value="${esc(L.mail)}" placeholder="voce@email.com" autocomplete="email">${err(!okMail(L.mail),'Informe um e-mail válido')}</div>
      <div class="field"><label for="lPass">Senha</label>
        <div class="pass"><input id="lPass" type="${S.showPass?'text':'password'}" data-m="login.pass" value="${esc(L.pass)}" placeholder="Sua senha" autocomplete="current-password">
          <button type="button" class="eye" data-eye aria-label="${S.showPass?'Esconder senha':'Mostrar senha'}"><i data-lucide="${S.showPass?'eye-off':'eye'}"></i></button></div>
        ${err(!L.pass,'Informe sua senha')}</div>
      <div class="auth-row">
        <label class="check"><input type="checkbox" data-m="login.keep" ${L.keep?'checked':''}><span class="box"></span><span class="txt">Manter conectada</span></label>
        <button type="button" class="link" data-go="forgot">Esqueci minha senha</button>
      </div>
      <button class="btn btn-primary btn-block" type="submit">Entrar</button>
    </form>
    <p class="auth-switch">Ainda não tem conta? <button class="link" data-go="signup">Criar conta grátis</button></p>
  </div>`;
}

function forgotView(){
  if (S.sent) return `<div class="auth-card center">
    <span class="auth-ic"><i data-lucide="mail-check"></i></span>
    <h1>Confira seu e-mail</h1>
    <p class="auth-sub">Se houver uma conta com <b>${esc(S.login.mail)}</b>, você vai receber um link para criar uma nova senha. O link vale por 1 hora.</p>
    <button class="btn btn-primary btn-block" data-go="login">Voltar para o login</button>
    <p class="auth-switch">Não chegou? <button class="link" data-resend>Enviar de novo</button></p>
  </div>`;
  return `<div class="auth-card">
    <button class="back" data-go="login"><i data-lucide="arrow-left"></i>Voltar</button>
    <h1>Recuperar senha</h1>
    <p class="auth-sub">Informe o e-mail da sua conta. Vamos enviar um link para você criar uma nova senha.</p>
    <form class="auth-form" data-form="forgot" novalidate>
      <div class="field"><label for="fMail">E-mail</label><input id="fMail" type="email" data-m="login.mail" value="${esc(S.login.mail)}" placeholder="voce@email.com" autocomplete="email">${err(!okMail(S.login.mail),'Informe um e-mail válido')}</div>
      <button class="btn btn-primary btn-block" type="submit">Enviar link</button>
    </form>
  </div>`;
}

function stepper(){
  const steps = ['Seus dados','Sua consultoria','Plano'];
  return `<ol class="stepper" aria-label="Etapas do cadastro">${steps.map((t, i) => {
    const n = i + 1, st = n < S.step ? 'done' : n === S.step ? 'current' : '';
    return `<li class="${st}" ${n === S.step ? 'aria-current="step"' : ''}><span class="dot">${n < S.step ? '<i data-lucide="check"></i>' : n}</span><span class="lbl">${t}</span></li>`;
  }).join('<li class="bar" aria-hidden="true"></li>')}</ol>`;
}

function signupView(){
  let body = '';
  if (S.step === 1){
    const M = S.me, rules = passRules(M.pass);
    body = `
      <h1>Crie sua conta</h1>
      <p class="auth-sub">Teste grátis por 14 dias. Não pedimos cartão agora.</p>
      <form class="auth-form" data-form="s1" novalidate>
        <div class="field"><label for="sNome">Nome completo</label><input id="sNome" data-m="me.nome" value="${esc(M.nome)}" placeholder="Como você quer ser chamada" autocomplete="name">${err(M.nome.trim().length < 3,'Informe seu nome')}</div>
        <div class="field"><label for="sMail">E-mail</label><input id="sMail" type="email" data-m="me.mail" value="${esc(M.mail)}" placeholder="voce@email.com" autocomplete="email">${err(!okMail(M.mail),'Informe um e-mail válido')}</div>
        <div class="field"><label for="sZap">WhatsApp</label><input id="sZap" data-m="me.zap" value="${esc(M.zap)}" inputmode="tel" placeholder="(00) 0 0000-0000" autocomplete="tel">${err(M.zap.replace(/\D/g,'').length < 10,'Informe um WhatsApp válido')}</div>
        <div class="field"><label for="sPass">Senha</label>
          <div class="pass"><input id="sPass" type="${S.showPass?'text':'password'}" data-m="me.pass" value="${esc(M.pass)}" placeholder="Crie uma senha" autocomplete="new-password">
            <button type="button" class="eye" data-eye aria-label="${S.showPass?'Esconder senha':'Mostrar senha'}"><i data-lucide="${S.showPass?'eye-off':'eye'}"></i></button></div>
          <ul class="rules">${rules.map(r => `<li class="${r.ok?'ok':''}"><i data-lucide="${r.ok?'circle-check':'circle'}"></i>${r.t}</li>`).join('')}</ul></div>
        <label class="check terms"><input type="checkbox" data-m="me.terms" ${M.terms?'checked':''}><span class="box"></span><span class="txt">Li e aceito os <a href="#" onclick="return false">Termos de uso</a> e a <a href="#" onclick="return false">Política de privacidade</a></span></label>
        ${err(!M.terms,'Aceite os termos para continuar')}
        <button class="btn btn-primary btn-block" type="submit">Continuar</button>
      </form>
      <p class="auth-switch">Já tem conta? <button class="link" data-go="login">Entrar</button></p>`;
  } else if (S.step === 2){
    const B = S.biz;
    body = `
      <button class="back" data-step="1"><i data-lucide="arrow-left"></i>Voltar</button>
      <h1>Sua consultoria</h1>
      <p class="auth-sub">Essas informações aparecem nos relatórios que você envia. Dá para mudar depois.</p>
      <form class="auth-form" data-form="s2" novalidate>
        <div class="logo-up">
          <label class="logo-box" for="sLogo">${B.logo ? `<img src="${B.logo}" alt="">` : '<i data-lucide="image-plus"></i>'}</label>
          <input id="sLogo" type="file" accept="image/*" hidden>
          <div><b>Logo da consultoria</b>
            <div class="logo-actions"><label for="sLogo" class="btn btn-outline btn-sm"><i data-lucide="upload"></i>${B.logo ? 'Trocar imagem' : 'Enviar imagem'}</label>${B.logo ? '<button type="button" class="btn btn-ghost btn-sm" data-rmlogo>Remover</button>' : ''}</div></div>
        </div>
        <div class="field"><label for="bNome">Nome da consultoria</label><input id="bNome" data-m="biz.nome" value="${esc(B.nome)}" placeholder="${esc(S.me.nome) || 'Ex.: Nutri Segura Consultoria'}"><small class="f-hint">Se ficar vazio, usamos o seu nome.</small></div>
        <div class="field"><label for="bCrn">Registro profissional (opcional)</label><input id="bCrn" data-m="biz.crn" value="${esc(B.crn)}" placeholder="Ex.: CRN-1 12345"></div>
        <div class="grid2">
          <div class="field"><label for="bCid">Cidade</label><input id="bCid" data-m="biz.cidade" value="${esc(B.cidade)}" placeholder="Goiânia" autocomplete="address-level2"></div>
          <div class="field"><label for="bUf">Estado</label><select id="bUf" data-m="biz.uf">${UFS.map(u => `<option ${B.uf===u?'selected':''}>${u}</option>`).join('')}</select></div>
        </div>
        <button class="btn btn-primary btn-block" type="submit">Continuar</button>
      </form>`;
  } else {
    body = `
      <button class="back" data-step="2"><i data-lucide="arrow-left"></i>Voltar</button>
      <div class="plan-head"><div><h1>Escolha seu plano</h1>
        <p class="auth-sub">14 dias grátis em qualquer plano. Você pode trocar ou cancelar quando quiser.</p></div>
        <div class="seg cycle" role="tablist" aria-label="Forma de pagamento">
          <button type="button" class="${S.plan.cycle==='mensal'?'active':''}" data-cycle="mensal">Mensal</button>
          <button type="button" class="${S.plan.cycle==='anual'?'active':''}" data-cycle="anual">Anual <span class="save">2 meses grátis</span></button>
        </div></div>
      <div class="plans" role="radiogroup" aria-label="Planos">${PLANS.map(p => `
        <button type="button" class="plan ${S.plan.id===p.id?'on':''} ${p.tag?'featured':''}" data-plan="${p.id}" role="radio" aria-checked="${S.plan.id===p.id}">
          ${p.tag ? `<span class="plan-tag">${p.tag}</span>` : ''}
          <span class="plan-top"><b>${p.name}</b><span class="radio"></span></span>
          <small class="plan-desc">${p.desc}</small>
          <span class="plan-price"><b>R$ ${price(p)}</b><small>/mês${S.plan.cycle==='anual' ? ', cobrado por ano' : ''}</small></span>
          <ul>${p.feats.map(f => `<li><i data-lucide="check"></i>${f}</li>`).join('')}</ul>
        </button>`).join('')}</div>
      <div class="plan-foot">
        <p><i data-lucide="shield-check"></i>Sem cobrança nos primeiros 14 dias. Avisamos antes do fim do teste.</p>
        <button class="btn btn-primary" data-finish><i data-lucide="check"></i>Começar teste grátis</button>
      </div>`;
  }
  return `<div class="auth-card">${stepper()}${body}</div>`;
}

/* ---------- eventos ---------- */
function setPath(path, v){ const [a, b] = path.split('.'); S[a][b] = v; }
function bind(){
  view.querySelectorAll('[data-m]').forEach(el => {
    const ev = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.dataset.m === 'me.zap'){ const d = v.replace(/\D/g,'').slice(0,11); v = d.length > 10 ? `(${d.slice(0,2)}) ${d.slice(2,3)} ${d.slice(3,7)}-${d.slice(7)}` : d.length > 6 ? `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}` : d.length > 2 ? `(${d.slice(0,2)}) ${d.slice(2)}` : d; el.value = v; }
      setPath(el.dataset.m, v);
      const fld = el.closest('.field'), chk = el.closest('.check');
      const er = fld ? fld.querySelector('.f-err') : (chk && chk.nextElementSibling && chk.nextElementSibling.classList.contains('f-err') ? chk.nextElementSibling : null);
      if (er) er.remove();
      if (el.dataset.m === 'me.pass'){
        view.querySelector('.rules').innerHTML = passRules(v).map(r => `<li class="${r.ok?'ok':''}"><i data-lucide="${r.ok?'circle-check':'circle'}"></i>${r.t}</li>`).join(''); icons();
      }
    });
  });
  const lg = view.querySelector('#sLogo');
  if (lg) lg.onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { S.biz.logo = r.result; draw(); }; r.readAsDataURL(f); };
  const form = view.querySelector('form');
  if (form) form.onsubmit = e => { e.preventDefault(); submit(form.dataset.form); };
}
function submit(kind){
  S.tried = true;
  if (kind === 'login'){
    if (!okMail(S.login.mail) || !S.login.pass) return draw();
    return enterApp();
  }
  if (kind === 'forgot'){
    if (!okMail(S.login.mail)) return draw();
    S.sent = true; S.tried = false; return draw();
  }
  if (kind === 's1'){
    const M = S.me;
    if (M.nome.trim().length < 3 || !okMail(M.mail) || M.zap.replace(/\D/g,'').length < 10 || passRules(M.pass).some(r => !r.ok) || !M.terms) return draw();
    S.step = 2; S.tried = false; S.showPass = false; return draw();
  }
  if (kind === 's2'){ S.step = 3; S.tried = false; return draw(); }
}
function enterApp(){
  try{
    if (S.biz.logo) localStorage.setItem('apttaConsultoraLogo', S.biz.logo);
  }catch(e){}
  location.href = 'index.html';
}
view.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.go){ S.mode = d.go; S.step = 1; S.tried = false; S.sent = false; S.showPass = false; history.replaceState(null, '', d.go === 'signup' ? '#criar-conta' : location.pathname); return draw(); }
  if ('eye' in d){ S.showPass = !S.showPass; const inp = t.parentNode.querySelector('input'); inp.type = S.showPass ? 'text' : 'password'; t.innerHTML = `<i data-lucide="${S.showPass?'eye-off':'eye'}"></i>`; t.setAttribute('aria-label', S.showPass ? 'Esconder senha' : 'Mostrar senha'); icons(); return; }
  if (d.step){ S.step = +d.step; S.tried = false; return draw(); }
  if ('rmlogo' in d){ S.biz.logo = ''; return draw(); }
  if (d.cycle){ S.plan.cycle = d.cycle; return draw(); }
  if (d.plan){ S.plan.id = d.plan; return draw(); }
  if ('resend' in d){ t.textContent = 'Enviado'; t.disabled = true; return; }
  if ('finish' in d) return enterApp();
});
draw();
