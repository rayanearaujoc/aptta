/* =========================================================
   Aptta — relatório do cliente (checklist e visita técnica)
   Um só desenho para a prévia, o relatório final e o histórico.
   Escrito para o dono do estabelecimento: o que fazer, como, quem e até quando.
   ========================================================= */
(function(){
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const abs = u => { try{ return new URL(u, location.href).href; }catch(e){ return u; } };
  const IC = {
    C:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    NC:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    NA:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
  };
  const ANS = { C:'Conforme', NC:'Não conforme', NA:'Não se aplica' };

  /* ---------- estilo do relatório (tudo dentro de .rpt para não colidir com o app) ---------- */
  const CSS = `
.rpt{--ink:#1B1F1C;--ink2:#454C48;--mute:#737A76;--rule:#DADDD9;--soft:#F4F5F3;--green:#0F6E56;--red:#B3352F;--tint:#D3EBE0;
  color:var(--ink);font:13.5px/1.55 "Plus Jakarta Sans",system-ui,sans-serif;background:#fff;text-align:left}
.rpt *{box-sizing:border-box;min-width:0}
.rpt h1,.rpt h2,.rpt h3{font-family:"Playfair Display",Georgia,serif;font-weight:700;margin:0;color:var(--ink);letter-spacing:0;text-wrap:balance}
.rpt p{margin:0}
.rpt .r-doc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;padding-bottom:16px;border-bottom:2px solid var(--green)}
.rpt .r-brand .r-logo{display:block;height:72px;width:auto;margin:0 0 8px}
.rpt .r-brand small{font-size:11.5px;color:var(--mute)}
.rpt .r-doc-kind{text-align:right;font-size:11.5px;color:var(--mute)}.rpt .r-doc-kind strong{display:block;color:var(--ink);font-size:12.5px}
.rpt .r-title{margin:26px 0 2px;font-size:30px;line-height:1.1}
.rpt .r-sub{color:var(--ink2);margin:0 0 20px}
.rpt .r-meta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}
.rpt .r-meta div{padding:10px 12px 10px 0}.rpt .r-meta dt{font-size:11px;color:var(--mute)}.rpt .r-meta dd{margin:2px 0 0;font-weight:600;font-size:12.5px}
.rpt .r-part{margin-top:36px}
.rpt .r-part > h2{font-size:21px;line-height:1.2;padding-bottom:8px;border-bottom:1px solid var(--tint);margin-bottom:6px}
.rpt .r-intro{color:var(--ink2);margin:6px 0 16px;font-size:13px}
.rpt .r-kpis{display:grid;grid-template-columns:1.2fr repeat(3,minmax(0,1fr));border:1px solid var(--rule);border-radius:8px;overflow:hidden;margin-top:14px}
.rpt .r-kpis div{padding:14px 16px;border-left:1px solid var(--rule)}.rpt .r-kpis div:first-child{border-left:0;background:var(--soft)}
.rpt .r-kpis b{display:block;font-size:26px;line-height:1.1;font-weight:700;letter-spacing:-.02em}.rpt .r-kpis div:first-child b{font-size:34px}
.rpt .r-kpis span{font-size:11.5px;color:var(--mute)}
.rpt .r-dist{display:flex;height:12px;border-radius:3px;overflow:hidden;margin:18px 0 8px}.rpt .r-dist i{display:block;height:100%}
.rpt .r-legend{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:12px;color:var(--ink2)}
.rpt .r-legend span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.rpt .r-legend i{width:10px;height:10px;border-radius:2px}
.rpt .r-rows{margin-top:16px}
.rpt .r-row{display:grid;grid-template-columns:170px minmax(0,1fr) 64px;align-items:center;gap:14px;padding:7px 0;border-bottom:1px solid var(--soft);break-inside:avoid}
.rpt .r-row .r-track{height:8px;background:var(--soft);border-radius:2px;overflow:hidden}.rpt .r-row .r-track i{display:block;height:100%;background:#3E5A52}
.rpt .r-row b{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.rpt .r-row small{font-weight:500;color:var(--mute)}
.rpt .r-grp-t{margin-top:26px}
.rpt .r-grp-t > h3{font-size:18px;padding-bottom:8px;border-bottom:1px solid var(--tint);break-after:avoid}
.rpt .r-point{padding:16px 0;border-bottom:1px solid var(--rule);break-inside:avoid}
.rpt .r-point.lead{break-before:avoid}
.rpt .r-point.first{border-bottom:0;padding-bottom:4px}
.rpt .r-src{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin:0 0 6px}
.rpt .r-src p{font-size:12px;line-height:1.45;color:var(--ink2)}
.rpt .r-src .r-nc{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;font-size:11.5px;font-weight:600;color:var(--red);white-space:nowrap}
.rpt .r-src .r-nc svg{width:13px;height:13px}
.rpt .r-act{margin:12px 0 0;display:grid;gap:10px}
.rpt .r-act dt{font-size:13px;font-weight:700;color:var(--ink)}
.rpt .r-act dd{margin:2px 0 0;font-size:13.5px;line-height:1.5;color:var(--ink)}
.rpt .r-act-row{display:grid;grid-template-columns:repeat(3,max-content);gap:10px 48px}
.rpt .r-block{margin-top:30px}
.rpt .r-part > h2{break-after:avoid}
.rpt .r-point.r-first{break-before:avoid}
.rpt .r-block-head{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:10px;border-bottom:1px solid var(--tint);break-after:avoid}
.rpt .r-block-head h3{font-size:19px;line-height:1.25}
.rpt .r-kicker{display:block;font-size:11.5px;font-weight:600;color:var(--mute);margin-bottom:2px}
.rpt .r-grade-big{font-size:14px;color:var(--mute);white-space:nowrap;flex:0 0 auto}
.rpt .r-grade-big b{font-size:30px;line-height:1;color:var(--ink);font-weight:700;margin-right:1px}
.rpt .r-lbl{display:block;font-size:13px;font-weight:700;color:var(--ink);margin:16px 0 2px}
.rpt .r-seen{margin:0;padding:0;list-style:none}
.rpt .r-seen li{padding:10px 0;border-bottom:1px solid var(--soft);break-inside:avoid}
.rpt .r-seen li:last-child{border-bottom:0}
.rpt .r-seen li:first-child{padding-top:0}
.rpt .r-seen .r-lbl{margin-top:16px;margin-bottom:4px}
.rpt .r-seen p{font-size:14px}
.rpt .r-seen .r-time{font-size:11px;color:var(--mute);margin-top:2px}
.rpt .r-photos{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
.rpt figure{margin:0;break-inside:avoid}
.rpt figure .r-ph{aspect-ratio:4/3;border-radius:6px;overflow:hidden;background:#e7e9e6}
.rpt figure img{width:100%;height:100%;object-fit:cover;display:block}
.rpt .r-full{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
.rpt .r-full th{text-align:left;font-weight:500;font-size:11.5px;color:var(--mute);padding:6px 10px 6px 0;border-bottom:1px solid var(--tint);background:none;text-transform:none;letter-spacing:0}
.rpt .r-full td{padding:9px 10px 9px 0;border-bottom:1px solid var(--rule);vertical-align:top}
.rpt .r-full tr{break-inside:avoid}
.rpt .r-full td.a{width:150px;white-space:nowrap}
.rpt .r-full td.n{width:38px;color:var(--mute);font-variant-numeric:tabular-nums}
.rpt .r-full .r-grp td{padding-top:18px;border-bottom:1px solid var(--tint);font:700 15px "Playfair Display",Georgia,serif}
.rpt .r-ans{display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:12.5px;white-space:nowrap}
.rpt .r-ans svg{width:16px;height:16px;flex:0 0 auto}
.rpt .r-ans.c{color:var(--green)}.rpt .r-ans.nc{color:var(--red)}.rpt .r-ans.na{color:var(--mute);font-weight:500}
.rpt .r-considera{white-space:pre-line;font-size:14px;margin:12px 0 0}
.rpt .r-signs{display:grid;grid-template-columns:1fr 1fr;gap:56px 48px;margin-top:56px}
.rpt .r-signs div{border-top:1px solid var(--ink2);padding-top:8px;font-size:12px}.rpt .r-signs b{display:block;font-size:13px}
.rpt .r-keep{break-inside:avoid}
.rpt .r-doc-foot{display:flex;justify-content:space-between;gap:16px;margin-top:44px;padding-top:12px;border-top:1px solid var(--rule);font-size:11px;color:var(--mute)}
@media (max-width:640px){
  .rpt .r-doc-head{flex-direction:column;gap:8px}.rpt .r-doc-kind{text-align:left}
  .rpt .r-brand .r-logo{height:60px}
  .rpt .r-title{font-size:24px}.rpt .r-meta{grid-template-columns:1fr 1fr}
  .rpt .r-kpis{grid-template-columns:1fr 1fr}.rpt .r-kpis div:nth-child(3){border-left:0}.rpt .r-kpis div:nth-child(n+3){border-top:1px solid var(--rule)}
  .rpt .r-row{grid-template-columns:110px minmax(0,1fr) 54px;gap:10px}
  .rpt .r-photos{grid-template-columns:1fr}
  .rpt .r-act-row{grid-template-columns:1fr}
  .rpt .r-src{flex-direction:column;gap:4px}
  .rpt .r-full thead{display:none}.rpt .r-full tr:not(.r-grp){display:grid;grid-template-columns:30px minmax(0,1fr)}.rpt .r-full tr:not(.r-grp) td.a{grid-column:2;padding-top:0;width:auto}
  .rpt .r-signs{grid-template-columns:1fr;gap:40px}
}`;

  /* página impressa: A4, rodapé com cliente, data e número da página */
  const printCss = footLeft => `
@page{size:A4;margin:16mm 14mm 18mm;
  @bottom-right{content:"Página " counter(page) " de " counter(pages);font:9pt "Plus Jakarta Sans",sans-serif;color:#737A76}
  @bottom-left{content:"${String(footLeft).replace(/"/g, '')}";font:9pt "Plus Jakarta Sans",sans-serif;color:#737A76}}
@media print{
  body{background:#fff !important;font-size:10.5pt}
  .no-print,.rpt .r-doc-foot{display:none !important}
  .sheet{box-shadow:none !important;max-width:none !important;padding:0 !important;margin:0 !important}
  .rpt .r-pb{break-before:page}
}`;

  /* ---------- peças ---------- */
  const ans = a => `<span class="r-ans r-${a.toLowerCase()}">${IC[a]}${ANS[a]}</span>`;
  const photos = list => list && list.length ? `<div class="r-photos">${list.map(u => `<figure><div class="r-ph"><img src="${esc(abs(u))}" alt="" loading="lazy"></div></figure>`).join('')}</div>` : '';
  const plan = f => `<dl class="r-act">
    <div><dt>O que fazer</dt><dd>${esc(f.what)}</dd></div>
    <div><dt>Como fazer</dt><dd>${esc(f.how)}</dd></div>
    <div class="r-act-row"><div><dt>Início</dt><dd>${esc(f.from)}</dd></div><div><dt>Responsável</dt><dd>${esc(f.who)}</dd></div><div><dt>Deve ser feito até</dt><dd>${esc(f.until)}</dd></div></div>
  </dl>`;

  function head(d, tipo, extra){
    const c = d.consultora || {};
    return `<div class="r-doc-head"><div class="r-brand"><img class="r-logo" src="${esc(abs(d.logo || 'images/logo-nutri.png'))}" alt="${esc(c.empresa || 'Logo da consultora')}"><small>${esc(c.nome)}${c.registro ? ' – ' + esc(c.registro) : ''}</small></div>
      <div class="r-doc-kind"><strong>${tipo}</strong>Gerado em ${esc(d.gerado)}</div></div>
    <h1 class="r-title">${esc(d.cliente)}</h1><p class="r-sub">${tipo}${extra ? ' – ' + esc(extra) : ''}</p>
    <dl class="r-meta"><div><dt>Data da visita</dt><dd>${esc(d.data)}</dd></div><div><dt>Horário</dt><dd>${esc(d.hora || '–')}</dd></div>
      <div><dt>Consultora</dt><dd>${esc(c.nome)}</dd></div><div><dt>Responsável no local</dt><dd>${esc((d.signers && d.signers[0] && d.signers[0].nome) || '–')}</dd></div></dl>`;
  }
  function signs(d){
    if (d.pages && d.pages.assinaturas === false) return '';
    const c = d.consultora || {};
    const people = [{ nome:c.nome, cargo:'Consultora' + (c.registro ? ' – ' + c.registro : '') }]
      .concat((d.signers || []).map(s => ({ nome:s.nome, cargo:s.cargo + ' – ' + d.cliente })));
    return `<section class="r-part r-keep"><h2>Assinaturas</h2><div class="r-signs">${people.map(p => `<div><b>${esc(p.nome)}</b>${esc(p.cargo)}</div>`).join('')}</div></section>`;
  }
  const foot = d => `<div class="r-doc-foot"><span>${esc(d.cliente)} – ${esc(d.data)}</span><span>Gerado com Aptta</span></div>`;

  /* ---------- checklist ---------- */
  function checklist(d){
    const P = Object.assign({ resumo:true, atencao:true, completo:true }, d.pages);
    const T = d.topics.map((t, ti) => ({ ...t, items:t.items.map((it, ii) => ({ ...it, n:it.n || `${ti + 1}.${ii + 1}` })) }));
    const all = T.flatMap(t => t.items);
    const cnt = a => all.filter(i => i.a === a).length;
    const c = cnt('C'), nc = cnt('NC'), na = cnt('NA');
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    const tp = t => pct(t.items.filter(i => i.a === 'C').length, t.items.length - t.items.filter(i => i.a === 'NA').length);
    const fixes = all.filter(i => i.a === 'NC' && i.fix).length;
    let first = true; const brk = () => { const b = first ? '' : 'r-pb'; first = false; return b; };
    const resumo = !P.resumo ? '' : `<section class="r-part ${brk()}"><h2>Resumo</h2>
      <div class="r-kpis"><div><b>${pct(c, all.length - na)}%</b><span>de conformidade</span></div><div><b>${all.length}</b><span>itens avaliados</span></div>
        <div><b>${nc}</b><span>itens com problema</span></div><div><b>${fixes}</b><span>correções a fazer</span></div></div>
      <div class="r-dist" role="img" aria-label="${c} conformes, ${nc} não conformes, ${na} não se aplicam">
        <i style="width:${pct(c, all.length)}%;background:var(--green)"></i><i style="width:${pct(nc, all.length)}%;background:var(--red)"></i><i style="width:${pct(na, all.length)}%;background:#C9CDC9"></i></div>
      <div class="r-legend"><span><i style="background:var(--green)"></i>Conforme ${c}</span><span><i style="background:var(--red)"></i>Não conforme ${nc}</span><span><i style="background:#C9CDC9"></i>Não se aplica ${na}</span></div>
      <div class="r-rows">${T.map(t => `<div class="r-row"><span>${esc(t.name)}</span><span class="r-track"><i style="width:${tp(t)}%"></i></span><b>${tp(t)}%</b></div>`).join('')}</div>
    </section>`;
    const atencao = !P.atencao || !nc ? '' : `<section class="r-part ${brk()}"><h2>Pontos de atenção</h2><p class="r-intro">O que precisa ser corrigido em cada área, como fazer e até quando.</p>
      ${T.filter(t => t.items.some(i => i.a === 'NC')).map(t => `<div class="r-grp-t"><h3>${esc(t.name)}</h3>
        ${t.items.filter(i => i.a === 'NC').map((i, k) => `<div class="r-point${k === 0 ? ' r-lead' : ''}">
          <div class="r-src"><p>Item ${i.n} – ${esc(i.q)}</p><span class="r-nc">${IC.NC}Não conforme</span></div>
          ${i.fix ? plan(i.fix) : ''}
          ${i.cm ? `<dl class="r-act"><div><dt>Comentário da consultora</dt><dd><em>${esc(i.cm)}</em></dd></div></dl>` : ''}
          ${photos(i.photos)}</div>`).join('')}</div>`).join('')}
    </section>`;
    const completo = !P.completo ? '' : `<section class="r-part ${brk()}"><h2>Checklist completo</h2><p class="r-intro">Todos os itens avaliados e a resposta de cada um.</p>
      <table class="r-full"><thead><tr><th></th><th>Item</th><th>Resposta</th></tr></thead><tbody>
      ${T.map(t => `<tr class="r-grp"><td colspan="3">${esc(t.name)}</td></tr>` + t.items.map(i => `<tr><td class="r-n">${i.n}</td><td>${esc(i.q)}</td><td class="r-a">${ans(i.a || 'NA')}</td></tr>`).join('')).join('')}
      </tbody></table></section>`;
    const obs = d.obs && d.obs.trim() ? `<section class="r-part r-keep"><h2>Observação geral</h2><p class="r-considera">${esc(d.obs.trim())}</p></section>` : '';
    return head(d, 'Relatório de checklist', d.modelo) + resumo + atencao + completo + obs + signs(d) + foot(d);
  }

  /* ---------- visita técnica ---------- */
  function visita(d){
    const P = Object.assign({ resumo:true }, d.pages);
    const T = d.topics, graded = T.filter(t => t.grade !== null && t.grade !== undefined);
    const avg = graded.length ? graded.reduce((s, t) => s + t.grade, 0) / graded.length : null;
    const f1 = v => v.toLocaleString('pt-BR', { minimumFractionDigits:1, maximumFractionDigits:1 });
    const nObs = T.reduce((s, t) => s + t.obs.length, 0), fixes = T.filter(t => t.fix).length;
    const resumo = !P.resumo ? '' : `<section class="r-part"><h2>Resumo</h2>
      <div class="r-kpis">${avg !== null ? `<div><b>${f1(avg)}</b><span>nota média, de 0 a 10</span></div>` : `<div><b>${T.length}</b><span>áreas avaliadas</span></div>`}
        ${avg !== null ? `<div><b>${T.length}</b><span>áreas avaliadas</span></div>` : ''}<div><b>${nObs}</b><span>apontamentos</span></div><div><b>${fixes}</b><span>correções a fazer</span></div>${avg === null ? '<div></div>' : ''}</div>
      ${graded.length ? `<div class="r-rows">${graded.map(t => `<div class="r-row"><span>${esc(t.name)}</span><span class="r-track"><i style="width:${t.grade * 10}%"></i></span><b>${t.grade} <small>de 10</small></b></div>`).join('')}</div>` : ''}
    </section>`;
    return head(d, 'Relatório de visita técnica') + resumo + `
    <section class="r-part ${P.resumo ? 'r-pb' : ''}"><h2>Áreas avaliadas</h2>
      ${T.map((t, ti) => `<div class="r-block">
        <div class="r-block-head"><div><span class="r-kicker">Área ${ti + 1} de ${T.length}</span><h3>${esc(t.name)}</h3></div>
          ${t.grade !== null && t.grade !== undefined ? `<span class="r-grade-big" aria-label="Nota ${t.grade} de 10"><b>${t.grade}</b>/10</span>` : ''}</div>
        ${t.fix ? `<div class="r-point r-first">${plan(t.fix)}</div>` : ''}
        ${t.obs.length ? `<ul class="r-seen">${t.obs.map((o, k) => `<li>${k === 0 ? '<span class="r-lbl">O que foi observado</span>' : ''}<p>${esc(o.txt)}</p>${o.t ? `<p class="r-time">Registrado às ${esc(o.t)}</p>` : ''}${photos(o.photos)}</li>`).join('')}</ul>` : ''}</div>`).join('')}
    </section>
    ${d.obs && d.obs.trim() ? `<section class="r-part r-keep"><h2>Considerações gerais</h2><p class="r-considera">${esc(d.obs.trim())}</p></section>` : ''}` + signs(d) + foot(d);
  }

  const body = d => d.kind === 'visita' ? visita(d) : checklist(d);
  const titleOf = d => (d.kind === 'visita' ? 'Relatório de visita técnica' : 'Relatório de checklist') + ' – ' + d.cliente + ' – ' + d.data;

  /* documento completo, para abrir numa aba, imprimir ou salvar em PDF */
  function documentHtml(d, autoPrint){
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titleOf(d))}</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>body{margin:0;background:#E9ECE8;overflow-x:clip}
.tools{position:sticky;top:0;z-index:2;display:flex;justify-content:flex-end;gap:8px;padding:10px 16px;background:#fff;border-bottom:1px solid #DADDD9;font:600 13px "Plus Jakarta Sans",sans-serif}
.tools button{height:38px;padding:0 16px;border-radius:10px;border:1px solid #DADDD9;background:#fff;color:#1B1F1C;font:inherit;cursor:pointer}
.tools button.pri{background:#0F6E56;border-color:#0F6E56;color:#fff}
.wrap{padding:28px 16px 64px}.sheet{max-width:794px;margin:0 auto;padding:56px 60px 48px;box-shadow:0 1px 3px rgba(0,0,0,.08),0 12px 40px rgba(0,0,0,.06)}
@media (max-width:640px){.wrap{padding:12px 8px 40px}.sheet{padding:28px 18px}}
${CSS}${printCss(d.cliente + ' – ' + d.data)}</style></head><body>
<div class="tools no-print"><button class="pri" onclick="print()">Baixar PDF</button></div>
<main class="wrap"><article class="sheet rpt">${body(d)}</article></main>
${autoPrint ? '<script>window.addEventListener("load",()=>setTimeout(()=>print(),600))<\/script>' : ''}
</body></html>`;
  }
  function open(d, autoPrint){
    const url = URL.createObjectURL(new Blob([documentHtml(d, autoPrint)], { type:'text/html' }));
    window.open(url, '_blank');
    return url;
  }


  /* ---------- ver o relatório dentro do app (sem abrir outra aba) ---------- */
  const SV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const VI = {
    back: SV('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    down: SV('<path d="M12 4v11m0 0l4-4.4M12 15l-4-4.4"/><path d="M4 15.5c0 2.8 0 4.2.9 5.1.9.9 2.3.9 5.1.9h4c2.8 0 4.2 0 5.1-.9.9-.9.9-2.3.9-5.1"/>'),
    share: SV('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/>')
  };
  function view(d, toast){
    close();
    const el = document.createElement('div');
    el.id = 'rpt-view'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', titleOf(d));
    el.innerHTML = `<header class="rvw-top"><div class="rvw-in">
        <button class="rvw-back" data-x>${VI.back}Voltar</button>
        <div class="rvw-t"><b>${d.kind === 'visita' ? 'Relatório de visita técnica' : 'Relatório de checklist'}</b><small>${esc(d.cliente)} – ${esc(d.data)}</small></div>
        <div class="rvw-act"><button class="rvw-btn" data-p aria-label="Baixar PDF" title="Baixar PDF">${VI.down}<span>Baixar PDF</span></button><button class="rvw-btn" data-s aria-label="Compartilhar" title="Compartilhar">${VI.share}<span>Compartilhar</span></button></div>
      </div></header>
      <div class="rvw-body"><article class="rpt rvw-sheet">${body(d)}</article></div>`;
    document.body.appendChild(el);
    document.documentElement.style.overflow = 'hidden';
    el.querySelector('[data-x]').focus();
    el.onclick = e => {
      if (e.target.closest('[data-x]')) close();
      else if (e.target.closest('[data-p]')) print(d);
      else if (e.target.closest('[data-s]')) share(d, toast);
    };
    el.onkeydown = e => { if (e.key === 'Escape') close(); };
  }
  function close(){ const v = document.getElementById('rpt-view'); if (v){ v.remove(); document.documentElement.style.overflow = ''; } }

  /* ---------- baixar PDF: imprime só o relatório (o navegador oferece "Salvar como PDF") ---------- */
  function print(d){
    ['rpt-print', 'rpt-print-css'].forEach(id => { const o = document.getElementById(id); if (o) o.remove(); });
    const box = document.createElement('div'); box.id = 'rpt-print';
    box.innerHTML = `<article class="rpt">${body(d)}</article>`;
    const st = document.createElement('style'); st.id = 'rpt-print-css';
    st.textContent = `#rpt-print{display:none}
      @media print{ body > *{display:none !important} body > #rpt-print{display:block !important} html,body{overflow:visible !important;height:auto !important;background:#fff !important} }
      ${printCss(d.cliente + ' – ' + d.data)}`;
    document.head.appendChild(st); document.body.appendChild(box);
    const prevTitle = document.title; document.title = titleOf(d);
    const done = () => { document.title = prevTitle; box.remove(); st.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 50);
  }

  /* ---------- compartilhar: WhatsApp, e-mail ou link ---------- */
  function share(d, toast){
    const old = document.getElementById('rpt-share'); if (old) old.remove();
    const link = 'https://aptta.app/r/' + Math.random().toString(36).slice(2, 10);
    const msg = `Olá! Segue o ${titleOf(d).replace(' – ' + d.cliente, '').toLowerCase()} da ${d.cliente}: ${link}`;
    const el = document.createElement('div');
    el.id = 'rpt-share'; el.className = 'rp-sheet-ov';
    el.innerHTML = `<div class="rp-sheet" role="dialog" aria-modal="true" aria-labelledby="rpt-share-t">
      <div class="rp-sheet-head"><h3 id="rpt-share-t">Compartilhar relatório</h3><button class="rp-x" data-x aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>
      <p class="rp-sheet-sub">${esc(titleOf(d))}</p>
      <a class="rp-opt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}"><span class="rp-opt-ic">${ICONS.whats}</span><span>WhatsApp</span>${ICONS.chev}</a>
      <a class="rp-opt" href="mailto:?subject=${encodeURIComponent(titleOf(d))}&body=${encodeURIComponent(msg)}"><span class="rp-opt-ic">${ICONS.mail}</span><span>E-mail</span>${ICONS.chev}</a>
      <button class="rp-opt" data-copy><span class="rp-opt-ic">${ICONS.link}</span><span>Copiar link</span>${ICONS.chev}</button>
    </div>`;
    document.body.appendChild(el);
    el.onclick = e => {
      if (e.target === el || e.target.closest('[data-x]')) return el.remove();
      if (e.target.closest('[data-copy]')){ try{ navigator.clipboard.writeText(link); }catch(_){} el.remove(); (toast || alert)('Link do relatório copiado'); }
      if (e.target.closest('a.rp-opt')) setTimeout(() => el.remove(), 50);
    };
  }

  const ICONS = {
    whats:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5l1.3-4.1A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 8.5c0 3.5 2.6 6.5 6.5 6.5l1-1.6-2-1-1 .9c-1-.4-2.4-1.8-2.8-2.8l.9-1-1-2z"/></svg>',
    mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6 8.5-6"/></svg>',
    link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    chev:'<svg class="rp-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>'
  };

  /* ---------- estilo das telas de revisão, prévia e finalização (fluxos) ---------- */
  const UI_CSS = `
.rp-sheet-ov{position:fixed;inset:0;z-index:400;background:rgba(17,24,20,.36);display:flex;align-items:flex-end;justify-content:center}
.rp-sheet{width:100%;max-width:440px;background:#fff;border-radius:18px 18px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font-family:"Plus Jakarta Sans",sans-serif;color:#1B1F1C}
@media (min-width:720px){.rp-sheet-ov{align-items:center}.rp-sheet{border-radius:16px}}
.rp-sheet-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
.rp-sheet-head h3{margin:0;font-size:16px;font-weight:700;font-family:inherit}
.rp-sheet-sub{margin:2px 0 12px;font-size:12.5px;color:#737A76}
.rp-x{width:34px;height:34px;border-radius:10px;border:1px solid #E1E4E0;background:#fff;color:#454C48;display:grid;place-items:center;cursor:pointer}
.rp-x svg{width:16px;height:16px}
.rp-opt{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:0 4px;border:0;border-top:1px solid #EEF0ED;background:none;color:inherit;font-weight:600;font-size:14px;font-family:inherit;text-decoration:none;cursor:pointer;text-align:left}
.rp-opt > span:nth-child(2){flex:1}
.rp-opt-ic{width:34px;height:34px;border-radius:10px;background:#EEF5F1;color:#0F6E56;display:grid;place-items:center}
.rp-opt-ic svg{width:18px;height:18px}.rp-chev{width:16px;height:16px;color:#9AA19D}
`;
  const VIEW_CSS = `
#rpt-view{position:fixed;inset:0;z-index:500;display:flex;flex-direction:column;background:#EEF0ED;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#1B1F1C}
.rvw-top{flex:0 0 auto;background:#fff;border-bottom:1px solid #E1E4E0}
.rvw-in{max-width:1000px;margin:0 auto;padding:12px 16px;display:flex;align-items:center;gap:16px}
.rvw-back{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 16px 0 12px;border:1px solid #D6DAD5;border-radius:999px;background:#fff;color:#1B1F1C;font-weight:600;font-size:13px;font-family:inherit;cursor:pointer}
.rvw-back svg{width:16px;height:16px}
.rvw-t{flex:1 1 auto;min-width:0}.rvw-t b{display:block;font-size:14px;font-weight:700}.rvw-t small{display:block;font-size:12px;color:#737A76}
.rvw-act{display:flex;gap:8px;flex:0 0 auto}
.rvw-btn{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 14px;border:1px solid #D6DAD5;border-radius:999px;background:#fff;color:#1B1F1C;font-weight:600;font-size:12.5px;font-family:inherit;cursor:pointer}
.rvw-btn:hover,.rvw-back:hover{background:#F6F7F5}
.rvw-btn svg{width:16px;height:16px;color:#454C48}
#rpt-view button:focus-visible{outline:2px solid #0F6E56;outline-offset:2px}
.rvw-body{flex:1 1 auto;overflow-y:auto;padding:24px 16px 48px}
.rvw-sheet{max-width:794px;margin:0 auto;padding:52px 56px;border-radius:4px;box-shadow:0 1px 3px rgba(0,0,0,.08),0 12px 40px rgba(0,0,0,.06)}
.rvw-sheet .r-doc-foot{display:none}
@media (max-width:640px){
  .rvw-in{gap:10px;padding:10px 12px}
  .rvw-back{width:40px;height:40px;padding:0;justify-content:center;font-size:0}
  .rvw-btn{width:40px;height:40px;padding:0;justify-content:center}.rvw-btn span{display:none}
  .rvw-body{padding:12px 8px 32px}.rvw-sheet{padding:24px 16px}
}`;
  function injectCss(){
    if (document.getElementById('rpt-css')) return;
    const st = document.createElement('style'); st.id = 'rpt-css'; st.textContent = CSS + UI_CSS + VIEW_CSS; document.head.appendChild(st);
  }
  if (document.head) injectCss(); else document.addEventListener('DOMContentLoaded', injectCss);

  /* ---------- dados de exemplo (histórico do protótipo) ---------- */
  const CONSULTORA = { nome:'Ana Paula Ribeiro', registro:'CRN-1 12345', empresa:'Nutri Segura Consultoria' };
  const F = n => 'images/relatorio/' + n + '.jpg';
  /* modelo padrão de limpeza (27 itens), respostas por número do item */
  const CK_ITEMS = [["Higiene e Segurança", "As instalações, os equipamentos, os móveis e os utensílios são mantidos em condições higiênico-sanitárias apropriadas?"], ["Higiene e Segurança", "As operações de higienização são realizadas por funcionários comprovadamente capacitados e com freqüência que garanta a manutenção dessas condições e minimize o risco de contaminação do alimento?"], ["Higiene e Segurança", "O descarte dos resíduos atende ao disposto em legislação específica?"], ["Higiene e Segurança", "Os funcionários utilizam uniformes adequados, limpos e em bom estado de conservação?"], ["Higiene e Segurança", "Existe controle de pragas e vetores atualizado e em conformidade com a legislação vigente?"], ["Armazenamento e Controle", "Os produtos são armazenados obedecendo ao distanciamento mínimo necessário para garantir adequada ventilação, limpeza e circulação?"], ["Armazenamento e Controle", "Os equipamentos e utensílios utilizados para pesagem, medição e controle de temperatura são calibrados periodicamente?"], ["Armazenamento e Controle", "As matérias-primas e ingredientes são armazenados seguindo o critério de validade (FIFO/FEFO)?"], ["Manipulação de Alimentos", "Os alimentos prontos para consumo são mantidos separados dos alimentos crus durante todo o preparo?"], ["Manipulação de Alimentos", "As técnicas de manipulação evitam o contato direto das mãos com alimentos prontos para consumo?"], ["Manipulação de Alimentos", "Os alimentos perecíveis são mantidos sob controle de temperatura adequado durante todo o processo de preparo?"], ["Manipulação de Alimentos", "O descongelamento dos alimentos é realizado sob refrigeração ou em processo de cocção contínuo, sem interrupção?"], ["Controle de Pragas", "Existe programa de controle integrado de pragas implementado e devidamente documentado?"], ["Controle de Pragas", "As aberturas para o ambiente externo (portas, janelas, ralos) possuem proteção adequada contra a entrada de pragas e vetores?"], ["Controle de Pragas", "Não foram constatados sinais de presença de pragas (fezes, roeduras, insetos) nas áreas de manipulação e armazenamento?"], ["Documentação e Registros", "Os registros de controle de temperatura dos equipamentos são preenchidos regularmente e mantidos disponíveis para consulta?"], ["Documentação e Registros", "Existe documentação comprobatória da capacitação dos manipuladores em boas práticas de fabricação?"], ["Documentação e Registros", "Os registros de higienização de instalações e equipamentos estão atualizados e acessíveis?"], ["Água e Efluentes", "A água utilizada no estabelecimento é proveniente de fonte potável, com potabilidade comprovada?"], ["Água e Efluentes", "O sistema de esgotamento sanitário está em condições adequadas de funcionamento, sem refluxo ou vazamentos aparentes?"], ["Saúde dos Manipuladores", "Os manipuladores de alimentos passam por exames médicos periódicos, conforme legislação vigente?"], ["Saúde dos Manipuladores", "Manipuladores com lesões, feridas ou sintomas de doenças infectocontagiosas são afastados das atividades de manipulação?"], ["Saúde dos Manipuladores", "Os manipuladores praticam a correta higienização das mãos antes de iniciar as atividades e após o uso de instalações sanitárias?"], ["Estrutura e Edificação", "As instalações físicas (piso, parede, teto) estão em bom estado de conservação, livres de rachaduras, infiltrações ou umidade?"], ["Estrutura e Edificação", "A iluminação e a ventilação das áreas de manipulação e armazenamento são adequadas às atividades realizadas?"], ["Estrutura e Edificação", "Existe separação física ou funcional entre as áreas de preparo, armazenamento e áreas de risco de contaminação cruzada?"], ["Estrutura e Edificação", "Os equipamentos e utensílios utilizados são de material apropriado, de fácil higienização e em bom estado de conservação?"]];
  const CK_EXTRA = {
    8:{ photos:[F('farinha')], fix:{ what:'Jogar fora a farinha estragada e organizar o estoque pela validade.', how:'Descartar o recipiente com mofo, limpar a prateleira e guardar em potes com tampa, com etiqueta da data de abertura e da validade. O que vence primeiro fica na frente.', who:'Responsável pelo estabelecimento', from:'15/08/2026', until:'16/08/2026' } },
    15:{ cm:'Barata encontrada junto ao rodapé da cozinha.', photos:[F('pragas')], fix:{ what:'Fazer o controle de pragas e fechar as frestas do rodapé.', how:'Contratar uma empresa especializada, guardar o comprovante do serviço e fechar as frestas com massa própria para área úmida.', who:'Profissional/empresa externa', from:'15/08/2026', until:'19/08/2026' } },
    1:{ photos:[F('bancada-suja')] }
  };
  function CK_TOPICS(ans){
    const out = [];
    CK_ITEMS.forEach(([cat, q], i) => {
      const n = i + 1, a = ans[n] || 'C', ex = a === 'NC' ? (CK_EXTRA[n] || {}) : {};
      let t = out.find(x => x.name === cat); if (!t){ t = { name:cat, items:[] }; out.push(t); }
      t.items.push({ n:String(n), q, a, cm:ex.cm || '', photos:ex.photos || [], fix:ex.fix || null });
    });
    return out;
  }
  const SAMPLE = {
    checklist: { kind:'checklist', cliente:'Padaria Central', modelo:'Checklist padrão de limpeza', data:'15/08/2026', hora:'09h10 às 10h25', gerado:'15/08/2026 às 10h40',
      consultora:CONSULTORA, signers:[{ nome:'Carlos Mendes', cargo:'Gerente' }], topics:CK_TOPICS({ 8:'NC', 15:'NC', 12:'NA' }) },
    visita: { kind:'visita', cliente:'Padaria Central', data:'30/09/2026', hora:'14h05 às 15h40', gerado:'30/09/2026 às 15h52',
      consultora:CONSULTORA, signers:[{ nome:'Carlos Mendes', cargo:'Gerente' }],
      topics:[
        { name:'Cozinha', grade:8, obs:[
          { t:'14h12', txt:'A estrutura da bancada está com sujeira e gordura acumuladas, e há restos de comida no piso embaixo dela.', photos:[F('bancada-suja')] },
          { t:'14h18', txt:'Bancada de preparo organizada, com tábuas separadas por cor e facas no suporte.', photos:[F('conforme')] },
          { t:'14h26', txt:'Os filtros da coifa estão com gordura acumulada.' } ],
          fix:{ what:'Limpar a estrutura da bancada, o piso embaixo dos equipamentos e os filtros da coifa.', how:'No fim de cada turno, limpar estruturas e piso com desengordurante e sanitizante clorado. Lavar os filtros da coifa a cada 15 dias.', who:'Responsável pelo estabelecimento', from:'30/09/2026', until:'07/10/2026' } },
        { name:'Área de produção', grade:8, obs:[
          { t:'14h41', txt:'Foi encontrada uma barata junto ao rodapé. O acabamento da parede tem frestas por onde elas entram.', photos:[F('pragas')] } ],
          fix:{ what:'Fazer o controle de pragas e fechar as frestas do rodapé.', how:'Contratar uma empresa especializada, guardar o comprovante do serviço e fechar as frestas com massa própria para área úmida.', who:'Profissional/empresa externa', from:'30/09/2026', until:'04/10/2026' } },
        { name:'Estoque seco', grade:8, obs:[
          { t:'15h02', txt:'A farinha de trigo está com mofo e insetos, num recipiente mal fechado, e a prateleira tem restos de farinha e grãos.', photos:[F('farinha')] } ],
          fix:{ what:'Jogar fora a farinha estragada e guardar a farinha em recipiente com tampa.', how:'Descartar todo o recipiente, limpar a prateleira e usar potes com tampa, com etiqueta da data de abertura e da validade.', who:'Responsável pelo estabelecimento', from:'30/09/2026', until:'01/10/2026' } },
        { name:'Área de atendimento', grade:10, obs:[ { t:'15h20', txt:'Vitrine refrigerada limpa e na temperatura certa (4 °C).' } ] },
        { name:'Banheiro dos funcionários', grade:9, obs:[ { t:'15h31', txt:'Banheiro limpo, com sabonete líquido e papel toalha. Falta a lixeira com tampa e pedal.' } ] } ],
      obs:'A área de atendimento está em boas condições. O mais urgente é jogar fora a farinha estragada do estoque e fazer o controle de pragas na área de produção.\nTambém é importante combinar com a equipe a limpeza das bancadas e do piso no fim de cada turno.' }
  };

  /* membros da equipe do cliente (HU_F2.8): só quem assina relatórios aparece na prévia */
  const TEAM = [
    { nome:'Carlos Mendes', cargo:'Gerente', assina:true },
    { nome:'Ana Souza', cargo:'Nutricionista responsável', assina:true },
    { nome:'Pedro Lima', cargo:'Cozinheiro-chefe', assina:false }
  ];

  /* relatórios emitidos ficam guardados (protótipo: no navegador) */
  const STORE = 'apttaRelatoriosEmitidos';
  const saved = () => { try{ return JSON.parse(localStorage.getItem(STORE) || '[]'); }catch(e){ return []; } };
  function save(d, meta){
    const list = saved();
    list.unshift(Object.assign({ id:Date.now(), emitido:d.gerado, data:d }, meta));
    try{ localStorage.setItem(STORE, JSON.stringify(list)); }
    catch(e){ // fotos tiradas na hora podem não caber: guarda sem as fotos novas
      try{ const lite = JSON.parse(JSON.stringify(list[0])); (lite.data.topics || []).forEach(t => { (t.items || []).forEach(i => i.photos = (i.photos || []).filter(p => !String(p).startsWith('data:'))); (t.obs || []).forEach(o => o.photos = (o.photos || []).filter(p => !String(p).startsWith('data:'))); });
        list[0] = lite; localStorage.setItem(STORE, JSON.stringify(list)); }catch(_){} }
  }

  const pad = n => String(n).padStart(2, '0');
  const now = () => { const d = new Date(); return { data:`${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`, hora:`${pad(d.getHours())}h${pad(d.getMinutes())}` }; };

  window.AptReport = { view, print, close, CK_TOPICS, body, documentHtml, open, share, injectCss, titleOf, SAMPLE, TEAM, CONSULTORA, saved, save, now, esc, IC };
})();
