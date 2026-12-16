/* =====================================================================
   Telão institucional + eventos + inicialização
   ===================================================================== */
const TV_KEYS=['atrasadas','prioridades','vencimentos','indicadores'];
const TV_NAMES=['Atrasadas','Prioridades','Vencimentos','Indicadores'];
const tv={open:false,i:0,t0:0,paused:false,fast:false,alertUntil:0,altIdx:0,recon:false,timer:null,fs:false};
const tvList=()=>S.demands.filter(d=>d.div==='INSTITUCIONAL');
const tvLate=()=>tvList().filter(d=>isOpen(d)&&classify(d)==='atrasada').sort((a,b)=>daysTo(a)-daysTo(b));
const tvLatePages=()=>Math.max(1,Math.ceil(tvLate().length/3));
const tvLateRows=(late,pg)=>{const n=Math.max(1,Math.ceil(late.length/3));return late.slice(pg*3,pg*3+3).map(d=>tvRow(d,tvTag('atrasada',tvDias(d)))).join('')+(n>1?`<div style="font-size:28px;color:#8CA3BA;margin-top:10px">Mostrando ${pg*3+1}–${Math.min(late.length,pg*3+3)} de ${late.length} em atraso · tela ${pg+1}/${n}</div>`:'')};
const tvDur1=i=>(tv.fast?4:S.settings.dur[TV_KEYS[i]])*1000;
const tvDur=i=>tvDur1(i)*(i===0?tvLatePages():1);
function tvRow(d,tag,extra=''){const c=classify(d);const resp=S.settings.showResp?` · ${esc(d.resp)}`:'';
  return`<div class="tv-row l-${c}"><div><div class="t">${esc(d.titulo)}</div><div class="s">${esc(d.setor)}${resp}${extra}</div></div>${tag}</div>`}
const tvTag=(c,txt)=>`<span class="tv-tag c-${c}">${ic(CLS[c].i)}${txt}</span>`;
const tvDias=(d,s)=>{const k=daysTo(d);return k<0?(s?`${-k} d de atraso`:`${-k} ${plural(-k,'dia','dias')} de atraso`):k===0?'Vence hoje':(s?`em ${k} d`:`em ${k} ${plural(k,'dia','dias')}`)};
const tvMore=(n,m)=>n>m?`<div style="font-size:28px;color:#8CA3BA;margin-top:10px">+ ${n-m} ${plural(n-m,'outra demanda','outras demandas')}</div>`:'';
function tvScreen(i){
  const t=today(),L=tvList(),open=L.filter(isOpen);
  if(i===0){const late=open.filter(d=>classify(d)==='atrasada').sort((a,b)=>daysTo(a)-daysTo(b));
    return`<h1 class="tv-title">Atrasadas</h1><p class="tv-sub">Demandas institucionais com prazo vencido</p>${late.length?`<div style="display:grid;grid-template-columns:520px 1fr;gap:56px;align-items:start"><div><div class="tv-big" style="color:#FF8A7A">${late.length}</div><div style="font-size:36px;color:#8CA3BA;margin-top:22px">${plural(late.length,'demanda em atraso','demandas em atraso')}<br>de ${open.length} em acompanhamento</div></div><div id="tv-late">${tvLateRows(late,0)}</div></div>`:`<div class="tv-empty">${ic('checkc')}Nenhuma demanda em atraso</div>`}`}
  if(i===1){const col=(p,col)=>{const l=open.filter(d=>d.prio===p).sort((a,b)=>(daysTo(a)??999)-(daysTo(b)??999));return`<div class="tv-col"><h3>${ic(p==='Urgente'?'chevsu':'chevu')}${p} <span style="color:#8CA3BA;font-size:44px">${l.length}</span></h3>${l.slice(0,3).map(d=>{const c=classify(d);return tvRow(d,tvTag(c,d.prazo?tvDias(d,1):'Sem prazo'))}).join('')||'<div class="tv-empty" style="font-size:44px;padding:20px 0">Nenhuma em aberto</div>'}${tvMore(l.length,3)}</div>`};
    return`<h1 class="tv-title">Prioridades</h1><p class="tv-sub">Demandas urgentes e de prioridade alta em aberto</p><div class="tv-cols">${col('Urgente')}${col('Alta')}</div>`}
  if(i===2){const hoje=open.filter(d=>classify(d)==='hoje'),prox=open.filter(d=>d.prazo&&diff(d.prazo,t)>=1&&diff(d.prazo,t)<=7).sort((a,b)=>a.prazo<b.prazo?-1:1);
    return`<h1 class="tv-title">Vencimentos</h1><p class="tv-sub">O que vence hoje e nos próximos sete dias</p><div class="tv-cols"><div class="tv-col"><h3>${ic('target')}Hoje <span style="color:#8CA3BA;font-size:44px">${hoje.length}</span></h3>${hoje.slice(0,3).map(d=>tvRow(d,tvTag('hoje','Vence hoje'))).join('')||'<div class="tv-empty" style="font-size:44px;padding:20px 0">Nada vence hoje</div>'}${tvMore(hoje.length,3)}</div>
    <div class="tv-col"><h3>${ic('clock')}Próximos 7 dias <span style="color:#8CA3BA;font-size:44px">${prox.length}</span></h3>${prox.slice(0,3).map(d=>tvRow(d,tvTag(classify(d),`${wd(d.prazo)} ${fmtDM(d.prazo)}`))).join('')||'<div class="tv-empty" style="font-size:44px;padding:20px 0">Sem vencimentos</div>'}${tvMore(prox.length,3)}</div></div>`}
  const ind=indicators(L,addDays(t,-30),t),wk=weekly(L);
  return`<h1 class="tv-title" style="font-size:80px">Indicadores</h1><p class="tv-sub" style="margin-bottom:24px">Resumo institucional dos últimos 30 dias</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:24px;margin-bottom:26px">${[['Em acompanhamento',ind.backlog,'#EAF1F7'],['Concluídas',ind.concluidas,'#9ADBB5'],['Atrasadas',ind.atrasadas,'#FF8A7A'],['Cumprimento de prazo',pcf(ind.cumprimento),'#EAF1F7']].map(x=>`<div class="tv-tile"><b style="color:${x[2]}">${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>
  <div class="row" style="gap:36px;font-size:28px;color:#C3D2E0;margin-bottom:4px"><span><i style="display:inline-block;width:34px;height:5px;background:#2AA0B8;border-radius:3px;vertical-align:middle;margin-right:10px"></i>Recebidas por semana</span><span><i style="display:inline-block;width:34px;height:5px;background:#CC8218;border-radius:3px;vertical-align:middle;margin-right:10px"></i>Concluídas por semana</span></div>
  ${lineChart('tv-wk',wk,{w:1752,h:390,r:8,sw:4,fs:24,ml:50,mr:190,mb:44,c1:'#2AA0B8',c2:'#CC8218',grid:'#1F3750',txt:'#9FB3C6',ring:'#0B1827',ink:'#EAF1F7',hover:false,label:'Recebidas e concluídas por semana'})}`}
function tvStage(i,o){
  const live=!!o.live;const last=S.runs[0];const p=new Date();
  const dt=new Intl.DateTimeFormat('pt-BR',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'}).format(p);const hm=spNow().time;
  return`<div class="tv-stage" ${live?'id="tvs"':''}><div class="tv-head"><div class="tv-brand">PIGD<small>Painel Inteligente de Gestão de Demandas</small></div><span class="sp"></span><div class="tv-clock"><b class="tv-time">${hm}</b><span class="tv-date">${dt}</span></div></div>
  <div class="tv-body" ${live?'id="tvb"':''}>${tvScreen(i)}</div>
  <div class="tv-foot"><div class="tv-prog">${TV_NAMES.map((n,k)=>`<div class="${k<i?'done':''}" title="${n}"><i ${k===i&&!live?'style="width:55%"':''}></i></div>`).join('')}</div><span>${TV_NAMES[i]}</span><span class="tv-conn"><span class="dot ${tv.recon&&live?'warn':''}"></span><span class="tv-connt">${tv.recon&&live?'Reconectando…':'Atualizado às '+(last?fmtHM(last.at):hm)}</span></span></div>
  ${live?'<div id="tvban"></div><div id="tvrec"></div>':''}</div>`}
function tvFsBlocked(){tv.fs=false;toast('Este ambiente bloqueia a tela cheia (comum em prévias embutidas). Use “Nova aba” ou abra o arquivo direto no navegador e tente de novo. Também funciona F11.','wr',9000)}
function tvFullscreen(){
  const d=document,el=d.documentElement;
  if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d);return}
  const rq=el.requestFullscreen||el.webkitRequestFullscreen;
  if(!rq||(d.fullscreenEnabled===false)){tvFsBlocked();return}
  try{const r=rq.call(el);if(r&&r.then)r.then(()=>{tv.fs=true}).catch(tvFsBlocked);else tv.fs=true}catch(e){tvFsBlocked()}}
function tvNewTab(){const u=location.href.split('#')[0]+'#telao';const w=window.open(u,'_blank');if(!w)toast('O navegador bloqueou a nova aba. Libere pop-ups para este arquivo.','wr')}
function tvOpen(){
  if(tv.open)return;tv.open=true;tv.i=0;tv.t0=performance.now();tv.paused=false;tv.alertUntil=0;tv.recon=false;
  const el=$('#tv');el.hidden=false;el.classList.remove('idle');tvDraw();
  el.insertAdjacentHTML('beforeend',`<div class="tv-ctl" role="toolbar" aria-label="Controles do telão"><button class="btn" data-act="tv-prev" aria-label="Tela anterior">${ic('chevl')}</button><button class="btn" data-act="tv-pause" aria-pressed="false" id="tvpause">${ic('pause')}Pausar</button><button class="btn" data-act="tv-next" aria-label="Próxima tela">${ic('chevr')}</button>
  <button class="btn" data-act="tv-audio" id="tvaudio" aria-pressed="${audioOn}">${ic(audioOn?'vol':'mute')}${audioOn?'Som ativado':'Ativar som'}</button><button class="btn" data-act="tv-fast" aria-pressed="false">Demo rápida</button><button class="btn" data-act="tv-alert">${ic('bell')}Simular alerta</button><button class="btn" data-act="tv-recon">${ic('wifi')}Simular queda</button><button class="btn" data-act="tv-fs">${ic('max')}Tela cheia</button><button class="btn" data-act="tv-tab">Nova aba</button><button class="btn" data-act="tv-close">${ic('x')}Fechar</button></div>`);
  tvFit();addEventListener('resize',tvFit);tv.timer=setInterval(tvTick,200);tvIdle();
  try{const d=document,rq=d.documentElement.requestFullscreen||d.documentElement.webkitRequestFullscreen;if(rq&&d.fullscreenEnabled!==false){const r=rq.call(d.documentElement);if(r&&r.then)r.then(()=>{tv.fs=true}).catch(()=>{})}}catch(e){}}
function tvClose(){if(!tv.open)return;tv.open=false;tv.alarmOn=false;tv.alertUntil=0;tv.rotAt=0;tv.round=null;tv.take=null;tv.nextRound=0;clearInterval(tv.timer);removeEventListener('resize',tvFit);const el=$('#tv');el.hidden=true;el.innerHTML='';
  if(document.fullscreenElement){try{document.exitFullscreen()}catch(e){}}tv.fs=false;if(location.hash==='#telao')history.replaceState(null,'',location.pathname+location.search)}
function tvDraw(){const el=$('#tv');const ctl=$('.tv-ctl',el);const ctlHtml=ctl?ctl.outerHTML:'';el.innerHTML=tvStage(tv.i,{live:true})+ctlHtml;tvFit();tvBanner()}
function tvFit(){const st=$('#tvs');if(!st)return;const s=Math.min(innerWidth/1920,innerHeight/1080);st.style.transform=`translate(${(innerWidth-1920*s)/2}px,${(innerHeight-1080*s)/2}px) scale(${s})`}
function tvGo(n){tv.i=(n+4)%4;tv.t0=performance.now();tvDraw()}
function tvTick(){
  if(!tv.open)return;const now=performance.now();const sp=spNow();
  const tm=$('.tv-time');if(tm&&tm.textContent!==sp.time)tm.textContent=sp.time;
  if(A().on&&A().tv){tvAlarm();if(tv.round)tv.t0+=200}else if(tv.alertUntil){if(Date.now()>tv.alertUntil){tv.alertUntil=0;tvBanner()}else{tv.t0+=200}}
  if(tv.paused){tv.t0+=200;return}
  const dur=tvDur(tv.i),el=now-tv.t0;
  if(tv.i===0){const late=tvLate(),n=Math.ceil(late.length/3);if(n>1){const pg=Math.min(n-1,Math.floor(el/tvDur1(0))),box=$('#tv-late');if(box&&box.dataset.pg!==String(pg)){box.dataset.pg=String(pg);box.innerHTML=tvLateRows(late,pg)}}}const bar=$$('.tv-prog div')[tv.i];if(bar){const i=$('i',bar);if(i)i.style.width=Math.min(100,el/dur*100)+'%'}
  if(el>=dur)tvGo(tv.i+1)}
let tvIdleT=null;
function tvIdle(){const el=$('#tv');if(!el)return;el.classList.remove('idle');clearTimeout(tvIdleT);tvIdleT=setTimeout(()=>el.classList.add('idle'),3200)}
function tvBanner(){const b=$('#tvban');if(!b)return;
  if(tv.take){b.innerHTML=tvTakeHtml();const r0=$('#tvrec');if(r0)r0.innerHTML=tv.recon?`<div class="tv-recon">${ic('wifi')}Reconectando ao servidor…</div>`:'';return}
  if(tv.alertUntil&&tv.alertDemand){const d=tv.alertDemand;const late=classify(d)==='atrasada';b.innerHTML=`<div class="tv-banner${tv.alarmOn?' cont':''}" ${tv.alarmOn?'':'role="alert"'}>${ic('alert')}<div>${late?'Alerta: demanda em atraso':'Alerta: demanda urgente'}<small>${esc(d.titulo)} · ${esc(d.setor)} · ${prazoLabel(d)}</small></div></div>`}else b.innerHTML='';
  const r=$('#tvrec');if(r)r.innerHTML=tv.recon?`<div class="tv-recon">${ic('wifi')}Reconectando ao servidor…</div>`:''}
function tvAlert(){
  if(A().on&&A().tv){if(!tvAlarmList().length){toast('Não há demanda institucional em alerta para exibir.','wr');return}tv.round=null;tv.take=null;tv.nextRound=0;return}
  const c=tvList().filter(d=>isOpen(d)&&(classify(d)==='atrasada'||d.prio==='Urgente'));if(!c.length){toast('Não há demanda institucional urgente ou atrasada para alertar.','wr');return}
  tv.alertDemand=c[tv.altIdx++%c.length];tv.alertUntil=Date.now()+10000;tvBanner();const played=beep('chime');
  if(!played)toast(!audioOn?'Alerta apenas visual: ative o som no telão para ouvir o aviso.':inQuiet()?'Fora do horário de som configurado: alerta apenas visual.':'Som desativado nas configurações: alerta apenas visual.','wr',4500)}
function tvRecon(){if(tv.recon)return;tv.recon=true;tvBanner();$$('.tv-connt').forEach(e=>e.textContent='Reconectando…');$$('.tv-conn .dot').forEach(e=>e.classList.add('warn'));
  setTimeout(()=>{tv.recon=false;if(tv.open){tvDraw();toast('Telão reconectado e atualizado sem intervenção.')}},4500)}

/* ---------- eventos ---------- */
const ACT={
 go:el=>go(el.dataset.v),
 'ms-login':()=>msLogin(),
 login:el=>{S.session={role:el.dataset.role};UI.view='dashboard';audit('Acesso','Login','Entrada via Microsoft Entra ID (simulado).');save();render()},
 logout:()=>{if(MS.on){msLogout();return}audit('Acesso','Logout','Sessão encerrada.');S.session=null;save();render()},
 about:openAbout,dict:openDict,
 new:()=>openForm(),edit:el=>{closeModal();openForm(el.dataset.id)},open:el=>openDrawer(el.dataset.id),
 'close-modal':closeModal,conclude:el=>setStatus(el.dataset.id,true),reopen:el=>setStatus(el.dataset.id,false),
 kpi:el=>{const k=[{},{cls:'aberta'},{cls:'atrasada'},{prio:'Urgente',cls:'aberta'},{cls:'hoje'},{cls:'prox'}][+el.dataset.i];Object.assign(UI.f,{q:'',setor:'',resp:'',status:'',prio:'',cls:'',div:'',dia:'',rep:'',alerta:'',dtA:'',dtB:''});go('demandas',k)},
 'kpi-go':el=>{Object.assign(UI.f,{q:'',setor:'',resp:'',status:'',prio:'',cls:'',div:'',dia:'',rep:'',alerta:'',dtA:'',dtB:''});go('demandas',el.dataset.dia?{dia:el.dataset.dia}:{cls:el.dataset.cls})},
 sort:el=>{const k=el.dataset.k;UI.sort=UI.sort.k===k?{k,dir:-UI.sort.dir}:{k,dir:1};refreshList()},
 page:el=>{UI.page+=+el.dataset.d;refreshList()},
 'clear-f':()=>{Object.assign(UI.f,{q:'',setor:'',resp:'',status:'',prio:'',cls:'',div:'',dia:'',rep:'',alerta:'',dtA:'',dtB:''});UI.page=1;render()},
 'clear-dia':()=>{UI.f.dia='';render()},
 'alert-tab':el=>{UI.alertTab=el.dataset.t;render()},
 ack:el=>{const a=S.alerts[el.dataset.key];if(a&&can('ack')){a.ack={user:me().user,at:Date.now()};audit('Alerta reconhecido',el.dataset.key.split('|')[0],ALERT_T[el.dataset.key.split('|')[1]].l);save();render();toast('Alerta reconhecido. Usuário e horário foram registrados.')}},
 'rep-clear':()=>{UI.rep={from:addDays(today(),-60),to:today(),setor:'',resp:'',prio:'',status:'',cls:''};render()},
 export:el=>doExport(el.dataset.fmt),
 'rep-go':el=>{Object.assign(UI.f,{q:'',setor:'',resp:'',status:'',prio:'',cls:'',div:'',dia:'',rep:el.dataset.k});UI.sort={k:'prazo',dir:1};go('demandas')},
 'clear-dt':()=>{UI.f.dtA='';UI.f.dtB='';UI.page=1;render()},
 'ms-clear':el=>{const k=el.dataset.k;UI.f[k]=[];UI.page=1;render();const d=document.querySelector(`.msel[data-msel=${k}]`);if(d)d.open=true},
 'clear-rep':()=>{UI.f.rep='';render()},
 'clear-alerta':()=>{UI.f.alerta='';render()},
 'alarm-demandas':el=>{Object.assign(UI.f,{q:'',setor:'',resp:'',status:'',prio:'',cls:'',div:'',dia:'',rep:'',alerta:el.dataset.t});UI.sort={k:'prazo',dir:1};UI.page=1;go('demandas')},
 'bar-go':el=>{Object.assign(UI.f,{q:'',setor:el.dataset.setor||'',resp:'',status:'',prio:'',cls:el.dataset.cls||'aberta',div:'',dia:'',rep:'',alerta:'',dtA:'',dtB:''});UI.sort={k:'prazo',dir:1};go('demandas')},
 'chart-table':el=>{UI.chartTable[el.dataset.id]=!UI.chartTable[el.dataset.id];render()},
 'integ-run':runSync,
 'div-keep':el=>{const x=S.diverg[+el.dataset.i];x.estado='Mantida no PIGD';audit('Divergência',x.id,'Mantida no PIGD após análise.');save();render();toast('Registro mantido na base.')},
 'div-arch':el=>{const x=S.diverg[+el.dataset.i];x.estado='Encerrada';const d=S.demands.find(y=>y.id===x.id);if(d){d.status='Concluída';d.conclusao=today();addHist(d,'concl','Encerrada após análise de divergência com a planilha.')}syncAlertState(false);audit('Divergência',x.id,'Marcada como encerrada após análise.');save();render();toast('Divergência resolvida. A demanda foi marcada como concluída.')},
 'cfg-tab':el=>{UI.cfgTab=el.dataset.t;render();if(UI.cfgTab==='prazos')simShow(3)},
 sim:el=>simShow(+el.dataset.n),
 'alarm-go':()=>{UI.alertTab='abertas';go('alertas')},'alarm-sound':()=>{if(unlockAudio()){AL.last=0;AL.sig='';alarmTick()}else toast('Este navegador bloqueou o áudio.','er')},'alarm-snooze':()=>{if(Date.now()<AL.snooze){AL.snooze=0;AL.last=0;AL.sig='';alarmTick();toast('Som reativado.')}else{AL.snooze=Date.now()+10*6e4;AL.sig='';alarmTick();toast('Som silenciado por 10 minutos. O alerta continua piscando até alguém dar ciência.','wr',5200)}},
 'snd-test':()=>{if(!unlockAudio()){toast('Este navegador bloqueou o áudio.','er');return}beep('chime',true);toast('Som de teste reproduzido no volume configurado.')},
 'reset-demo':()=>{if(confirm('Restaurar todos os dados de demonstração? As alterações feitas neste navegador serão perdidas.')){const role=S.session.role;S=seed();S.session={role};save();UI.f={q:'',setor:'',resp:'',status:'',prio:'',cls:'',div:'',dia:'',rep:'',alerta:'',dtA:'',dtB:''};render();toast('Dados de demonstração restaurados.')}},
 'open-tv':()=>tvOpen(),'prev-tab':el=>{UI.tvPrev=+el.dataset.i;render()},
 'tv-prev':()=>tvGo(tv.i-1),'tv-next':()=>tvGo(tv.i+1),
 'tv-pause':el=>{tv.paused=!tv.paused;el.setAttribute('aria-pressed',tv.paused);el.innerHTML=ic(tv.paused?'play':'pause')+(tv.paused?'Retomar':'Pausar')},
 'tv-audio':el=>{if(unlockAudio()){el.setAttribute('aria-pressed','true');el.innerHTML=ic('vol')+'Som ativado';beep('norm',true)}},
 'tv-fast':el=>{tv.fast=!tv.fast;el.setAttribute('aria-pressed',tv.fast);tv.t0=performance.now()},
 'tv-alert':tvAlert,'tv-recon':tvRecon,
 'tv-fs':tvFullscreen,'tv-tab':tvNewTab,
 'tv-close':tvClose};
document.addEventListener('click',e=>{hideTip();const el=e.target.closest('[data-act]');if(!el)return;if(el.dataset.scrim&&e.target!==el)return;const f=ACT[el.dataset.act];if(f){f(el,e)}});
document.addEventListener('click',e=>{document.querySelectorAll('.msel[open]').forEach(d=>{if(!d.contains(e.target))d.open=false})});
document.addEventListener('submit',e=>{if(e.target.id==='dform'){e.preventDefault();submitForm(e.target)}});
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.f!==undefined){UI.f[t.dataset.f]=t.value;UI.page=1;refreshList()}
  else if(t.dataset.cfg==='volume'){$('#vol-v').textContent=t.value+'%'}
  else if(t.id==='sim-days'){simShow(+t.value||0)}});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.act==='switch-role'){S.session.role=t.value;audit('Acesso','Troca de perfil','Visualização como '+ROLES[t.value].label+' (demonstração).');save();render();toast(`Agora você vê o PIGD como ${ROLES[t.value].label}.`)}
  else if(t.dataset.ms!==undefined){const k=t.dataset.ms;const sel=[].concat(UI.f[k]||[]);const i=sel.indexOf(t.value);if(t.checked&&i<0)sel.push(t.value);if(!t.checked&&i>=0)sel.splice(i,1);UI.f[k]=sel;UI.page=1;const d=t.closest('.msel'),opts=[...d.querySelectorAll('input')].map(x=>[x.value,x.parentNode.textContent.trim()]);d.querySelector('.msel-lab').textContent=msSummary(k,opts,sel);refreshList()}
  else if(t.dataset.f==='dtModo'){UI.f.dtA='';UI.f.dtB='';UI.page=1;render()}
  else if(t.dataset.f==='dtCampo'){UI.page=1;render()}
  else if(t.dataset.af!==undefined){UI.alertF[t.dataset.af]=t.value;render()}
  else if(t.dataset.rf!==undefined){UI.rep[t.dataset.rf]=t.value;render()}
  else if('integSc' in t.dataset){UI.integ.scenario=t.value}
  else if('audit' in t.dataset){UI.auditF=t.value;render()}
  else if(t.dataset.cfg){const path=t.dataset.cfg;let v=t.type==='checkbox'?t.checked:t.type==='range'||t.type==='number'?+t.value:t.value;
    if(t.type==='number'&&path.startsWith('dur.'))v=Math.min(120,Math.max(5,v||15));if(path==='repeatMin')v=Math.min(240,Math.max(5,v||30));if(path==='alarm.everySec')v=Math.min(600,Math.max(10,v||30));if(path==='alarm.cardSec')v=Math.min(60,Math.max(3,v||8));if(path==='alarm.gapSec')v=Math.min(600,Math.max(5,v||45));
    setPath(S.settings,path,v);audit('Configuração',path,`Valor: ${v}`);save();
    if(path==='volume'&&unlockAudio())beep('norm',true);
    if(t.type==='checkbox'||t.dataset.cfg==='showResp'){render();if(UI.cfgTab==='prazos')simShow(3)}
    toast('Configuração salva e registrada na auditoria.')}});
document.addEventListener('mouseover',e=>{const el=e.target.closest('[data-tip]');if(el)showTip(el.dataset.tip,e.clientX,e.clientY)});
document.addEventListener('mousemove',e=>{const el=e.target.closest('[data-tip]');if(!el&&tipEl().style.display==='block')hideTip();if(el&&tipEl().style.display==='block')showTip(el.dataset.tip,e.clientX,e.clientY);if(tv.open)tvIdle()});
document.addEventListener('mouseout',e=>{if(e.target.closest('[data-tip]'))hideTip()});
document.addEventListener('keydown',e=>{
  if(tv.open){if(e.key==='ArrowRight')tvGo(tv.i+1);else if(e.key==='ArrowLeft')tvGo(tv.i-1);else if(e.key===' '){e.preventDefault();$('#tvpause')&&$('#tvpause').click()}else if(e.key==='Escape')tvClose();else if(e.key==='f'||e.key==='F')tvFullscreen();tvIdle();return}
  if(e.key==='Escape'&&$('#modal-root').firstChild)closeModal()});
document.addEventListener('fullscreenchange',()=>{tv.fs=!!document.fullscreenElement;tvFit()});
window.addEventListener('storage',e=>{if(MS.on||e.key!==KEY||!e.newValue)return;try{const n=JSON.parse(e.newValue);const sess=S.session;S=n;S.session=sess;if(tv.open){tvDraw()}else if(S.session)render()}catch(x){}});
window.addEventListener('hashchange',()=>{if(location.hash==='#telao'&&!tv.open&&(!MS.on||S.session))tvOpen()});

/* ---------- início ---------- */
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(!audioOn)unlockAudio()},{passive:true}));
S=MS.on?msEmptyState():load();
if(S.session&&!ROLES[S.session.role])S.session=null;
render();
if(MS.on)msStart();else if(location.hash==='#telao')tvOpen();
setInterval(()=>{if(S.session&&!tv.open&&!$('#modal-root').firstChild&&['dashboard','alertas','integracao'].includes(UI.view)&&document.visibilityState==='visible'&&!UI.integ.running){const chip=$('.sync-chip');if(chip){const l=S.runs[0];if(l&&l.status==='ok')chip.lastChild.textContent='Sincronizado '+ago(l.at)}}},30000);
setInterval(alarmTick,1000);alarmTick();
