/* =========================================================
   Aptta — telas finais dos fluxos (checklist e visita técnica)
   Revisão → prévia do relatório → finalização.
   Cada fluxo monta os dados; aqui só o desenho e os eventos comuns.
   ========================================================= */
(function(){
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sv = (d, w = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    back: sv('<path d="M15 6s-6 4.42-6 6 6 6 6 6"/>'),
    chev: sv('<path d="M9 6s6 4.42 6 6-6 6-6 6"/>'),
    alert: sv('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'),
    check: sv('<path d="M5 12.5l4.2 4.2L19 7"/>', 2.2),
    x: sv('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 2.2),
    dash: sv('<path d="M6 12h12"/>', 2.2),
    eye: sv('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
    down: sv('<path d="M12 4v11m0 0l4-4.4M12 15l-4-4.4"/><path d="M4 15.5c0 2.8 0 4.2.9 5.1.9.9 2.3.9 5.1.9h4c2.8 0 4.2 0 5.1-.9.9-.9.9-2.3.9-5.1"/>'),
    share: sv('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/>'),
    file: sv('<path d="M14 3H9.4C7.2 3 6 3 5.2 3.8 4.4 4.6 4.4 5.8 4.4 8v8c0 2.2 0 3.4.8 4.2.8.8 2 .8 4.2.8h5.2c2.2 0 3.4 0 4.2-.8.8-.8.8-2 .8-4.2V8.4z"/><path d="M14 3v3.2c0 1.2 0 1.8.4 2.2.4.4 1 .4 2.2.4h3"/><path d="M8.5 13l2.2 2.2 4.3-4.4"/>'),
    edit: sv('<path d="M15.2 6l1.4-1.4a2 2 0 0 1 2.8 2.8L18 8.8M15.2 6L7 14.2c-1 1-1.6 1.6-1.9 2.2-.4.6-.7 2.1-1.1 3.6 1.5-.4 3-.7 3.6-1.1.6-.3 1.2-.9 2.2-1.9L18 8.8M15.2 6L18 8.8"/>'),
    plus: sv('<path d="M12 5v14M19 12H5"/>', 1.8)
  };
  const ANSW = { C:['c', I.check, 'Conforme'], NC:['nc', I.x, 'Não conforme'], NA:['na', I.dash, 'Não se aplica'] };
  const answer = a => a && ANSW[a] ? `<span class="rv-ans ${ANSW[a][0]}">${ANSW[a][1]}${ANSW[a][2]}</span>` : `<span class="rv-ans none">Sem resposta</span>`;
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  /* ---------------- revisão ---------------- */
  function review(o){
    return `<div class="fr-shell rv">
      <header class="fr-top"><div class="fr-in">
        <button class="fr-back" data-fr="back">${I.back}Voltar</button>
        <h1 class="fr-title">${esc(o.title)}</h1><p class="fr-sub">${esc(o.sub)}</p>
        ${o.editing ? `<p class="fr-edit">Editando a visita de ${esc(o.editing)}</p>` : ''}
      </div></header>
      <main class="fr-body"><div class="fr-in">
        <div class="rv-stats">${o.stats.map(s => `<div><b>${s.v}</b><span>${esc(s.l)}</span></div>`).join('')}</div>
        ${o.banner ? `<button class="rv-banner" data-fr="banner"><span class="rv-banner-ic">${I.alert}</span><span class="rv-banner-txt"><b>${esc(o.banner.title)}</b><small>${esc(o.banner.text)}</small></span><span class="rv-banner-go">${esc(o.banner.action)}${I.chev}</span></button>` : ''}
        ${o.note ? `<p class="rv-note">${esc(o.note)}</p>` : ''}
        ${o.sections.map(s => `<section class="rv-sec">
          <div class="rv-sec-head"><h2>${esc(s.name)}</h2>${s.meta ? `<span>${s.meta}</span>` : ''}</div>
          <div class="rv-list">${s.rows.map(row).join('') || `<p class="rv-empty">Nada registrado neste tópico.</p>`}${s.foot || ''}</div>
        </section>`).join('')}
        ${o.extra || ''}
      </div></main>
      <footer class="fr-foot"><div class="fr-in"><button class="fr-pri" data-fr="generate">${I.file}${esc(o.cta || 'Gerar relatório')}</button></div></footer>
    </div>`;
  }
  function row(r){
    return `<div class="rv-row ${r.answer === null ? 'is-pending' : ''}" data-fr="row" data-id="${r.id}" role="button" tabindex="0">
      <div class="rv-row-main">
        ${r.num ? `<span class="rv-num">${esc(r.num)}</span>` : ''}
        <div class="rv-row-txt">
          <p class="rv-q">${esc(r.text)}</p>
          ${r.answer !== undefined ? answer(r.answer) : ''}
          ${r.time ? `<p class="rv-time">Registrado às ${esc(r.time)}</p>` : ''}
          ${r.photos && r.photos.length ? `<div class="rv-thumbs">${r.photos.map(p => `<span style="background-image:url('${p}')"></span>`).join('')}</div>` : ''}
          ${r.comment ? `<p class="rv-cm"><b>Comentário</b><em>${esc(r.comment)}</em></p>` : ''}
          ${r.plan ? planLine(r.id, r.plan) : ''}
          ${r.missingPlan ? `<div class="rv-noplan"><span>${I.alert}Sem plano de ação</span><button data-fr="plan" data-id="${r.id}">${I.plus}Criar plano</button></div>` : ''}
          ${r.prev ? `<p class="rv-prev">Plano da última visita <span class="rv-pill ${r.prev === 'concluido' ? 'ok' : 'warn'}">${r.prev === 'concluido' ? 'Concluído' : 'Pendente'}</span></p>` : ''}
        </div>
        <span class="rv-go">${I.chev}</span>
      </div>
    </div>`;
  }
  const planLine = (id, p) => `<div class="rv-plan"><div><b>Plano de ação</b><p>${esc(p.what)}</p>${p.until ? `<small>Deve ser feito até ${esc(p.until)}</small>` : ''}</div><button data-fr="plan" data-id="${id}">${I.edit}Editar</button></div>`;
  /* plano do tópico (visita técnica), fora das linhas */
  const topicPlan = (id, p) => p ? `<div class="rv-row rv-row-plan">${planLine(id, p)}</div>`
    : `<div class="rv-row rv-row-plan"><div class="rv-noplan soft"><span>Sem plano de ação neste tópico</span><button data-fr="plan" data-id="${id}">${I.plus}Criar plano</button></div></div>`;

  /* ---------------- prévia ---------------- */
  function preview(o){
    const team = o.team || [];
    const opts = `
      ${o.pages && o.pages.length ? `<section class="pv-card"><h2>Páginas do PDF</h2>
        ${o.pages.map(p => `<label class="pv-check ${p.locked ? 'locked' : ''}"><input type="checkbox" data-fr="page" data-k="${p.k}" ${p.on ? 'checked' : ''} ${p.locked ? 'disabled' : ''}><span class="pv-box">${I.check}</span><span>${esc(p.label)}${p.hint ? `<small>${esc(p.hint)}</small>` : ''}</span></label>`).join('')}
      </section>` : ''}
      <section class="pv-card"><h2>Assinaturas</h2>
        <label class="pv-field"><span>Consultora</span><input id="pv-consultant" value="${esc(o.consultant)}" placeholder="Seu nome no relatório"></label>
        <p class="pv-lbl">Do estabelecimento</p>
        ${team.length ? team.map((m, i) => `<label class="pv-check"><input type="checkbox" data-fr="signer" data-i="${i}" ${m.on ? 'checked' : ''}><span class="pv-box">${I.check}</span><span>${esc(m.nome)}<small>${esc(m.cargo)}</small></span></label>`).join('')
          : `<p class="pv-hint">Nenhum membro da equipe assina relatórios. Cadastre em Configurações do cliente.</p>`}
      </section>`;
    return `<div class="fr-shell pv">
      <header class="fr-top"><div class="fr-in wide">
        <button class="fr-back" data-fr="back">${I.back}Voltar</button>
        <h1 class="fr-title">Prévia do relatório</h1><p class="fr-sub">${esc(o.sub)}</p>
        ${o.editing ? `<p class="fr-edit">Editando a visita de ${esc(o.editing)}</p>` : ''}
      </div></header>
      <main class="fr-body"><div class="fr-in wide pv-grid">
        <aside class="pv-aside">${opts}
          <button class="fr-pri pv-aside-cta" data-fr="finalize">${I.check}${esc(o.cta)}</button>
          ${o.editing ? `<p class="pv-hint">O relatório emitido antes continua guardado no histórico.</p>` : ''}
        </aside>
        <div class="pv-paper"><article class="rpt pv-sheet">${AptReport.body(o.doc)}</article></div>
      </div></main>
      <footer class="fr-foot pv-foot"><div class="fr-in"><button class="fr-pri" data-fr="finalize">${I.check}${esc(o.cta)}</button></div></footer>
    </div>`;
  }

  /* ---------------- confirmação e finalização ---------------- */
  const confirm = o => `<div class="fr-modal-ov"><div class="fr-modal" role="dialog" aria-modal="true" aria-labelledby="fr-mt">
    <h2 id="fr-mt">${esc(o.title)}</h2><p>${esc(o.text)}</p>
    ${o.list ? `<ul class="fr-mlist">${o.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <div class="fr-mact">${o.cancel ? `<button class="fr-sec" data-fr="m-cancel">${esc(o.cancel)}</button>` : ''}${o.ok ? `<button class="fr-pri" data-fr="m-ok">${esc(o.ok)}</button>` : ''}</div>
  </div></div>`;

  const finalized = o => `<div class="fr-shell fz"><main class="fz-in">
    <span class="fz-ic">${I.check}</span>
    <h1>${esc(o.title)}</h1><p>${esc(o.text)}</p>
    <div class="fz-doc"><span class="fz-doc-ic">${I.file}</span><span class="fz-doc-txt"><b>${esc(o.docTitle)}</b><small>Gerado em ${esc(o.doc.gerado)}</small></span></div>
    <button class="fr-pri" data-fr="fz-open">${I.eye}Ver relatório</button>
    <div class="fz-row"><button class="fr-sec" data-fr="fz-download">${I.down}Baixar PDF</button><button class="fr-sec" data-fr="fz-share">${I.share}Compartilhar</button></div>
    <button class="fz-link" data-fr="fz-home">${esc(o.home || 'Voltar ao início')}</button>
  </main></div>`;

  const CSS = `
.fr-shell{position:absolute;inset:0;z-index:25;display:flex;flex-direction:column;background:#EEF0ED;color:#1B1F1C;font-family:"Plus Jakarta Sans",system-ui,sans-serif}
.fr-in{width:100%;max-width:760px;margin:0 auto;padding:0 16px}
.fr-in.wide{max-width:1240px}
.fr-top{background:#fff;border-bottom:1px solid #E1E4E0;padding:12px 0 14px;flex:0 0 auto}
.fr-back{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 6px 0 0;border:0;background:none;color:#454C48;font-weight:600;font-size:13px;font-family:inherit;cursor:pointer}
.fr-back svg{width:16px;height:16px}
.fr-edit{margin:2px 0 0;font-size:12.5px;color:#737A76}
.edit-flag{margin:2px 0 0;font-size:12px;line-height:1.4;color:#737A76}
.fr-title{margin:6px 0 0;font:700 20px/1.25 "Playfair Display",Georgia,serif}
.fr-sub{margin:2px 0 0;font-size:12.5px;color:#737A76}
.fr-body{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:16px 0 24px}
.fr-foot{flex:0 0 auto;background:#fff;border-top:1px solid #E1E4E0;padding:12px 0 calc(12px + env(safe-area-inset-bottom))}
.fr-pri,.fr-sec{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:50px;padding:0 20px;border-radius:12px;font-weight:700;font-size:14.5px;font-family:inherit;cursor:pointer;width:100%}
.fr-pri{border:0;background:#0F6E56;color:#fff}.fr-pri:hover{background:#0B5A46}
.fr-sec{border:1px solid #D6DAD5;background:#fff;color:#1B1F1C}.fr-sec:hover{background:#F6F7F5}
.fr-pri svg,.fr-sec svg{width:17px;height:17px}
.fr-shell button:focus-visible,.fr-shell [tabindex]:focus-visible,.fr-shell input:focus-visible,.fr-shell textarea:focus-visible{outline:2px solid #0F6E56;outline-offset:2px}
@media (min-width:720px){.fr-foot .fr-in{display:flex;justify-content:flex-end}.fr-foot .fr-pri{width:auto;height:44px;font-size:14px}}

/* revisão */
.rv-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:#fff;border:1px solid #E1E4E0;border-radius:12px;overflow:hidden}
.rv-stats div{padding:12px 14px;border-left:1px solid #E1E4E0}.rv-stats div:first-child{border-left:0}
.rv-stats b{display:block;font-size:20px;line-height:1.15;font-weight:700}.rv-stats span{font-size:11.5px;color:#737A76}
@media (max-width:520px){.rv-stats{grid-template-columns:1fr 1fr}.rv-stats div:nth-child(3){border-left:0}.rv-stats div:nth-child(n+3){border-top:1px solid #E1E4E0}}
.rv-banner{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px 12px;width:100%;margin-top:12px;padding:12px 14px;border:1px solid #F0D9B0;border-radius:12px;background:#fff;text-align:left;font-family:inherit;color:inherit;cursor:pointer}
.rv-banner-ic{width:34px;height:34px;flex:0 0 auto;border-radius:10px;background:#FDF1DC;color:#9A5B00;display:grid;place-items:center}.rv-banner-ic svg{width:18px;height:18px}
.rv-banner-txt{flex:1 1 auto}.rv-banner-txt b{display:block;font-size:13.5px}.rv-banner-txt small{display:block;font-size:12px;color:#737A76;margin-top:1px}
.rv-banner-go{display:inline-flex;align-items:center;gap:2px;font-size:12.5px;font-weight:700;color:#0F6E56;white-space:nowrap}.rv-banner-go svg{width:15px;height:15px}
@media (max-width:520px){.rv-banner{grid-template-columns:auto minmax(0,1fr);align-items:start}.rv-banner-go{grid-column:2}}
.rv-note{margin:12px 0 0;font-size:12.5px;color:#737A76}
.rv-sec{margin-top:22px}
.rv-sec-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 2px 8px}
.rv-sec-head h2{margin:0;font:700 17px/1.3 "Playfair Display",Georgia,serif}
.rv-sec-head span{font-size:12px;color:#737A76;white-space:nowrap}
.rv-list{background:#fff;border:1px solid #E1E4E0;border-radius:12px;overflow:hidden}
.rv-row{padding:14px 14px 14px 16px;border-top:1px solid #EEF0ED;cursor:pointer}
.rv-row:first-child{border-top:0}
.rv-row:hover{background:#FAFBFA}
.rv-row.is-pending{background:#FFFBF3}
.rv-row-main{display:flex;gap:10px;align-items:flex-start}
.rv-num{flex:0 0 auto;min-width:26px;font-size:12.5px;font-weight:600;color:#737A76;padding-top:1px;font-variant-numeric:tabular-nums}
.rv-row-txt{flex:1 1 auto}
.rv-q{margin:0;font-size:13.5px;line-height:1.5}
.rv-go{flex:0 0 auto;color:#9AA19D;padding-top:2px}.rv-go svg{width:16px;height:16px}
.rv-ans{display:inline-flex;align-items:center;gap:5px;margin-top:6px;font-size:12.5px;font-weight:600}
.rv-ans svg{width:14px;height:14px}
.rv-ans.c{color:#0F6E56}.rv-ans.nc{color:#B3352F}.rv-ans.na{color:#737A76;font-weight:500}.rv-ans.none{color:#9A5B00}
.rv-time{margin:4px 0 0;font-size:11.5px;color:#737A76}
.rv-thumbs{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.rv-thumbs span{width:64px;height:48px;border-radius:6px;background:#E7E9E6 center/cover}
.rv-cm{margin:10px 0 0;font-size:13px}.rv-cm b{display:block;font-size:12.5px}.rv-cm em{color:#454C48}
.rv-plan{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-top:10px;padding-top:10px;border-top:1px dashed #E1E4E0}
.rv-plan b{display:block;font-size:12.5px}.rv-plan p{margin:1px 0 0;font-size:13px}.rv-plan small{display:block;margin-top:2px;font-size:12px;color:#454C48}
.rv-plan button,.rv-noplan button{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 10px;border:1px solid #D6DAD5;border-radius:8px;background:#fff;color:#1B1F1C;font-weight:600;font-size:12.5px;font-family:inherit;cursor:pointer}
.rv-plan button svg,.rv-noplan button svg{width:14px;height:14px}
.rv-noplan{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;padding:8px 8px 8px 10px;border-radius:8px;background:#FDF1DC;color:#8A5300;font-size:12.5px;font-weight:600}
.rv-noplan > span{display:inline-flex;align-items:center;gap:6px}.rv-noplan > span svg{width:15px;height:15px}
.rv-noplan.soft{margin:0;background:#F4F5F3;color:#454C48;font-weight:500}
.rv-row-plan{cursor:default;background:#fff}.rv-row-plan:hover{background:#fff}.rv-row-plan .rv-plan{margin:0;padding:0;border:0}
.rv-prev{display:flex;align-items:center;gap:8px;margin:8px 0 0;font-size:12.5px;color:#454C48}
.rv-pill{display:inline-flex;height:22px;align-items:center;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:700}
.rv-pill.warn{background:#FDF1DC;color:#8A5300}.rv-pill.ok{background:#E3F2EA;color:#0F6E56}
.rv-empty{margin:0;padding:14px 16px;font-size:13px;color:#737A76}
.rv-field{margin-top:22px}
.rv-field h2{margin:0 2px 2px;font:700 17px/1.3 "Playfair Display",Georgia,serif}
.rv-field p{margin:0 2px 8px;font-size:12.5px;color:#737A76}
.rv-field textarea{width:100%;min-height:110px;padding:12px 14px;border:1px solid #D6DAD5;border-radius:12px;background:#fff;font-size:14px;line-height:1.5;font-family:inherit;color:inherit;resize:vertical}
.rv-field textarea:focus{outline:none;border-color:#0F6E56}
.rv-opt{display:flex;gap:12px;align-items:flex-start;width:100%;margin-top:12px;padding:14px;border:1px solid #E1E4E0;border-radius:12px;background:#fff;text-align:left;font-family:inherit;color:inherit;cursor:pointer}
.rv-opt .pv-box{margin-top:1px}.rv-opt b{display:block;font-size:13.5px}.rv-opt small{display:block;font-size:12px;color:#737A76;margin-top:2px}

/* revisão do checklist: um cartão por item, como antes */
.ck-banner{display:flex;gap:12px;align-items:flex-start;margin-top:12px;padding:12px 14px;border:1px solid #F0D9B0;border-radius:12px;background:#fff}
.ck-banner .rv-banner-ic{margin-top:1px}
.ck-banner b{display:block;font-size:13.5px}
.ck-banner button{margin-top:4px;padding:0;border:0;background:none;color:#0F6E56;font-weight:700;font-size:12.5px;font-family:inherit;cursor:pointer}
.ck-card{background:#fff;border:1px solid #E1E4E0;border-radius:12px;padding:14px 16px;cursor:pointer}
.ck-card + .ck-card{margin-top:8px}
.ck-card:hover{border-color:#CDD2CC}
.ck-card.is-pending{border-color:#F0D9B0;background:#FFFBF3}
.ck-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.ck-q{margin:0;font-size:13.5px;line-height:1.5}
.ck-q b{font-weight:700;margin-right:2px}
.ck-q.clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ck-top .rv-ans{margin-top:1px;flex:0 0 auto;white-space:nowrap}
.ck-card .rv-thumbs{margin-top:10px}
.ck-cm{margin:8px 0 0;font-size:13px;font-style:italic;color:#454C48}
.ck-prev{display:flex;align-items:center;gap:8px;margin:8px 0 0;font-size:12.5px;color:#454C48}
.ck-plan{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:10px;padding:10px 12px;border-radius:10px;background:#F4F5F3}
.ck-plan b{display:block;font-size:12.5px}.ck-plan p{margin:1px 0 0;font-size:13px}
.ck-plan button{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 10px;border:1px solid #D6DAD5;border-radius:8px;background:#fff;color:#1B1F1C;font-weight:600;font-size:12.5px;font-family:inherit;cursor:pointer}
.ck-plan button svg{width:14px;height:14px}
.ck-noplan{margin-top:10px;padding:9px 12px;border-radius:10px;background:#F4F5F3;font-size:12.5px;color:#737A76}
.ck-sec{margin-top:22px}

/* prévia */
.pv-grid{display:flex;flex-direction:column;gap:16px}
.pv-card{background:#fff;border:1px solid #E1E4E0;border-radius:12px;padding:14px 16px}
.pv-card + .pv-card{margin-top:12px}
.pv-card h2{margin:0 0 6px;font-size:14px;font-weight:700;font-family:inherit}
.pv-check{display:flex;align-items:flex-start;gap:10px;min-height:40px;padding:8px 0;cursor:pointer;font-size:13.5px}
.pv-check + .pv-check{border-top:1px solid #EEF0ED}
.pv-check input{position:absolute;opacity:0;width:1px;height:1px}
.pv-check small{display:block;font-size:12px;color:#737A76}
.pv-box{flex:0 0 auto;width:20px;height:20px;border:1.5px solid #B9BFBA;border-radius:6px;display:grid;place-items:center;color:#fff;background:#fff;margin-top:1px}
.pv-box svg{width:13px;height:13px;opacity:0}
.pv-check input:checked + .pv-box,.rv-opt.on .pv-box{background:#0F6E56;border-color:#0F6E56}
.pv-check input:checked + .pv-box svg,.rv-opt.on .pv-box svg{opacity:1}
.pv-check input:focus-visible + .pv-box{outline:2px solid #0F6E56;outline-offset:2px}
.pv-check.locked{cursor:default;color:#737A76}.pv-check.locked .pv-box{background:#B9BFBA;border-color:#B9BFBA}
.pv-field{display:block;margin:4px 0 10px}.pv-field span{display:block;font-size:12.5px;font-weight:600;margin-bottom:4px}
.pv-field input{width:100%;height:42px;padding:0 12px;border:1px solid #D6DAD5;border-radius:10px;font-size:13.5px;font-family:inherit;color:inherit;background:#fff}
.pv-field input:focus{outline:none;border-color:#0F6E56}
.pv-lbl{margin:8px 0 0;font-size:12.5px;font-weight:600}
.pv-hint{margin:8px 0 0;font-size:12px;color:#737A76}
.pv-aside-cta{display:none}
.pv-paper{min-width:0}
.pv-sheet{max-width:794px;margin:0 auto;padding:28px 18px;border-radius:4px;box-shadow:0 1px 3px rgba(0,0,0,.08),0 12px 40px rgba(0,0,0,.06)}
.pv-sheet .r-doc-foot{display:none}
@media (min-width:640px){.pv-sheet{padding:48px 52px}}
@media (min-width:1024px){
  .pv-grid{display:grid;grid-template-columns:300px minmax(0,1fr);align-items:start;gap:24px}
  .pv-aside{position:sticky;top:0}
  .pv-aside-cta{display:inline-flex;margin-top:12px;height:46px}
  .pv-foot{display:none}
}

/* modal */
.fr-modal-ov{position:fixed;inset:0;z-index:300;background:rgba(17,24,20,.36);display:flex;align-items:flex-end;justify-content:center;font-family:"Plus Jakarta Sans",sans-serif}
.fr-modal{width:100%;max-width:440px;background:#fff;border-radius:18px 18px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));color:#1B1F1C}
@media (min-width:720px){.fr-modal-ov{align-items:center}.fr-modal{border-radius:16px;padding:22px}}
.fr-modal h2{margin:0;font-size:17px;font-weight:700;font-family:inherit}
.fr-modal p{margin:6px 0 0;font-size:13.5px;color:#454C48}
.fr-mlist{margin:12px 0 0;padding:0;list-style:none;max-height:180px;overflow:auto;border:1px solid #EEF0ED;border-radius:10px}
.fr-mlist li{padding:9px 12px;font-size:13px;border-top:1px solid #EEF0ED}.fr-mlist li:first-child{border-top:0}
.fr-mact{display:flex;flex-direction:column-reverse;gap:8px;margin-top:18px}
@media (min-width:720px){.fr-mact{flex-direction:row;justify-content:flex-end}.fr-mact .fr-pri,.fr-mact .fr-sec{width:auto;height:42px;font-size:13.5px}}

/* finalizada */
.fz{align-items:center;justify-content:center;overflow-y:auto}
.fz-in{width:100%;max-width:400px;padding:32px 20px;display:flex;flex-direction:column;align-items:stretch;text-align:center}
.fz-ic{align-self:center;width:56px;height:56px;border-radius:50%;background:#0F6E56;color:#fff;display:grid;place-items:center}.fz-ic svg{width:28px;height:28px}
.fz h1{margin:16px 0 0;font:700 22px/1.25 "Playfair Display",Georgia,serif}
.fz-in > p{margin:6px 0 0;font-size:13.5px;color:#454C48}
.fz-doc{display:flex;align-items:center;gap:12px;margin:20px 0 14px;padding:12px 14px;border:1px solid #E1E4E0;border-radius:12px;background:#fff;text-align:left}
.fz-doc-ic{width:38px;height:38px;flex:0 0 auto;border-radius:10px;background:#EEF5F1;color:#0F6E56;display:grid;place-items:center}.fz-doc-ic svg{width:20px;height:20px}
.fz-doc-txt b{display:block;font-size:13.5px}.fz-doc-txt small{font-size:12px;color:#737A76}
.fz-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.fz-row .fr-sec{height:46px;font-size:13.5px;padding:0 10px}
.fz-link{margin-top:14px;height:40px;border:0;background:none;color:#0F6E56;font-weight:700;font-size:13.5px;font-family:inherit;cursor:pointer}
`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  window.FR = { review, topicPlan, preview, confirm, finalized, answer, plural, I, esc };
})();
