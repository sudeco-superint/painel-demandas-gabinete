/* =====================================================================
   Visões do painel administrativo
   ===================================================================== */
const UI={view:'dashboard',f:{q:'',setor:'',resp:'',status:'',prio:'',cls:'',div:'',dia:'',rep:'',alerta:'',dtCampo:'prazo',dtModo:'dia',dtA:'',dtB:''},sort:{k:'prazo',dir:1},page:1,alertTab:'abertas',alertF:{type:'',setor:''},
  rep:{from:'',to:'',setor:'',resp:'',prio:'',status:'',cls:''},cfgTab:'prazos',tvPrev:0,chartTable:{},integ:{running:false,log:[],scenario:'normal'},auditF:''};
const NAV=[['dashboard','Painel','home'],['demandas','Demandas','list'],['alertas','Alertas','bell'],['relatorios','Relatórios','chart'],['telao','Telão','tv'],['integracao','Integração','plug'],['config','Configurações','sliders'],['acesso','Acesso e auditoria','shield']];
const brandmark=()=>`<span class="brandmark" aria-hidden="true"><i style="height:12px;background:#E5604F"></i><i style="height:19px;background:#F2B13C"></i><i style="height:26px;background:#4FB8C9"></i></span>`;

function render(){hideTip();
  const root=$('#app');
  if(!S.session){root.innerHTML=vLogin();return}
  if(!me().views.includes(UI.view))UI.view='dashboard';
  syncAlertState(false);
  const V={dashboard:vDashboard,demandas:vDemandas,alertas:vAlertas,relatorios:vRelatorios,telao:vTelaoAdmin,integracao:vIntegracao,config:vConfig,acesso:vAcesso}[UI.view];
  const open=alarmOpen().length;
  const last=S.runs[0];const st=MS.on?msChip():!last?['warn','Sem sincronização']:last.status==='ok'?['ok','Sincronizado '+ago(last.at)]:last.status==='warn'?['warn','Sincronizado com ressalvas · '+ago(last.at)]:['err','Falha na sincronização · '+ago(last.at)];
  root.innerHTML=`<a class="skip" href="#main">Ir para o conteúdo</a>
  <div class="app"><aside class="side"><div class="brand">${brandmark()}<div><b>PIGD</b><small>Painel Inteligente de Gestão de Demandas</small></div></div>
  <nav class="nav" aria-label="Principal">${NAV.filter(n=>me().views.includes(n[0])).map(n=>`${n[0]==='integracao'?'<div class="nav-sep">Administração</div>':''}<button class="nav-i" data-act="go" data-v="${n[0]}" ${UI.view===n[0]?'aria-current="page"':''}>${ic(n[2])}<span class="lbl">${n[1]}</span>${n[0]==='alertas'&&open?`<span class="cnt" aria-label="${open} alertas abertos">${open}</span>`:''}</button>`).join('')}</nav>
  <div class="side-foot">Protótipo v1.0 · PRD de 22/11/2026<br>Fuso America/Sao_Paulo</div></aside>
  <div><header class="top">${MS.on?`<span class="proto-tag" style="background:#E6F6EE;color:#0B6B3A;border-color:#BFE6D1">Conectado ao SharePoint</span>`:`<span class="proto-tag">Protótipo · dados fictícios</span>`}
  <span class="sync-chip" title="Última execução da integração SharePoint/Excel"><span class="dot ${st[0]==='ok'?'':st[0]}"></span>${st[1]}</span><span class="sp"></span>
  ${MS.on?`<span class="who small muted">${esc(me().label)}</span>`:`<label class="who"><span class="small muted">Ver como</span><select data-act="switch-role" aria-label="Alternar perfil de acesso">${Object.entries(ROLES).map(([k,r])=>`<option value="${k}" ${S.session.role===k?'selected':''}>${r.label}</option>`).join('')}</select></label>`}
  <span class="who small"><b>${esc(me().user)}</b></span>
  <button class="btn btn-sm" data-act="about">${ic('info')}Sobre o protótipo</button>
  <button class="btn btn-sm" data-act="logout">${ic('logout')}Sair</button></header>
  <main class="main" id="main" tabindex="-1">${V()}</main></div></div>`;
  afterRender()}
function go(v,patch){UI.view=v;if(patch)Object.assign(UI.f,patch);UI.page=1;render();window.scrollTo(0,0)}
function afterRender(){bindCharts();if(UI.view==='telao')mountPreview();if(UI.view==='config'&&UI.cfgTab==='prazos')simShow(3)}

/* ---------- login ---------- */
function vLogin(){return`<div class="login"><section class="login-art"><div><img class="login-logo" src="${LOGO}" alt="SUDECO — Superintendência do Desenvolvimento do Centro-Oeste"><h1>Todas as demandas, um só painel.</h1><p>Registre, acompanhe e comunique prazos, prioridades e alertas. A planilha do SharePoint continua sendo a fonte; o PIGD cuida de classificar, avisar e mostrar no telão só o que pode ser divulgado.</p></div>
  <div><div class="ruler-deco" aria-hidden="true">${[['#00A85A',70],['#FFF112',96],['#3E4095',122],['#EC3237',148]].map(b=>`<i style="height:${b[1]}px;background:${b[0]}"></i>`).join('')}</div><p class="login-note">Protótipo navegável com dados fictícios. Nada sai do seu navegador.</p></div></section>
  ${MS.on?vLoginMS():`<section class="login-form"><h2>Entrar no PIGD</h2><p class="lf-sub">Acesso institucional pelo Microsoft Entra ID (simulado). Escolha um perfil para ver o que cada pessoa enxerga.</p>
  <div class="role-pick">${Object.entries(ROLES).map(([k,r])=>`<button class="role-card" data-act="login" data-role="${k}"><span class="role-ic">${ic(k==='admin'?'shield':k==='gestor'?'chart':k==='colab'?'edit':'eye')}</span><span><b>${r.label}</b><small>${r.desc}</small></span></button>`).join('')}</div>
  <p class="lf-sub small">O telão não exige login: ele só mostra conteúdo liberado para divulgação institucional.</p>
  <button class="btn" data-act="open-tv" style="align-self:flex-start">${ic('tv')}Abrir telão institucional</button></section>`}</div>`}
function vLoginMS(){const st=MS.state;
  const msg=st==='init'||st==='loading'?`<p class="lf-sub" role="status">${st==='init'?'Verificando o seu acesso…':'Carregando as demandas do SharePoint…'}</p>`
   :st==='denied'?`<div class="login-err" role="alert"><b>Seu usuário não está liberado no PIGD.</b><br>Conta: ${esc(MS.err)}<br>Peça ao administrador do PIGD para incluir esta conta na lista de usuários.</div>`
   :st==='error'?`<div class="login-err" role="alert"><b>Não foi possível entrar.</b><br>${esc(MS.err)}</div>`:'';
  const btn=st==='login'||st==='denied'||st==='error'?`<button class="btn btn-primary" data-act="ms-login" style="align-self:flex-start">${ic('shield')}Entrar com a conta Microsoft</button>`:'';
  return`<section class="login-form"><h2>Entrar no PIGD</h2><p class="lf-sub">Use a sua conta institucional da Sudeco (Microsoft Entra ID). O que você vê e pode editar depende do seu perfil e do seu setor.</p>${msg}${btn}
  <p class="lf-sub small">Para abrir o telão, entre primeiro e use o menu Telão.</p></section>`}

/* ---------- gráficos (SVG/HTML, sem bibliotecas) ---------- */
function weekly(list){const t=today();const out=[];for(let k=7;k>=0;k--){const end=addDays(t,-7*k),start=addDays(end,-6);out.push({end,start,rec:list.filter(d=>d.entrada>=start&&d.entrada<=end).length,conc:list.filter(d=>d.conclusao&&d.conclusao>=start&&d.conclusao<=end).length})}return out}
const LC={};
function lineChart(id,rows,o={}){
  const W=o.w||640,H=o.h||250,m={l:o.ml||36,r:o.mr||92,t:14,b:o.mb||30},fs=o.fs||12;
  const R=o.r||4,SW=o.sw||2;const c1=o.c1||'var(--s1)',c2=o.c2||'var(--s2)',grid=o.grid||'#E3E8ED',txt=o.txt||'#5B6877',ring=o.ring||'#fff',ink=o.ink||'#0F1E2E';
  const maxV=Math.max(4,...rows.map(r=>Math.max(r.rec,r.conc)));const ymax=Math.ceil(maxV/4)*4;
  const x=i=>m.l+i*(W-m.l-m.r)/(rows.length-1),y=v=>H-m.b-v*(H-m.t-m.b)/ymax;
  const path=k=>rows.map((r,i)=>(i?'L':'M')+x(i).toFixed(1)+','+y(r[k]).toFixed(1)).join('');
  const last=rows.length-1;const tx=`style="fill:${txt};font-size:${fs}px"`;
  let g='';for(let v=0;v<=ymax;v+=ymax/4){g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}" stroke-width="1"/><text x="${m.l-8}" y="${y(v)+4}" text-anchor="end" ${tx}>${v}</text>`}
  const xl=rows.map((r,i)=>`<text x="${x(i)}" y="${H-m.b+(fs+8)}" text-anchor="middle" ${tx}>${fmtDM(r.end)}</text>`).join('');
  const mk=(k,c)=>rows.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r[k])}" r="${R}" fill="${c}" stroke="${ring}" stroke-width="2"/>`).join('');
  LC[id]={rows,x:rows.map((_,i)=>x(i)),W,H,m};
  const yy1=y(rows[last].rec),yy2=y(rows[last].conc);let l1=yy1,l2=yy2;if(Math.abs(l1-l2)<16){if(l1<=l2){l1-=8;l2+=8}else{l1+=8;l2-=8}}
  return`<svg class="chart-svg lc" data-lc="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label||'Gráfico de linhas')}">${g}${xl}
  <path d="${path('rec')}" fill="none" stroke="${c1}" stroke-width="${SW}" stroke-linejoin="round"/><path d="${path('conc')}" fill="none" stroke="${c2}" stroke-width="${SW}" stroke-linejoin="round" stroke-dasharray="${o.dash||'0'}"/>
  ${mk('rec',c1)}${mk('conc',c2)}
  <text x="${W-m.r+10}" y="${l1+4}" style="fill:${ink};font-size:${fs}px;font-weight:600">Recebidas</text><text x="${W-m.r+10}" y="${l2+4}" style="fill:${ink};font-size:${fs}px;font-weight:600">Concluídas</text>
  <line class="xh" x1="0" x2="0" y1="${m.t}" y2="${H-m.b}" stroke="${txt}" stroke-width="1" stroke-dasharray="3 3" style="display:none"/>
  ${o.hover===false?'':`<rect class="hit" x="${m.l-10}" y="0" width="${W-m.l-m.r+20}" height="${H-m.b}" fill="transparent"/>`}</svg>`}
function bindCharts(){$$('svg.lc').forEach(svg=>{const c=LC[svg.dataset.lc];if(!c)return;const xh=$('.xh',svg),hit=$('.hit',svg);if(!hit)return;
  hit.addEventListener('mousemove',e=>{const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*c.W/r.width;let bi=0;c.x.forEach((v,i)=>{if(Math.abs(v-px)<Math.abs(c.x[bi]-px))bi=i});const w=c.rows[bi];
    xh.setAttribute('x1',c.x[bi]);xh.setAttribute('x2',c.x[bi]);xh.style.display='';
    showTip(`<b>${fmtD(w.start)} a ${fmtD(w.end)}</b>Recebidas: ${w.rec}<br>Concluídas: ${w.conc}`,e.clientX,e.clientY)});
  hit.addEventListener('mouseleave',()=>{xh.style.display='none';hideTip()})})}
function weeklyTable(rows){return`<table class="tbl-mini"><thead><tr><th>Semana (termina em)</th><th class="r">Recebidas</th><th class="r">Concluídas</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${fmtD(r.end)}</td><td class="r">${r.rec}</td><td class="r">${r.conc}</td></tr>`).join('')}</tbody></table>`}
function toggleBtn(id){return`<button class="btn btn-sm" style="margin-left:auto" data-act="chart-table" data-id="${id}" aria-pressed="${!!UI.chartTable[id]}">${ic(UI.chartTable[id]?'chart':'table')}${UI.chartTable[id]?'Ver gráfico':'Ver tabela'}</button>`}

/* ---------- painel inicial ---------- */
function vDashboard(){
  const list=vis(),t=today(),open=list.filter(isOpen),by=c=>open.filter(d=>classify(d)===c);
  const ind=indicators(list,addDays(t,-30),t);
  const kp=[
   {v:list.length,l:'Total de demandas',s:`${list.length-open.length} concluídas`,go:{}},
   {v:open.length,l:'Backlog',s:'não concluídas',go:{cls:'aberta'}},
   {v:by('atrasada').length,l:'Atrasadas',s:'prazo vencido',go:{cls:'atrasada'},cl:'k-bad',i:'alert'},
   {v:open.filter(d=>d.prio==='Urgente').length,l:'Urgentes',s:'prioridade máxima',go:{prio:'Urgente',cls:'aberta'},cl:'k-bad',i:'zap'},
   {v:by('hoje').length,l:'Vencem hoje',s:fmtD(t),go:{cls:'hoje'},cl:'k-warn',i:'target'},
   {v:by('critica').length+by('atencao').length,l:'Próximas do vencimento',s:'em 1 a 7 dias',go:{cls:'prox'},i:'clock'}];
  const cnt=Array.from({length:17},(_,k)=>open.filter(d=>d.prazo&&diff(d.prazo,t)===k));
  const late=by('atrasada').length;
  const wk=weekly(list);
  const cls=['atrasada','hoje','critica','atencao','monitorar','noprazo','sem'].map(c=>[c,open.filter(d=>classify(d)===c).length]);
  const maxC=Math.max(1,...cls.map(c=>c[1]));
  const setores=SETORES.map(s=>[s,open.filter(d=>d.setor===s).length]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);const maxS=Math.max(1,...setores.map(s=>s[1]));
  const rest=S.demands.length-list.length;
  const hot=open.filter(d=>['atrasada','hoje','critica'].includes(classify(d))).sort((a,b)=>(daysTo(a)-daysTo(b))||PRIOS.indexOf(b.prio)-PRIOS.indexOf(a.prio)).slice(0,6);
  return`<div class="pagehead"><div><h1>Painel de demandas</h1><p>Situação consolidada em ${fmtD(t)}. Os números respeitam o que o seu perfil pode ver.</p></div><span class="sp"></span>${can('create')?`<button class="btn btn-primary" data-act="new">${ic('plus')}Nova demanda</button>`:''}</div>
  ${rest>0?`<div class="notice" style="margin-bottom:14px">${ic('lock')}<span>Você vê ${list.length} de ${S.demands.length} demandas. ${rest} ${plural(rest,'está','estão')} fora do seu perfil (nível de divulgação ou setor).</span></div>`:''}
  <div class="kpis">${kp.map((k,i)=>`<button class="kpi ${k.cl||''}" data-act="kpi" data-i="${i}"><span class="l">${k.i?ic(k.i):''}${k.l}</span><span class="v">${k.v}</span><span class="s">${k.s}</span></button>`).join('')}</div>
  <section class="card" style="margin-bottom:14px"><div class="chart-head"><h3>Régua de prazos</h3><span class="muted small">Demandas abertas por dia de vencimento. Clique em um dia para filtrar.</span></div>
   <div class="ruler" role="group" aria-label="Demandas por dia de vencimento"><button class="rc rc-late" data-act="kpi-go" data-cls="atrasada" data-tip="<b>Atrasadas</b>${late} ${plural(late,'demanda','demandas')} com prazo vencido"><span class="dd">Atrasadas</span><span class="n">${late}</span><span class="wd">${ic('alert')}</span></button>
   ${cnt.map((a,k)=>{const dia=addDays(t,k);const c=classOfDays(k);return`<button class="rc rc-${c} ${a.length?'':'zero'}" data-act="kpi-go" data-dia="${dia}" data-tip="<b>${wd(dia)} ${fmtD(dia)}</b>${a.length} ${plural(a.length,'demanda vence','demandas vencem')}${k===0?' hoje':''}"><span class="wd">${k===0?'hoje':wd(dia)}</span><span class="n">${a.length}</span><span class="dd">${fmtDM(dia)}</span></button>`}).join('')}</div>
   <div class="ruler-key" aria-hidden="true"><span style="border-color:#C8321F"></span><span style="grid-column:2;border-color:#D4590C">Hoje</span><span style="grid-column:3/span 3;border-color:#C98A07">Crítica · 1 a 3</span><span style="grid-column:6/span 4;border-color:#A39500">Atenção · 4 a 7</span><span style="grid-column:10/span 8;border-color:#2A86BE">Monitorar · 8 a 15</span><span style="grid-column:18;border-color:#2E9157">16+</span></div></section>
  <div class="grid g-21" style="margin-bottom:14px"><section class="card"><div class="chart-head"><h3>Recebidas e concluídas por semana</h3>${toggleBtn('wk')}</div>
   ${UI.chartTable.wk?weeklyTable(wk):`<div class="legend"><span><i style="background:var(--s1)"></i>Recebidas</span><span><i style="background:var(--s2)"></i>Concluídas</span></div>${lineChart('wk',wk,{label:'Demandas recebidas e concluídas nas últimas 8 semanas'})}`}</section>
   <section class="card"><h3>Atenção agora</h3><div class="sub">Atrasadas, vencendo hoje ou em até 3 dias</div>${hot.length?hot.map(d=>`<div style="padding:9px 0;border-top:1px solid var(--line2)"><button class="link" data-act="open" data-id="${d.id}">${esc(d.titulo)}</button><div class="row small" style="margin-top:3px;gap:8px">${badgeCls(classify(d))}<span class="muted">${esc(d.setor)}</span></div></div>`).join(''):'<div class="empty"><b>Nada urgente por aqui</b>Nenhuma demanda atrasada ou prestes a vencer.</div>'}</section></div>
  <div class="grid g2" style="margin-bottom:14px"><section class="card"><div class="chart-head"><h3>Backlog por situação do prazo</h3>${toggleBtn('cls')}</div>
   ${UI.chartTable.cls?`<table class="tbl-mini"><thead><tr><th>Situação</th><th class="r">Demandas</th></tr></thead><tbody>${cls.map(c=>`<tr><td>${CLS[c[0]].l}</td><td class="r">${c[1]}</td></tr>`).join('')}</tbody></table>`:cls.map(([c,n])=>`<button class="hbar" data-act="bar-go" data-cls="${c}" aria-label="${CLS[c].l}: ${n}. Ver as demandas" data-tip="<b>${CLS[c].l}</b>${n} ${plural(n,'demanda','demandas')} em aberto<br>Clique para ver a lista"><span class="lb">${ic(CLS[c].i)}${CLS[c].l}</span><span class="tr"><span class="fl" style="width:${n/maxC*100}%;background:${CLS[c].bar}"></span></span><span class="vl">${n}</span></button>`).join('')}</section>
   <section class="card"><div class="chart-head"><h3>Backlog por setor</h3>${toggleBtn('set')}</div>
   ${UI.chartTable.set?`<table class="tbl-mini"><thead><tr><th>Setor</th><th class="r">Em aberto</th></tr></thead><tbody>${setores.map(s=>`<tr><td>${esc(s[0])}</td><td class="r">${s[1]}</td></tr>`).join('')}</tbody></table>`:setores.map(([s,n])=>`<button class="hbar" style="grid-template-columns:190px 1fr 44px" data-act="bar-go" data-setor="${esc(s)}" aria-label="${esc(s)}: ${n} em aberto. Ver as demandas" data-tip="<b>${esc(s)}</b>${n} em aberto<br>Clique para ver a lista"><span class="lb" title="${esc(s)}">${esc(s)}</span><span class="tr"><span class="fl" style="width:${n/maxS*100}%;background:var(--s1)"></span></span><span class="vl">${n}</span></button>`).join('')}</section></div>
  <section class="card"><div class="chart-head"><h3>Indicadores dos últimos 30 dias</h3><button class="btn btn-sm" style="margin-left:auto" data-act="dict">${ic('info')}Como são calculados</button></div>
   <div class="grid" style="grid-template-columns:repeat(4,1fr)">${[['Taxa de conclusão',pcf(ind.taxaConclusao),`${ind.concluidas} concluídas ÷ ${ind.recebidas} recebidas`],['Cumprimento de prazo',pcf(ind.cumprimento),'concluídas até o prazo'],['Tempo médio de atendimento',ind.tempoMedio==null?'—':String(ind.tempoMedio).replace('.',',')+' dias','entrada até conclusão'],['Taxa de atraso',pcf(ind.taxaAtraso),'atrasadas ÷ abertas com prazo']].map(x=>`<div><div class="small muted">${x[0]}</div><div style="font:400 34px var(--serif)" class="num">${x[1]}</div><div class="small muted">${x[2]}</div></div>`).join('')}</div></section>`}

/* ---------- demandas ---------- */
const CLS_RANK={atrasada:0,hoje:1,critica:2,atencao:3,monitorar:4,noprazo:5,sem:6,concluida:7};
function sortKey(d,k){switch(k){case'prazo':return d.status==='Concluída'?9e12:!d.prazo?8e12:DU(d.prazo);case'cls':return CLS_RANK[classify(d)];case'prio':return-PRIOS.indexOf(d.prio);case'status':return STATUS.indexOf(d.status);case'div':return DIVS.indexOf(d.div);default:return String(d[k]||'').toLowerCase()}}
const DT_CAMPOS=[['prazo','Prazo final'],['entrada','Data de entrada'],['conclusao','Data de conclusão']];
const DT_MODOS=[['dia','Dia'],['mes','Mês'],['ano','Ano'],['per','Período']];
function dtActive(f){return f.dtModo==='per'?!!(f.dtA||f.dtB):f.dtModo==='ano'?/^\d{4}$/.test(f.dtA||''):!!f.dtA}
function dtMatch(f){if(!dtActive(f))return null;const k=f.dtCampo,m=f.dtModo,a=f.dtA||'',b=f.dtB||'';
  return d=>{const v=d[k];if(!v)return false;
    if(m==='dia')return v===a;if(m==='mes')return v.slice(0,7)===a;if(m==='ano')return v.slice(0,4)===a;
    return(!a||v>=a)&&(!b||v<=b)}}
function dtLabel(f){const c=DT_CAMPOS.find(x=>x[0]===f.dtCampo)[1];const m=f.dtModo;
  if(m==='dia')return`${c}: ${fmtD(f.dtA)}`;if(m==='mes'){const[y,mo]=f.dtA.split('-');return`${c}: ${['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][+mo-1]} de ${y}`}
  if(m==='ano')return`${c}: ano de ${f.dtA}`;return`${c}: ${f.dtA?'de '+fmtD(f.dtA):'até'}${f.dtA&&f.dtB?' ':' '}${f.dtB?(f.dtA?'a ':'')+fmtD(f.dtB):''}`}
const MS_LAB={setor:'Setor',resp:'Responsáveis',status:'Status',prio:'Prioridade',cls:'Situação',div:'Divulgação'};
function msSummary(k,opts,sel){if(!sel.length)return MS_LAB[k];if(sel.length===1){const o=opts.find(x=>(Array.isArray(x)?x[0]:x)===sel[0]);return o?(Array.isArray(o)?o[1]:o):sel[0]}return sel.length+' selecionados'}
function msMulti(k,opts,sel){return`<div class="fld"><span class="sr">${MS_LAB[k]}</span><details class="msel" data-msel="${k}"><summary aria-label="${MS_LAB[k]}"><span class="msel-lab">${esc(msSummary(k,opts,sel))}</span></summary><div class="msel-pop"><div class="msel-top"><button type="button" class="btn btn-sm" data-act="ms-clear" data-k="${k}">Limpar seleção</button></div>${opts.map(o=>{const[v,l]=Array.isArray(o)?o:[o,o];return`<label class="msel-it"><input type="checkbox" data-ms="${k}" value="${esc(v)}" ${sel.includes(v)?'checked':''}> ${esc(l)}</label>`}).join('')}</div></details></div>`}
function dateRow(f){const o=(arr,v)=>arr.map(([a,l])=>`<option value="${a}" ${v===a?'selected':''}>${l}</option>`).join('');
  const inp=(k,type,extra='')=>`<input type="${type}" data-f="${k}" value="${esc(f[k]||'')}" ${extra}>`;
  const m=f.dtModo;
  return`<div class="filters2"><span class="f2-t">${ic('cal')}Filtrar por data</span>
  <label class="fld"><span class="sr">Campo de data</span><select data-f="dtCampo" aria-label="Campo de data">${o(DT_CAMPOS,f.dtCampo)}</select></label>
  <label class="fld"><span class="sr">Tipo de filtro</span><select data-f="dtModo" aria-label="Tipo de filtro de data">${o(DT_MODOS,m)}</select></label>
  ${m==='dia'?`<label class="fld"><span class="sr">Dia</span>${inp('dtA','date')}</label>`:''}
  ${m==='mes'?`<label class="fld"><span class="sr">Mês</span>${inp('dtA','month')}</label>`:''}
  ${m==='ano'?`<label class="fld"><span class="sr">Ano</span>${inp('dtA','number','min="2000" max="2100" step="1" placeholder="Ex.: 2026"')}</label>`:''}
  ${m==='per'?`<label class="fld f2-p"><span>De</span>${inp('dtA','date')}</label><label class="fld f2-p"><span>até</span>${inp('dtB','date')}</label>`:''}
  ${dtActive(f)?`<button class="btn btn-sm" data-act="clear-dt">${ic('x')}Limpar data</button>`:''}</div>`}
function filtered(){const f=UI.f;const q=f.q.trim().toLowerCase();const aids=f.alerta?alertIds(f.alerta):null;const rs=[].concat(f.resp||[]);const L={};['setor','status','prio','cls','div'].forEach(k=>L[k]=[].concat(f[k]||[]));const dtOk=dtMatch(f);
  let l=(f.rep?repList():vis()).filter(d=>{const c=classify(d);
    if(f.rep){const P=iso=>iso&&(!UI.rep.from||iso>=UI.rep.from)&&(!UI.rep.to||iso<=UI.rep.to);
      if(f.rep==='rec'&&!P(d.entrada))return false;if(f.rep==='conc'&&!(d.status==='Concluída'&&P(d.conclusao)))return false;if(f.rep==='backlog'&&!isOpen(d))return false;if(f.rep==='atr'&&!(isOpen(d)&&c==='atrasada'))return false}
    if(aids&&!aids.has(d.id))return false;
    if(dtOk&&!dtOk(d))return false;
    if(q&&!(d.id+' '+d.titulo).toLowerCase().includes(q))return false;
    if(L.setor.length&&!L.setor.includes(d.setor))return false;if(rs.length&&!rs.includes(d.resp))return false;if(L.status.length&&!L.status.includes(d.status))return false;if(L.prio.length&&!L.prio.includes(d.prio))return false;
    if(L.cls.length&&!L.cls.some(k=>k==='aberta'?isOpen(d):k==='prox'?['critica','atencao'].includes(c):c===k))return false;
    if(L.div.length&&!L.div.some(k=>k==='none'?!DIVS.includes(d.div):d.div===k))return false;
    if(f.dia&&!(isOpen(d)&&d.prazo===f.dia))return false;return true});
  const{k,dir}=UI.sort;return l.sort((a,b)=>{const x=sortKey(a,k),y=sortKey(b,k);return(x<y?-1:x>y?1:a.id<b.id?-1:1)*dir})}
function vDemandas(){
  const resps=[...new Set(vis().map(d=>d.resp))].sort();const f=UI.f;
  const ms=(k,opts)=>msMulti(k,opts,[].concat(f[k]||[]));
  const sel=(k,lab,opts)=>`<label class="fld"><span class="sr">${lab}</span><select data-f="${k}" aria-label="${lab}"><option value="">${lab}</option>${opts.map(o=>{const[v,l]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}" ${f[k]===v?'selected':''}>${esc(l)}</option>`}).join('')}</select></label>`;
  return`<div class="pagehead"><div><h1>Demandas</h1><p>Consulte, filtre e atualize. Toda alteração relevante vai para o histórico.</p></div><span class="sp"></span>${can('create')?`<button class="btn btn-primary" data-act="new">${ic('plus')}Nova demanda</button>`:''}</div>
  <div class="filters"><label class="fld"><span class="sr">Buscar por ID ou título</span><input type="search" data-f="q" value="${esc(f.q)}" placeholder="Buscar por ID ou título"></label>
  ${ms('setor',SETORES)}${ms('resp',resps)}${ms('status',STATUS)}${ms('prio',[...PRIOS].reverse())}
  ${ms('cls',[['aberta','Em aberto (backlog)'],['prox','Próximas (1 a 7 dias)'],...Object.entries(CLS).map(([k,v])=>[k,v.l])])}${ms('div',[['INSTITUCIONAL','Institucional'],['SETORIAL','Setorial'],['RESTRITA','Restrita'],['none','Não classificada']])}
  <button class="btn" data-act="clear-f">Limpar</button></div>
  ${dateRow(f)}
  ${dtActive(f)?`<div class="row" style="margin-bottom:10px"><span class="bd c-monitorar">${esc(dtLabel(f))}</span><button class="btn btn-sm" data-act="clear-dt">${ic('x')}Remover</button></div>`:''}
  ${f.alerta?`<div class="row" style="margin-bottom:10px"><span class="bd c-atrasada">${{todos:'Demandas com alerta aberto',atrasada:'Demandas atrasadas com alerta aberto',urgente:'Demandas urgentes com alerta aberto',hoje:'Demandas que vencem hoje (alerta aberto)',critica:'Demandas com prazo crítico (alerta aberto)'}[f.alerta]} · ${alertIds(f.alerta).size} ${alertIds(f.alerta).size===1?'demanda':'demandas'}, ${(k=>k+(k===1?' alerta':' alertas'))(alarmOpen().filter(a=>f.alerta==='todos'||a.type===f.alerta).length)}</span><button class="btn btn-sm" data-act="clear-alerta">Remover filtro</button><button class="btn btn-sm" data-act="go" data-v="alertas">Voltar aos alertas</button></div>`:''}
  ${f.rep?`<div class="row" style="margin-bottom:10px"><span class="bd c-monitorar">${{rec:'Recebidas no período',conc:'Concluídas no período',backlog:'Backlog do relatório',atr:'Atrasadas do relatório'}[f.rep]} (${fmtD(UI.rep.from)} a ${fmtD(UI.rep.to)}${UI.rep.setor||UI.rep.resp||UI.rep.prio||UI.rep.status||UI.rep.cls?', com os filtros do relatório':''})</span><button class="btn btn-sm" data-act="clear-rep">${ic('x')}Remover</button><button class="btn btn-sm" data-act="go" data-v="relatorios">${ic('chevl')}Voltar ao relatório</button></div>`:''}
  ${f.dia?`<div class="row" style="margin-bottom:10px"><span class="bd c-monitorar">Vencimento em ${fmtD(f.dia)}</span><button class="btn btn-sm" data-act="clear-dia">${ic('x')}Remover</button></div>`:''}
  <div id="dem-results">${demResults()}</div>`}
function hookDemandInputs(){}
function demResults(){
  const l=filtered();const per=10,pages=Math.max(1,Math.ceil(l.length/per));if(UI.page>pages)UI.page=pages;const rows=l.slice((UI.page-1)*per,UI.page*per);
  const th=(k,lab)=>`<th scope="col" aria-sort="${UI.sort.k===k?(UI.sort.dir>0?'ascending':'descending'):'none'}"><button data-act="sort" data-k="${k}">${lab}${UI.sort.k===k?ic(UI.sort.dir>0?'chevu':'chevd'):''}</button></th>`;
  if(!l.length)return`<div class="tbl-wrap"><div class="empty"><b>Nenhuma demanda encontrada</b>Ajuste os filtros ou limpe a busca para ver todas as demandas do seu perfil.</div></div>`;
  return`<div class="tbl-wrap"><table class="t"><thead><tr>${th('id','ID')}${th('titulo','Demanda')}${th('resp','Responsável')}${th('prazo','Prazo')}${th('cls','Situação do prazo')}${th('prio','Prioridade')}${th('status','Status')}${th('div','Divulgação')}<th scope="col"><span class="sr">Ações</span></th></tr></thead><tbody>
  ${rows.map(d=>`<tr><td class="id">${d.id}</td><td><button class="link tt" data-act="open" data-id="${d.id}">${esc(d.titulo)}</button><span class="sec">${esc(d.setor)}</span></td><td style="white-space:nowrap">${esc(d.resp)}</td><td class="num">${fmtD(d.prazo)}</td><td>${badgeCls(classify(d))}</td><td>${prioBadge(d.prio)}</td><td>${stBadge(d.status)}</td><td>${divBadge(d.div)}</td>
  <td><div class="row" style="flex-wrap:nowrap"><button class="btn btn-sm btn-ico" data-act="open" data-id="${d.id}" aria-label="Ver detalhes de ${esc(d.id)}" title="Detalhes">${ic('eye')}</button>${can('edit',d)?`<button class="btn btn-sm btn-ico" data-act="edit" data-id="${d.id}" aria-label="Editar ${esc(d.id)}" title="Editar">${ic('edit')}</button>`:`<span class="btn btn-sm btn-ico" style="opacity:.4;border-style:dashed" title="Sem permissão para editar esta demanda">${ic('lock')}</span>`}</div></td></tr>`).join('')}</tbody></table></div>
  <div class="pager"><span>${l.length} ${plural(l.length,'demanda','demandas')} · página ${UI.page} de ${pages}</span><span class="row"><button class="btn btn-sm" data-act="page" data-d="-1" ${UI.page<=1?'disabled':''}>${ic('chevl')}Anterior</button><button class="btn btn-sm" data-act="page" data-d="1" ${UI.page>=pages?'disabled':''}>Próxima${ic('chevr')}</button></span></div>`}
const refreshList=()=>{const el=$('#dem-results');if(el)el.innerHTML=demResults()};

/* ---------- detalhe, formulário ---------- */
function tvVisibility(d){ // política de divulgação (PRD 10.1) — conservadora
  if(d.div==='INSTITUCIONAL')return{ok:true,why:'Nível INSTITUCIONAL: título e setor podem aparecer no telão.'};
  if(d.div==='SETORIAL')return{ok:false,why:'Nível SETORIAL: só em visões autenticadas do setor.'};
  if(d.div==='RESTRITA')return{ok:false,why:'Nível RESTRITA: nunca aparece no telão nem em relatórios públicos.'};
  return{ok:false,why:'Nível de divulgação vazio ou inválido: por segurança, não aparece no telão.'}}
function openDrawer(id){
  const d=S.demands.find(x=>x.id===id);if(!d||!visibleTo(d))return;const c=classify(d),v=tvVisibility(d);
  const hist=[...d.hist].sort((a,b)=>b.at-a.at);
  $('#modal-root').innerHTML=`<div class="scrim" data-act="close-modal" data-scrim="1"><aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="dtitle">
  <div class="dh"><div><div class="muted small num">${d.id}</div><h2 id="dtitle">${esc(d.titulo)}</h2></div><span class="sp"></span><button class="btn btn-sm btn-ico" data-act="close-modal" aria-label="Fechar">${ic('x')}</button></div>
  <div class="row">${badgeCls(c)}${prioBadge(d.prio)}${stBadge(d.status)}${divBadge(d.div)}</div>
  <div class="row mt">${can('edit',d)?`<button class="btn btn-primary btn-sm" data-act="edit" data-id="${d.id}">${ic('edit')}Editar</button><button class="btn btn-sm" data-act="${isOpen(d)?'conclude':'reopen'}" data-id="${d.id}">${ic(isOpen(d)?'check':'refresh')}${isOpen(d)?'Concluir':'Reabrir'}</button>`:`<span class="notice small">${ic('lock')}Somente leitura para o seu perfil.</span>`}</div>
  <dl class="kv"><dt>Setor</dt><dd>${esc(d.setor)}</dd><dt>Responsável</dt><dd>${esc(d.resp)}</dd><dt>Entrada</dt><dd>${fmtD(d.entrada)}</dd><dt>Prazo final</dt><dd>${fmtD(d.prazo)} <span class="muted">· ${prazoLabel(d)}</span></dd>${d.conclusao?`<dt>Concluída em</dt><dd>${fmtD(d.conclusao)}</dd>`:''}<dt>Descrição</dt><dd>${esc(d.descricao)||'—'}</dd><dt>Observação interna</dt><dd>${esc(d.obs)||'—'}</dd><dt>Atualizada</dt><dd>${fmtMs(d.upd)}</dd></dl>
  <div class="notice ${v.ok?'ok':'warn'}">${ic(v.ok?'tv':'lock')}<span><b>${v.ok?'Aparece no telão.':'Não aparece no telão.'}</b> ${v.why} Descrição, observação e responsável nunca são projetados.</span></div>
  <h3 style="margin:22px 0 12px;font-size:15.5px">Histórico</h3><ol class="timeline">${hist.map(h=>`<li class="${h.type}"><time>${fmtMs(h.at)} · ${esc(h.user)}</time>${esc(h.text)}</li>`).join('')}</ol></aside></div>`;
  focusModal()}
function focusModal(){setTimeout(()=>{const m=$('#modal-root [role=dialog]');if(m){const f=m.querySelector('input,select,textarea,button:not([data-act=close-modal])')||m.querySelector('button');f&&f.focus()}},30)}
const closeModal=()=>{$('#modal-root').innerHTML=''};
function openForm(id){
  const d=id?S.demands.find(x=>x.id===id):null;if(id&&!can('edit',d))return;
  const v=d||{id:nextId(),titulo:'',descricao:'',setor:S.session.role==='admin'?'':me().setor,resp:'',entrada:today(),prazo:'',prio:'Média',status:'Não iniciada',obs:'',div:'INSTITUCIONAL'};
  const setoresOk=S.session.role==='admin'?SETORES:[me().setor];
  const fld=(k,lab,inner,hint,req)=>`<label class="fld ${k==='titulo'||k==='descricao'||k==='obs'?'full':''}" for="f_${k}"><span>${lab}${req?' <span class="req" aria-hidden="true">*</span>':''}</span>${inner}${hint?`<span class="hint">${hint}</span>`:''}<span class="err-msg" id="e_${k}" hidden></span></label>`;
  const o=(arr,cur)=>arr.map(x=>`<option ${x===cur?'selected':''}>${esc(x)}</option>`).join('');
  $('#modal-root').innerHTML=`<div class="scrim center" data-scrim="1" data-act="close-modal"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" id="dform" data-id="${d?d.id:''}" novalidate>
  <div class="dh"><div><div class="muted small num">${v.id}</div><h2 id="mt">${d?'Editar demanda':'Nova demanda'}</h2></div><span class="sp"></span><button type="button" class="btn btn-sm btn-ico" data-act="close-modal" aria-label="Fechar">${ic('x')}</button></div>
  <div class="form-grid">
  ${fld('titulo','Título',`<input type="text" id="f_titulo" name="titulo" value="${esc(v.titulo)}" maxlength="140" autocomplete="off">`,'Resumo objetivo. Aparece no telão se a divulgação for institucional; não inclua dados pessoais nem informação sigilosa.',1)}
  ${fld('descricao','Descrição',`<textarea id="f_descricao" name="descricao">${esc(v.descricao)}</textarea>`,'Detalhe operacional. Nunca é exibido no telão.')}
  ${fld('setor','Setor',`<select id="f_setor" name="setor"><option value="">Selecione</option>${o(setoresOk,v.setor)}</select>`,'',1)}
  ${fld('resp','Responsável',`<select id="f_resp" name="resp"><option value="">Selecione</option>${o([...new Set(Object.values(RESP_BY_SETOR).flat())].sort(),v.resp)}</select>`,'Não é exibido no telão por padrão.',1)}
  ${fld('entrada','Data de entrada',`<input type="date" id="f_entrada" name="entrada" value="${v.entrada}">`,'',1)}
  ${fld('prazo','Prazo final',`<input type="date" id="f_prazo" name="prazo" value="${v.prazo}">`,'Deixe vazio para “Sem prazo definido”. O sistema não infere prazo.')}
  ${fld('prio','Prioridade',`<select id="f_prio" name="prio">${o(PRIOS,v.prio)}</select>`,'',1)}
  ${fld('status','Status',`<select id="f_status" name="status">${o(STATUS,v.status)}</select>`,'',1)}
  ${fld('div','Nível de divulgação',`<select id="f_div" name="div">${DIVS.map(x=>`<option value="${x}" ${x===v.div?'selected':''}>${x[0]+x.slice(1).toLowerCase()}</option>`).join('')}</select>`,'Institucional: pode ir ao telão. Setorial: só ao setor. Restrita: nunca no telão.',1)}
  ${fld('obs','Observação interna',`<textarea id="f_obs" name="obs">${esc(v.obs)}</textarea>`,'Obrigatória quando o status for Suspensa (justificativa).')}
  </div><div class="row" style="justify-content:flex-end;margin-top:20px"><button type="button" class="btn" data-act="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">${d?'Salvar alterações':'Criar demanda'}</button></div></form></div>`;
  focusModal()}
const FLAB={titulo:'Título',descricao:'Descrição',setor:'Setor',resp:'Responsável',entrada:'Data de entrada',prazo:'Prazo final',prio:'Prioridade',status:'Status',div:'Nível de divulgação',obs:'Observação'};
function submitForm(form){
  const fd=Object.fromEntries(new FormData(form));const errs={};
  ['titulo','setor','resp','entrada','prio','status','div'].forEach(k=>{if(!String(fd[k]||'').trim())errs[k]='Campo obrigatório.'});
  if(!errs.titulo&&fd.titulo.trim().length<5)errs.titulo='Use pelo menos 5 caracteres.';
  if(!errs.titulo&&/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|[\w.+-]+@[\w-]+\.[\w.]+|\(?\d{2}\)?\s?9?\d{4}-?\d{4}/.test(fd.titulo))errs.titulo='O título não pode conter CPF, e-mail ou telefone. Remova o dado pessoal.';
  if(fd.prazo&&fd.entrada&&fd.prazo<fd.entrada)errs.prazo='O prazo não pode ser anterior à data de entrada.';
  if(fd.status==='Suspensa'&&!fd.obs.trim())errs.obs='Informe a justificativa da suspensão.';
  $$('.err-msg',form).forEach(e=>{e.hidden=true;e.innerHTML=''});$$('[aria-invalid]',form).forEach(e=>e.removeAttribute('aria-invalid'));
  const ks=Object.keys(errs);
  if(ks.length){ks.forEach(k=>{const e=$('#e_'+k,form),i=$('#f_'+k,form);e.hidden=false;e.innerHTML=ic('alert')+errs[k];i.setAttribute('aria-invalid','true');i.setAttribute('aria-describedby','e_'+k)});$('#f_'+ks[0],form).focus();toast('Corrija os campos destacados para salvar.','er');return}
  const id=form.dataset.id;let d=id?S.demands.find(x=>x.id===id):null;
  if(!d){d={id:nextId(),...fd,titulo:fd.titulo.trim(),conclusao:null,upd:Date.now(),hist:[]};if(d.status==='Concluída')d.conclusao=today();addHist(d,'criacao','Demanda criada.');S.demands.push(d);audit('Criação',d.id,d.titulo)}
  else{const ch=[];Object.keys(FLAB).forEach(k=>{const nv=(fd[k]||'').trim?fd[k].trim():fd[k];if(String(d[k]||'')!==nv){ch.push(k==='status'||k==='prio'||k==='div'||k==='prazo'||k==='setor'||k==='resp'||k==='entrada'?`${FLAB[k]} alterado: ${(k==='prazo'||k==='entrada')?fmtD(d[k]):d[k]||'vazio'} → ${(k==='prazo'||k==='entrada')?fmtD(nv):nv||'vazio'}.`:`${FLAB[k]} atualizado.`)}});
    const was=d.status;Object.keys(FLAB).forEach(k=>d[k]=typeof fd[k]==='string'?fd[k].trim():fd[k]);
    if(was!=='Concluída'&&d.status==='Concluída'){d.conclusao=today();addHist(d,'concl','Demanda concluída.')}
    if(was==='Concluída'&&d.status!=='Concluída'){d.conclusao=null;addHist(d,'status','Demanda reaberta.')}
    ch.forEach(t=>addHist(d,'status',t));if(!ch.length)addHist(d,'status','Registro salvo sem alterações de campos.');d.upd=Date.now();audit('Edição',d.id,ch.join(' ')||'Sem alterações.')}
  const novos=syncAlertState(true);save();closeModal();render();toast(`Demanda ${d.id} ${id?'atualizada':'criada'}.${novos.length?` ${novos.length} ${plural(novos.length,'novo alerta gerado','novos alertas gerados')}.`:''}`,'ok');
  if(novos.length)beep('chime')}
function setStatus(id,conclude){const d=S.demands.find(x=>x.id===id);if(!d||!can('edit',d))return;
  if(conclude){d.status='Concluída';d.conclusao=today();addHist(d,'concl','Demanda concluída.')}else{d.status='Em andamento';d.conclusao=null;addHist(d,'status','Demanda reaberta: status Concluída → Em andamento.')}
  d.upd=Date.now();audit(conclude?'Conclusão':'Reabertura',d.id,d.titulo);syncAlertState(false);save();render();openDrawer(id);toast(conclude?`${d.id} concluída. Alertas relacionados foram encerrados.`:`${d.id} reaberta.`)}

/* ---------- alertas ---------- */
function vAlertas(){
  const list=vis();const all=computeAlerts(list).map(a=>({...a,st:S.alerts[a.key]||{at:Date.now(),ack:null}}));
  const f=UI.alertF;const arr=all.filter(a=>(!f.type||a.type===f.type)&&(!f.setor||a.d.setor===f.setor)).sort((x,y)=>y.st.at-x.st.at);
  const ab=arr.filter(a=>!a.st.ack),ac=arr.filter(a=>a.st.ack);const show=UI.alertTab==='abertas'?ab:ac;
  const sevC={crit:'#FCE6E3;color:#9B1C13',high:'#FDEBD9;color:#8F3B05',med:'#FBEFCB;color:#6E4300'};
  return`<div class="pagehead"><div><h1>Alertas</h1><p>Gerados pelas regras ativas, sem duplicidade: um alerta por demanda e tipo, até ser reconhecido ou resolvido.</p></div><span class="sp"></span>${can('settings')?`<button class="btn" data-act="go" data-v="config">${ic('sliders')}Regras de alerta</button>`:''}</div>
  <div class="row" style="margin-bottom:14px"><div class="seg" role="group" aria-label="Situação do alerta"><button aria-pressed="${UI.alertTab==='abertas'}" data-act="alert-tab" data-t="abertas">Abertos (${ab.length})</button><button aria-pressed="${UI.alertTab==='reconhecidos'}" data-act="alert-tab" data-t="reconhecidos">Reconhecidos (${ac.length})</button></div>
  <label class="fld" style="width:210px"><span class="sr">Tipo de alerta</span><select data-af="type" aria-label="Tipo de alerta"><option value="">Todos os tipos</option>${Object.entries(ALERT_T).map(([k,v])=>`<option value="${k}" ${f.type===k?'selected':''}>${v.l}</option>`).join('')}</select></label>
  <label class="fld" style="width:230px"><span class="sr">Setor</span><select data-af="setor" aria-label="Setor"><option value="">Todos os setores</option>${SETORES.map(s=>`<option ${f.setor===s?'selected':''}>${esc(s)}</option>`).join('')}</select></label></div>
  ${!can('ack')?`<div class="notice" style="margin-bottom:12px">${ic('lock')}Seu perfil acompanha os alertas, mas não pode reconhecê-los.</div>`:''}
  ${show.length?show.map(a=>{const T=ALERT_T[a.type];const k=a.st;return`<div class="alert-row sev-${T.sev} ${k.ack?'acked':''}"><span class="alert-ic" style="background:${sevC[T.sev].split(';')[0]};${sevC[T.sev].split(';')[1]}">${ic(T.i)}</span>
  <div><div class="row small" style="gap:8px"><b>${T.l}</b><span class="muted">${a.d.id} · ${esc(a.d.setor)} · gerado ${ago(k.at)} (${fmtMs(k.at)})</span></div><button class="link" data-act="open" data-id="${a.d.id}" style="font-size:15px;margin-top:2px">${esc(a.d.titulo)}</button><div class="row small" style="margin-top:5px;gap:8px">${badgeCls(classify(a.d))}${prioBadge(a.d.prio)}<span class="muted">${prazoLabel(a.d)}</span></div></div>
  <div>${k.ack?`<div class="small muted" style="text-align:right">${ic('checkc')} Reconhecido por <b>${esc(k.ack.user)}</b><br>em ${fmtMs(k.ack.at)}</div>`:can('ack')?`<button class="btn" data-act="ack" data-key="${esc(a.key)}">${ic('check')}Reconhecer</button>`:''}</div></div>`}).join(''):`<div class="card empty"><b>${UI.alertTab==='abertas'?'Nenhum alerta aberto':'Nenhum alerta reconhecido'}</b>${UI.alertTab==='abertas'?'Quando uma demanda ficar urgente, atrasar ou vencer, o alerta aparece aqui.':'Os alertas reconhecidos aparecem aqui com usuário e horário.'}</div>`}`}

/* ---------- relatórios ---------- */
function repList(){const r=UI.rep;return vis().filter(d=>{const c=classify(d);
  if(r.setor&&d.setor!==r.setor)return false;if(r.resp&&d.resp!==r.resp)return false;if(r.prio&&d.prio!==r.prio)return false;if(r.status&&d.status!==r.status)return false;if(r.cls&&c!==r.cls)return false;
  if(d.div==='RESTRITA'&&S.session.role!=='admin')return false;
  if(r.from&&d.entrada<r.from&&!(d.conclusao&&d.conclusao>=r.from))return false;if(r.to&&d.entrada>r.to)return false;return true})}
function vRelatorios(){
  const t=today();if(!UI.rep.from){UI.rep.from=addDays(t,-60);UI.rep.to=t}
  const r=UI.rep,list=repList(),ind=indicators(list,r.from,r.to);
  const sel=(k,lab,opts)=>`<label class="fld">${lab}<select data-rf="${k}"><option value="">Todos</option>${opts.map(o=>{const[v,l]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}" ${r[k]===v?'selected':''}>${esc(l)}</option>`}).join('')}</select></label>`;
  const resps=[...new Set(vis().map(d=>d.resp))].sort();
  const bySet=SETORES.map(s=>{const l=list.filter(d=>d.setor===s);const i=indicators(l,r.from,r.to);return[s,i.recebidas,i.concluidas,i.backlog,i.atrasadas]}).filter(x=>x[1]+x[2]+x[3]>0);
  const ex=can('export');
  return`<div class="pagehead"><div><h1>Relatórios</h1><p>Indicadores e lista conforme os filtros. A exportação respeita o seu perfil e fica registrada na auditoria.</p></div><span class="sp"></span><div class="row">
   <button class="btn" data-act="dict">${ic('info')}Dicionário de indicadores</button>
   <button class="btn" data-act="export" data-fmt="csv" ${ex?'':'disabled title="Seu perfil não pode exportar"'}>${ic('download')}CSV</button><button class="btn" data-act="export" data-fmt="xlsx" ${ex?'':'disabled'}>${ic('download')}XLSX</button><button class="btn" data-act="export" data-fmt="pdf" ${ex?'':'disabled'}>${ic('download')}PDF</button></div></div>
  ${!ex?`<div class="notice" style="margin-bottom:12px">${ic('lock')}Seu perfil consulta os relatórios em modo leitura, sem exportação.</div>`:''}
  <div class="card no-print" style="margin-bottom:14px"><div class="grid" style="grid-template-columns:repeat(8,1fr);gap:10px;align-items:end">
   <label class="fld">Entrada de<input type="date" data-rf="from" value="${r.from}"></label><label class="fld">até<input type="date" data-rf="to" value="${r.to}"></label>
   ${sel('setor','Setor',SETORES)}${sel('resp','Responsável',resps)}${sel('prio','Prioridade',[...PRIOS].reverse())}${sel('status','Status',STATUS)}${sel('cls','Situação do prazo',Object.entries(CLS).map(([k,v])=>[k,v.l]))}<button class="btn" data-act="rep-clear">Limpar</button></div></div>
  <div class="kpis" style="grid-template-columns:repeat(4,1fr)">${[['Recebidas',ind.recebidas,'no período'],['Concluídas',ind.concluidas,'no período'],['Backlog',ind.backlog,'não concluídas'],['Atrasadas',ind.atrasadas,'prazo vencido e não concluídas','k-bad','alert'],['Taxa de conclusão',pcf(ind.taxaConclusao),'concluídas ÷ recebidas'],['Taxa de atraso',pcf(ind.taxaAtraso),`${ind.atrasadas} de ${list.filter(d=>isOpen(d)&&d.prazo).length} abertas com prazo`,'k-bad'],['Cumprimento de prazo',pcf(ind.cumprimento),'concluídas até o prazo'],['Tempo médio',ind.tempoMedio==null?'—':String(ind.tempoMedio).replace('.',',')+' d','entrada até conclusão']].map((x,i)=>{const k=['rec','conc','backlog','atr'][i];const inner=`<span class="l">${x[4]?ic(x[4]):''}${x[0]}</span><span class="v" style="font-size:34px">${x[1]}</span><span class="s">${x[2]}${k?' · ver demandas':''}</span>`;return k?`<button class="kpi ${x[3]||''}" data-act="rep-go" data-k="${k}" aria-label="${x[0]}: ${x[1]}. Ver as demandas">${inner}</button>`:`<div class="kpi ${x[3]||''}" style="cursor:default">${inner}</div>`}).join('')}</div>
  <div class="grid g-12"><section class="card"><h3>Por setor</h3><table class="tbl-mini"><thead><tr><th>Setor</th><th class="r">Receb.</th><th class="r">Concl.</th><th class="r">Abertas</th><th class="r">Atras.</th></tr></thead><tbody>${bySet.map(x=>`<tr><td>${esc(x[0])}</td><td class="r">${x[1]}</td><td class="r">${x[2]}</td><td class="r">${x[3]}</td><td class="r">${x[4]}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Sem dados para os filtros.</td></tr>'}</tbody></table></section>
  <section><div class="tbl-wrap"><table class="t"><thead><tr><th>ID</th><th>Demanda</th><th>Setor</th><th>Entrada</th><th>Prazo</th><th>Situação</th><th>Prioridade</th><th>Status</th></tr></thead><tbody>${list.slice(0,40).map(d=>`<tr><td class="id">${d.id}</td><td><span class="tt">${esc(d.titulo)}</span></td><td>${esc(d.setor)}</td><td class="num">${fmtD(d.entrada)}</td><td class="num">${fmtD(d.prazo)}</td><td>${badgeCls(classify(d))}</td><td>${prioBadge(d.prio)}</td><td>${stBadge(d.status)}</td></tr>`).join('')||'<tr><td colspan="8"><div class="empty"><b>Nenhuma demanda no período</b>Amplie o período ou limpe os filtros.</div></td></tr>'}</tbody></table></div><div class="pager"><span>${list.length} ${plural(list.length,'registro','registros')}${S.session.role!=='admin'?' · demandas restritas não entram em relatórios':''}</span></div></section></div>`}
function doExport(fmt){
  if(!can('export'))return;const list=repList();
  if(fmt==='csv'){const head=['ID','Título','Setor','Responsável','Entrada','Prazo','Prioridade','Status','Situação do prazo','Divulgação'];
    const q=v=>`"${String(v??'').replace(/"/g,'""')}"`;const rows=list.map(d=>[d.id,d.titulo,d.setor,d.resp,fmtD(d.entrada),fmtD(d.prazo),d.prio,d.status,CLS[classify(d)].l,d.div||'(vazio)'].map(q).join(';'));
    const blob=new Blob(['﻿'+[head.map(q).join(';'),...rows].join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`pigd-demandas-${today()}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    toast(`CSV gerado com ${list.length} registros.`)}
  else if(fmt==='pdf'){toast('Abrindo a impressão. Escolha “Salvar como PDF”.','ok');setTimeout(()=>window.print(),400)}
  else toast('XLSX é simulado neste protótipo. No sistema real, o arquivo seria gerado pelo backend.','wr',5200);
  audit('Exportação','Relatório',`${fmt.toUpperCase()} com ${list.length} registros.`);save()}
function openDict(){
  const rows=[['Backlog','Quantidade de demandas não concluídas.','Demandas suspensas entram no backlog. Validar com a gestão.'],['Demandas recebidas','Demandas cuja data de entrada pertence ao período.',''],['Taxa de conclusão','Concluídas no período ÷ recebidas no período × 100.','Pode passar de 100% quando se conclui mais do que se recebe.'],['Taxa de atraso','No PRD: atrasadas ÷ vencidas e não concluídas × 100.','Atenção: pela definição literal, numerador e denominador são o mesmo conjunto (sempre 100%). O protótipo usa atrasadas ÷ abertas com prazo definido. Decisão pendente.'],['Cumprimento de prazo','Concluídas até o prazo ÷ concluídas com prazo definido × 100.',''],['Tempo médio de atendimento','Média entre entrada e conclusão, em dias corridos, das concluídas.','']];
  $('#modal-root').innerHTML=`<div class="scrim center" data-scrim="1" data-act="close-modal"><div class="modal wide" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="dh"><h2 id="mt">Dicionário de indicadores</h2><span class="sp"></span><button class="btn btn-sm btn-ico" data-act="close-modal" aria-label="Fechar">${ic('x')}</button></div><p class="muted">Definições do PRD (seção 5.4). Os denominadores precisam de aprovação formal da gestão.</p>
  <table class="tbl-mini"><thead><tr><th>Indicador</th><th>Definição</th><th>Ponto a validar</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="muted">${r[2]||'—'}</td></tr>`).join('')}</tbody></table></div></div>`;focusModal()}
