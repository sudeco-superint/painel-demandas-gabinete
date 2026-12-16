/* ---------- alarme contínuo: pisca e toca enquanto houver alerta crítico sem ciência ---------- */
const AL_DEF={on:true,tv:true,everySec:30,cardSec:8,gapSec:45};
const A=()=>{const a=S.settings.alarm||(S.settings.alarm={});Object.keys(AL_DEF).forEach(k=>{if(a[k]===undefined)a[k]=AL_DEF[k]});return a};
const AL_TRI=c=>`<svg class="al-tri al-tri-${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.3 1.4 20.7h21.2z" stroke-linejoin="round"/><path class="ex" d="M12 9v5.2"/><circle class="ex" cx="12" cy="17.4" r=".6"/></svg>`;
const AL={last:0,snooze:0,sig:'',h:0};
/* todos os alertas abertos e sem ciência que esta pessoa pode ver (o mesmo número do menu Alertas) */
function alarmOpen(){if(!S.session)return[];
  return computeAlerts(vis()).filter(a=>!(S.alerts[a.key]&&S.alerts[a.key].ack))}
const alertIds=t=>new Set(alarmOpen().filter(a=>t==='todos'||a.type===t).map(a=>a.d.id));
function alarmTick(){
  const host=$('#alarm');if(!host)return;
  const list=A().on&&S.session&&!tv.open?alarmOpen():[];
  if(!list.length){if(host.innerHTML){host.innerHTML='';document.body.classList.remove('alarm-on')}AL.sig='';return}
  const cnt=t=>list.filter(a=>a.type===t).length;const atr=cnt('atrasada'),urg=cnt('urgente'),hj=cnt('hoje'),cr=cnt('critica');
  const muted=Date.now()<AL.snooze;const sig=[list.length,atr,urg,hj,cr,audioOn,muted].join('|');
  if(sig!==AL.sig){AL.sig=sig;document.body.classList.add('alarm-on');
    const n=list.length;const pill=(t,c,v,one,many)=>v?`<button class="al-pill ${c}" data-act="alarm-demandas" data-t="${t}" title="Ver as demandas">${v} ${plural(v,one,many)}</button>`:'';
    const parts=[pill('atrasada','al-red',atr,'atrasada','atrasadas'),pill('urgente','al-yel',urg,'urgente','urgentes'),pill('hoje','al-wht',hj,'vence hoje','vencem hoje'),pill('critica','al-out',cr,'prazo crítico','prazos críticos')].filter(Boolean);
    const snd=!audioOn?`<button class="btn btn-sm" data-act="alarm-sound">${ic('vol')}Ativar som</button>`
      :muted?`<span class="alarm-mute">Som silenciado até ${new Date(AL.snooze).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})}</span><button class="btn btn-sm" data-act="alarm-snooze" aria-pressed="true">${ic('vol')}Reativar o som</button>`
      :`<button class="btn btn-sm" data-act="alarm-snooze" aria-pressed="false">Silenciar o som por 10 min</button>`;
    host.innerHTML=`<div class="alarm-bar" role="alert">${AL_TRI('y')}<button class="al-count" data-act="alarm-demandas" data-t="todos" title="Ver as demandas em alerta"><b>${n} ${plural(n,'alerta aguardando ciência','alertas aguardando ciência')}</b></button><span class="al-parts">${parts.join('')}</span>${AL_TRI('r')}<span class="sp"></span>${snd}<button class="btn btn-sm go" data-act="alarm-go">Ver e dar ciência</button></div>`}
  const h=host.offsetHeight;if(h&&h!==AL.h){AL.h=h;document.body.style.setProperty('--alarm-h',h+'px')}
  if(audioOn&&!muted&&Date.now()-AL.last>=A().everySec*1000){if(beep('chime'))AL.last=Date.now()}}
/* telão: cada demanda em alerta toma a tela inteira, uma por vez, e depois as telas normais voltam */
const TK_ORD=['atrasada','urgente','hoje','critica'];
const TK_LBL={atrasada:'Demanda atrasada',urgente:'Prioridade urgente',hoje:'Vence hoje',critica:'Prazo crítico'};
function tvAlarmList(){ // uma entrada por demanda institucional; vale o tipo mais grave, com todos os motivos
  const m=new Map();
  computeAlerts(tvList()).forEach(a=>{const e=m.get(a.d.id)||{d:a.d,types:[]};e.types.push(a.type);m.set(a.d.id,e)});
  return[...m.values()].map(e=>{e.types.sort((x,y)=>TK_ORD.indexOf(x)-TK_ORD.indexOf(y));return e})
    .sort((x,y)=>TK_ORD.indexOf(x.types[0])-TK_ORD.indexOf(y.types[0])||(daysTo(x.d)??1e6)-(daysTo(y.d)??1e6))}
function tvTakeHtml(){const k=tv.take;if(!k)return'';const d=k.d,t=k.types[0];
  const sev=t==='atrasada'||t==='urgente'?'crit':t;const L=(d.titulo||'').length;const fs=L<55?112:L<100?92:74;
  return`<div class="tk tk-${sev}" role="alert"><i class="tk-stripe"></i><div class="tk-top"><span class="tk-chip tk-chip-${sev}">${ic('alert')}${k.types.map(x=>TK_LBL[x]).join(' · ')}</span><span class="sp"></span><span class="tk-count">Alerta ${k.i+1} de ${k.n}</span><img class="tk-logo" src="${LOGO}" alt="SUDECO"></div>
  <h2 class="tk-title" style="font-size:${fs}px">${esc(d.titulo)}</h2>
  <div class="tk-meta"><div><small>Prazo</small><b>${prazoLabel(d)}</b>${d.prazo?`<em>${fmtD(d.prazo)}</em>`:''}</div><div><small>Setor</small><b>${esc(d.setor)}</b></div><div><small>Prioridade</small><b>${esc(d.prio)}</b></div>${S.settings.showResp?`<div><small>Responsável</small><b>${esc(d.resp)}</b></div>`:''}<div><small>Código</small><b>${esc(d.id)}</b></div></div>
  <div class="tk-prog"><i></i></div></div>`}
function tvTakeShow(round,i){const e=round.items[i];tv.take={d:e.d,types:e.types,i,n:round.items.length};tvBanner();beep('chime')}
function tvAlarm(){
  const a=A(),t=Date.now();
  if(tv.round){const ms=Math.max(3,a.cardSec)*1000,idx=Math.floor((t-tv.round.t0)/ms);
    if(idx>=tv.round.items.length){tv.round=null;tv.take=null;tv.nextRound=t+Math.max(5,a.gapSec)*1000;tvBanner();return}
    if(idx!==tv.round.i){tv.round.i=idx;tvTakeShow(tv.round,idx)}
    const bar=$('.tk-prog i');if(bar)bar.style.width=Math.min(100,((t-tv.round.t0)%ms)/ms*100)+'%';return}
  if(t<(tv.nextRound||0))return;
  const L=tvAlarmList();if(!L.length){tv.nextRound=t+5000;return}
  const late=L.filter(e=>e.types.includes('atrasada')),rest=L.filter(e=>!e.types.includes('atrasada'));
  const off=rest.length?(tv.altIdx||0)%rest.length:0;const more=rest.slice(off).concat(rest.slice(0,off)).slice(0,Math.max(0,10-late.length));tv.altIdx=off+more.length;
  const items=late.concat(more); /* todas as atrasadas entram em toda rodada; as demais completam até 10 */
  tv.round={items,i:0,t0:t};tvTakeShow(tv.round,0)}
