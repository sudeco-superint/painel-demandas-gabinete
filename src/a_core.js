'use strict';
/* =====================================================================
   PIGD — Protótipo navegável (dados fictícios, tudo roda no navegador)
   ===================================================================== */
const TZ='America/Sao_Paulo';
const SETORES=['Gabinete','Planejamento e Orçamento','Tecnologia da Informação','Administração','Jurídico','Comunicação','Gestão de Pessoas','Fiscalização e Controle'];
const PRIOS=['Baixa','Média','Alta','Urgente'];
const STATUS=['Não iniciada','Em andamento','Aguardando terceiros','Suspensa','Concluída'];
const DIVS=['INSTITUCIONAL','SETORIAL','RESTRITA'];
const ST_GLYPH={'Não iniciada':'○','Em andamento':'◐','Aguardando terceiros':'◌','Suspensa':'‖','Concluída':'●'};

/* ---------- utilitários ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=(n,l=2)=>String(n).padStart(l,'0');
function spParts(ms){const p={};new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).forEach(x=>p[x.type]=x.value);return p}
function spNow(){const p=spParts(Date.now());return{date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`,sec:p.second}}
const today=()=>spNow().date;
const DU=iso=>{const[y,m,d]=iso.split('-').map(Number);return Date.UTC(y,m-1,d)};
const addDays=(iso,n)=>new Date(DU(iso)+n*864e5).toISOString().slice(0,10);
const diff=(a,b)=>Math.round((DU(a)-DU(b))/864e5);
const fmtD=iso=>iso?iso.split('-').reverse().join('/'):'—';
const fmtDM=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7):'';
const fmtMs=ms=>{const p=spParts(ms);return`${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`};
const fmtHM=ms=>{const p=spParts(ms);return`${p.hour}:${p.minute}`};
const msOf=(iso,h=9,m=0)=>DU(iso)+(h+3)*36e5+m*6e4;
const WD=['dom','seg','ter','qua','qui','sex','sáb'];
const wd=iso=>WD[new Date(DU(iso)).getUTCDay()];
function ago(ms){const m=Math.max(0,Math.round((Date.now()-ms)/6e4));if(m<1)return'agora';if(m<60)return`há ${m} min`;const h=Math.round(m/60);if(h<24)return`há ${h} h`;return`há ${Math.round(h/24)} d`}
const plural=(n,s,p)=>n===1?s:p;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function hash(s){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)}

/* ---------- ícones (traço) ---------- */
const IC={
check:'<path d="M20 6 9 17l-5-5"/>',
checkc:'<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
alert:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
alertc:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
minus:'<path d="M5 12h14"/>',
bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
users:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/>',
tv:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
refresh:'<path d="M21 12a9 9 0 0 1-15.5 6.2M3 12a9 9 0 0 1 15.5-6.2"/><path d="M21 3v6h-6M3 21v-6h6"/>',
download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
sliders:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
chart:'<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V7M17 16v-8"/>',
list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
home:'<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
plug:'<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a6 6 0 0 1-12 0V8z"/>',
x:'<path d="M18 6 6 18M6 6l12 12"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',chevr:'<path d="m9 18 6-6-6-6"/>',chevl:'<path d="m15 18-6-6 6-6"/>',chevd:'<path d="m6 9 6 6 6-6"/>',chevu:'<path d="m18 15-6-6-6 6"/>',
chevsu:'<path d="m17 11-5-5-5 5M17 18l-5-5-5 5"/>',
vol:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
mute:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m23 9-6 6M17 9l6 6"/>',
pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',play:'<path d="m6 3 14 9-14 9z"/>',
max:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
table:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
wifi:'<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01"/>',
file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
};
const ic=(n,cls='')=>`<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;

/* ---------- classificação de prazo (PRD 5.3) ---------- */
const CLS={
atrasada:{l:'Atrasada',i:'alert',bar:'#C8321F'},
hoje:{l:'Vence hoje',i:'target',bar:'#D4590C'},
critica:{l:'Crítica',i:'alertc',bar:'#C98A07'},
atencao:{l:'Atenção',i:'clock',bar:'#A39500'},
monitorar:{l:'Monitorar',i:'eye',bar:'#2A86BE'},
noprazo:{l:'No prazo',i:'check',bar:'#2E9157'},
concluida:{l:'Concluída',i:'checkc',bar:'#8693A1'},
sem:{l:'Sem prazo definido',i:'minus',bar:'#8F83B5'}};
function classOfDays(k){ // k = dias até o prazo (prazo - hoje)
  if(k<0)return'atrasada';if(k===0)return'hoje';if(k<=3)return'critica';if(k<=7)return'atencao';if(k<=15)return'monitorar';return'noprazo'}
function classify(d,t=today()){
  if(d.status==='Concluída')return'concluida';
  if(!d.prazo)return'sem';
  return classOfDays(diff(d.prazo,t))}
const daysTo=(d,t=today())=>d.prazo?diff(d.prazo,t):null;
const isOpen=d=>d.status!=='Concluída';
const badgeCls=(c,extra='')=>`<span class="bd c-${c}" ${extra}>${ic(CLS[c].i)}${CLS[c].l}</span>`;
function prazoLabel(d){const k=daysTo(d);if(d.status==='Concluída')return'Concluída';if(k===null)return'Sem prazo definido';if(k<0)return`Atrasada há ${-k} ${plural(-k,'dia','dias')}`;if(k===0)return'Vence hoje';return`Vence em ${k} ${plural(k,'dia','dias')}`}
const prioBadge=p=>`<span class="bd p-${p}">${ic(p==='Urgente'?'chevsu':p==='Alta'?'chevu':p==='Média'?'minus':'chevd')}${p}</span>`;
const divBadge=v=>DIVS.includes(v)?`<span class="bd d-${v}">${ic(v==='INSTITUCIONAL'?'eye':v==='SETORIAL'?'users':'lock')}${v[0]+v.slice(1).toLowerCase()}</span>`:`<span class="bd d-none">${ic('alert')}Não classificada</span>`;
const stBadge=s=>`<span class="st"><b aria-hidden="true">${ST_GLYPH[s]||'○'}</b>${esc(s)}</span>`;

/* ---------- perfis e permissões (PRD 3) ---------- */
const ROLES={
admin:{label:'Administrador',user:'Marina Albuquerque',setor:'Tecnologia da Informação',grupo:'PIGD-Administradores',desc:'Gerencia usuários, regras, integração, configurações e auditoria.',views:['dashboard','demandas','alertas','relatorios','integracao','telao','config','acesso']},
gestor:{label:'Gestor',user:'Carlos Menezes',setor:'Planejamento e Orçamento',grupo:'PIGD-Gestores',desc:'Acompanha indicadores e ajusta prioridades e prazos da sua unidade.',views:['dashboard','demandas','alertas','relatorios','integracao','telao']},
colab:{label:'Colaborador',user:'Beatriz Nogueira',setor:'Tecnologia da Informação',grupo:'PIGD-Colaboradores',desc:'Cria e atualiza demandas do próprio setor e registra andamento.',views:['dashboard','demandas','alertas']},
visual:{label:'Visualizador institucional',user:'Paulo Ribeiro',setor:'Gabinete',grupo:'PIGD-Visualizadores',desc:'Consulta o painel em modo leitura, sem editar nem ver dados restritos.',views:['dashboard','demandas','alertas','relatorios']}};
const me=()=>S.session.ms?Object.assign({},ROLES[S.session.role],S.session.ms,{views:ROLES[S.session.role].views.filter(v=>v!=='integracao')}):ROLES[S.session.role];
function can(a,d){const r=S.session.role;
  switch(a){
  case'create':return r!=='visual';
  case'edit':if(r==='admin')return true;if(r==='visual')return false;return !d||d.setor===me().setor;
  case'sync':return r==='admin'||r==='gestor';
  case'integ-admin':return r==='admin';
  case'ack':return r!=='visual';
  case'export':return r==='admin'||r==='gestor';
  case'export-csv':return r!=='colab';
  case'settings':return r==='admin';
  }return false}
function visibleTo(d){const r=S.session.role;if(r==='admin')return true;
  if(r==='visual')return d.div==='INSTITUCIONAL';
  return d.div==='INSTITUCIONAL'||d.setor===me().setor}
const vis=()=>S.demands.filter(visibleTo);

/* ---------- estado, persistência e semente ---------- */
const KEY='pigd.proto.v1';
let S;
function load(){try{const r=localStorage.getItem(KEY);if(r){const s=JSON.parse(r);if(s&&s.v===1)return s}}catch(e){}return seed()}
function save(){if(typeof MS!=='undefined'&&MS.on){msSaveLocal();if(S.session)msDirty();return}try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function audit(action,obj,detail){S.audit.unshift({at:Date.now(),user:S.session?me().user:'Sistema',role:S.session?me().label:'Sistema',action,obj,detail});S.audit=S.audit.slice(0,200)}
function addHist(d,type,text,user){d.hist.push({at:Date.now(),user:user||me().user,type,text})}
const nextId=()=>{const n=Math.max(0,...S.demands.map(d=>+d.id.split('-')[2]))+1;return`DEM-2026-${pad(n,4)}`};

const RESP_BY_SETOR={'Gabinete':['Ana Prado','Heitor Campos'],'Planejamento e Orçamento':['Carlos Menezes','Elisa Barros'],'Tecnologia da Informação':['Beatriz Nogueira','Diego Farias'],'Administração':['Fábio Lacerda','Gisele Moura'],'Jurídico':['Ingrid Salles','João Valadares'],'Comunicação':['Larissa Duarte','Mateus Rocha'],'Gestão de Pessoas':['Natália Freitas','Otávio Bastos'],'Fiscalização e Controle':['Patrícia Lemos','Rafael Quintela']};
// [título, setor, entrada(offset), prazo(offset|null), prioridade, status, divulgação, conclusão(offset)|null, obs]
const SEED=[
['Atualizar calendário de reuniões do conselho','Gabinete',-20,-5,'Alta','Em andamento','INSTITUCIONAL'],
['Relatório trimestral de execução orçamentária','Planejamento e Orçamento',-30,-2,'Urgente','Em andamento','INSTITUCIONAL'],
['Resposta a pedido de acesso à informação','Jurídico',-12,0,'Urgente','Em andamento','INSTITUCIONAL'],
['Revisão do plano anual de contratações','Administração',-25,1,'Alta','Em andamento','INSTITUCIONAL'],
['Migração do servidor de arquivos','Tecnologia da Informação',-40,3,'Alta','Em andamento','INSTITUCIONAL'],
['Publicação da carta de serviços ao cidadão','Comunicação',-15,4,'Média','Não iniciada','INSTITUCIONAL'],
['Atualização do inventário de bens patrimoniais','Administração',-18,7,'Média','Em andamento','INSTITUCIONAL'],
['Capacitação em gestão de riscos','Gestão de Pessoas',-10,8,'Média','Não iniciada','INSTITUCIONAL'],
['Minuta de portaria de delegação de competências','Jurídico',-9,15,'Baixa','Aguardando terceiros','INSTITUCIONAL'],
['Painel de indicadores do planejamento estratégico','Planejamento e Orçamento',-8,16,'Média','Em andamento','INSTITUCIONAL'],
['Plano de auditoria interna para 2027','Fiscalização e Controle',-22,30,'Alta','Não iniciada','SETORIAL'],
['Análise de procedimento interno em curso','Gestão de Pessoas',-35,-9,'Urgente','Em andamento','RESTRITA',null,'Conteúdo sigiloso: não divulgar.'],
['Parecer sobre contrato de manutenção predial','Jurídico',-14,-1,'Alta','Aguardando terceiros','SETORIAL'],
['Renovação de licenças de software','Tecnologia da Informação',-28,5,'Alta','Em andamento','INSTITUCIONAL'],
['Campanha de conscientização em segurança da informação','Comunicação',-6,21,'Baixa','Não iniciada','INSTITUCIONAL'],
['Prestação de contas de convênio','Planejamento e Orçamento',-50,-14,'Alta','Suspensa','INSTITUCIONAL',null,'Suspensa: aguardando definição da área técnica sobre o escopo.'],
['Revisão do fluxo de protocolo','Administração',-32,12,'Média','Em andamento','INSTITUCIONAL'],
['Atendimento a recomendação de auditoria externa','Fiscalização e Controle',-26,-3,'Urgente','Aguardando terceiros','INSTITUCIONAL'],
['Atualização do site institucional','Comunicação',-19,9,'Média','Em andamento','INSTITUCIONAL'],
['Backup e teste de restauração trimestral','Tecnologia da Informação',-7,2,'Alta','Não iniciada','INSTITUCIONAL'],
['Planejamento de férias do semestre','Gestão de Pessoas',-4,25,'Baixa','Não iniciada','INSTITUCIONAL'],
['Levantamento de demandas do exercício anterior','Gabinete',-45,null,'Baixa','Não iniciada','INSTITUCIONAL'],
['Consolidação de metas setoriais','Planejamento e Orçamento',-16,6,'Média','Em andamento','INSTITUCIONAL'],
['Resposta à ouvidoria sobre atendimento ao público','Gabinete',-11,-6,'Média','Em andamento','INSTITUCIONAL'],
['Revisão de acessos de usuários aos sistemas','Tecnologia da Informação',-13,-4,'Alta','Em andamento','INSTITUCIONAL'],
['Contratação de serviço de limpeza','Administração',-38,40,'Média','Em andamento','SETORIAL'],
['Nota técnica sobre aplicação de normativo','Jurídico',-5,10,'Média','Não iniciada','INSTITUCIONAL'],
['Nota de esclarecimento ao público','Comunicação',-3,1,'Urgente','Em andamento','INSTITUCIONAL'],
['Publicação de dados abertos','Tecnologia da Informação',-21,14,'Baixa','Aguardando terceiros','INSTITUCIONAL'],
['Registro recebido sem classificação de divulgação','Gabinete',-2,3,'Média','Não iniciada',''],
['Ata da reunião de diretoria','Gabinete',-40,-30,'Média','Concluída','INSTITUCIONAL',-32],
['Atualização do manual de procedimentos','Administração',-42,-20,'Média','Concluída','INSTITUCIONAL',-22],
['Auditoria de logs de acesso','Tecnologia da Informação',-35,-18,'Alta','Concluída','INSTITUCIONAL',-15],
['Relatório de gestão anual','Planejamento e Orçamento',-55,-35,'Alta','Concluída','INSTITUCIONAL',-30],
['Comunicado interno de recesso','Comunicação',-20,-10,'Baixa','Concluída','INSTITUCIONAL',-12],
['Resposta a pedido de informação','Jurídico',-30,-22,'Média','Concluída','INSTITUCIONAL',-25],
['Treinamento de integração de novos servidores','Gestão de Pessoas',-25,-8,'Média','Concluída','INSTITUCIONAL',-9],
['Inventário de licenças de software','Tecnologia da Informação',-18,-5,'Média','Concluída','INSTITUCIONAL',-6],
['Fiscalização de contrato de serviços','Fiscalização e Controle',-48,-28,'Alta','Concluída','INSTITUCIONAL',-26],
['Relatório mensal de execução','Planejamento e Orçamento',-9,-1,'Média','Concluída','INSTITUCIONAL',-2],
['Elaboração de termo de referência','Administração',-15,3,'Alta','Concluída','INSTITUCIONAL',-1],
['Revisão de texto institucional','Comunicação',-6,null,'Baixa','Concluída','INSTITUCIONAL',-3],
['Protocolo de resposta a órgão externo','Gabinete',-52,-40,'Média','Concluída','INSTITUCIONAL',-44]];
// Linhas que "aparecem na planilha" a cada sincronização (demonstra upsert + idempotência)
const SHEET_QUEUE=[
 {tipo:'novo',row:{titulo:'Atualização do plano de comunicação',setor:'Comunicação',prio:'Média',status:'Não iniciada',div:'INSTITUCIONAL',entrada:0,prazo:9}},
 {tipo:'alt',alvo:6,patch:{prazo:1},nota:'prazo alterado na planilha'},
 {tipo:'novo',row:{titulo:'Parecer sobre minuta de convênio',setor:'Jurídico',prio:'Alta',status:'Não iniciada',div:'INSTITUCIONAL',entrada:0,prazo:2}}];

function seed(){
  const t=today();const now=Date.now();
  const demands=SEED.map((r,i)=>{
    const[titulo,setor,eo,po,prio,status,div,co,obs]=r;
    const resp=RESP_BY_SETOR[setor][hash(titulo)%2];
    const entrada=addDays(t,eo);const conclusao=co!=null?addDays(t,co):null;
    const d={id:`DEM-2026-${pad(i+1,4)}`,titulo,descricao:`Acompanhar a execução de “${titulo.toLowerCase()}” conforme o fluxo do setor, consolidar as evidências e informar a chefia imediata ao final.`,
      setor,resp,entrada,prazo:po==null?'':addDays(t,po),prio,status,obs:obs||'',div,conclusao,upd:0,hist:[]};
    const u=RESP_BY_SETOR[setor][0];
    d.hist.push({at:msOf(entrada,9,10+i),user:u,type:'criacao',text:'Demanda criada.'});
    if(status!=='Não iniciada'&&!conclusao){d.hist.push({at:msOf(addDays(entrada,2),10,20),user:resp,type:'status',text:`Status alterado: Não iniciada → ${status}.`})}
    if(i%4===1)d.hist.push({at:msOf(addDays(entrada,4),15,5),user:'Sincronização SharePoint',type:'sync',text:'Registro atualizado a partir da planilha (campo PRIORIDADE).'});
    if(conclusao){d.hist.push({at:msOf(addDays(entrada,3),11,0),user:resp,type:'status',text:'Status alterado: Não iniciada → Em andamento.'});d.hist.push({at:msOf(conclusao,16,30),user:resp,type:'concl',text:'Demanda concluída.'})}
    d.upd=d.hist[d.hist.length-1].at;
    return d});
  // algumas atualizações recentes
  [1,2,5,13,19].forEach((k,j)=>{const d=demands[k];d.upd=now-(j+1)*47*6e4});
  const runs=[];for(let k=0;k<8;k++){const at=now-(k*15+4)*6e4;runs.push({id:8-k,at,tipo:k%4===3?'PA02 Reconciliação':'PA01 Alteração do arquivo',status:'ok',lidas:demands.length,validas:demands.length,ins:0,upd:k===2?1:0,ign:demands.length-(k===2?1:0),rej:0,dur:+(1.4+(k%3)*.5).toFixed(1)})}
  const au=[
    {at:now-26*36e5,user:'Marina Albuquerque',role:'Administrador',action:'Configuração',obj:'Alertas',detail:'Intervalo de repetição ajustado para 30 minutos.'},
    {at:now-30*36e5,user:'Carlos Menezes',role:'Gestor',action:'Edição',obj:'DEM-2026-0004',detail:'Prazo final alterado.'},
    {at:now-50*36e5,user:'Marina Albuquerque',role:'Administrador',action:'Usuários',obj:'PIGD-Colaboradores',detail:'Usuário incluído no grupo.'},
    {at:now-72*36e5,user:'Sincronização SharePoint',role:'Sistema',action:'Integração',obj:'PA02',detail:'Reconciliação concluída sem divergências.'}];
  return{v:1,session:null,demands,alerts:{},runs,errors:[],diverg:[],audit:au,sq:0,
    settings:{dur:{atrasadas:15,prioridades:15,vencimentos:15,indicadores:15},volume:60,sound:true,quiet:{on:true,from:'07:00',to:'19:00'},repeatMin:30,alarm:{on:true,tv:true,everySec:30},
      rules:{urgente:{on:true,sound:true},atrasada:{on:true,sound:true},hoje:{on:true,sound:true},critica:{on:true,sound:false}},showResp:false,canais:{sistema:true,teams:false,email:false}}}}

/* ---------- indicadores (PRD 5.4) ---------- */
function indicators(list,from,to){
  const inP=iso=>iso&&(!from||iso>=from)&&(!to||iso<=to);
  const rec=list.filter(d=>inP(d.entrada));
  const conc=list.filter(d=>d.status==='Concluída'&&inP(d.conclusao));
  const open=list.filter(isOpen);
  const late=open.filter(d=>classify(d)==='atrasada');
  const comPrazoAberto=open.filter(d=>d.prazo);
  const concPrazo=list.filter(d=>d.status==='Concluída'&&d.prazo&&inP(d.conclusao));
  const noPrazo=concPrazo.filter(d=>d.conclusao<=d.prazo);
  const tm=conc.length?conc.reduce((a,d)=>a+diff(d.conclusao,d.entrada),0)/conc.length:null;
  const pc=(a,b)=>b?Math.round(a/b*1000)/10:null;
  return{backlog:open.length,recebidas:rec.length,concluidas:conc.length,atrasadas:late.length,
    taxaConclusao:pc(conc.length,rec.length),taxaAtraso:pc(late.length,comPrazoAberto.length),
    cumprimento:pc(noPrazo.length,concPrazo.length),tempoMedio:tm==null?null:Math.round(tm*10)/10}}
const pcf=v=>v==null?'—':String(v).replace('.',',')+'%';

/* ---------- alertas (PRD 9) ---------- */
const ALERT_T={urgente:{l:'Demanda urgente',sev:'crit',i:'zap'},atrasada:{l:'Demanda atrasada',sev:'crit',i:'alert'},hoje:{l:'Vence hoje',sev:'high',i:'target'},critica:{l:'Prazo crítico (1 a 3 dias)',sev:'med',i:'alertc'}};
function computeAlerts(list){
  const out=[];const R=S.settings.rules;
  list.filter(isOpen).forEach(d=>{const c=classify(d);
    if(R.urgente.on&&d.prio==='Urgente')out.push({key:d.id+'|urgente',type:'urgente',d});
    if(R.atrasada.on&&c==='atrasada')out.push({key:d.id+'|atrasada',type:'atrasada',d});
    if(R.hoje.on&&c==='hoje')out.push({key:d.id+'|hoje',type:'hoje',d});
    if(R.critica.on&&c==='critica')out.push({key:d.id+'|critica',type:'critica',d})});
  return out}
function syncAlertState(announce){ // mantém S.alerts (deduplicado por chave) coerente com as demandas
  const cur=computeAlerts(S.demands);const keys=new Set(cur.map(a=>a.key));let novos=[];
  cur.forEach(a=>{if(!S.alerts[a.key]){S.alerts[a.key]={at:announce?Date.now():Date.now()-(hash(a.key)%300+20)*6e4,ack:null};if(announce)novos.push(a)}});
  Object.keys(S.alerts).forEach(k=>{if(!keys.has(k))delete S.alerts[k]});
  return novos}

/* ---------- toasts, tooltip, áudio ---------- */
function toast(msg,kind='ok',ms=4200){const el=document.createElement('div');el.className='toast '+kind;el.innerHTML=`${ic(kind==='ok'?'checkc':kind==='er'?'alert':'info')}<span>${msg}</span>`;$('#toasts').appendChild(el);setTimeout(()=>el.remove(),ms)}
const tipEl=()=>$('#tip');
function showTip(html,x,y){const t=tipEl();t.innerHTML=html;t.style.display='block';const w=t.offsetWidth,h=t.offsetHeight;t.style.left=Math.min(innerWidth-w-8,x+14)+'px';t.style.top=Math.min(innerHeight-h-8,y+14)+'px'}
const hideTip=()=>{tipEl().style.display='none'};
let AC=null,audioOn=false;
function unlockAudio(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();audioOn=true}catch(e){audioOn=false}return audioOn}
function inQuiet(){const q=S.settings.quiet;if(!q.on)return false;const t=spNow().time;return t<q.from||t>q.to}
function beep(kind='crit',force){
  if(!audioOn||!AC)return false;if(!force&&(!S.settings.sound||inQuiet()))return false;
  const v=S.settings.volume/100*0.25;
  if(kind==='chime'){ // "ding-dong" de sala de espera: duas notas de sino (mi e dó), cada uma com harmônicos e decaimento longo
    [[659.25,0],[523.25,.65]].forEach(([f,dt])=>{[[1,1],[2,.32],[3,.12]].forEach(([m,a])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f*m;o.connect(g);g.connect(AC.destination);
      const t0=AC.currentTime+dt;g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(Math.max(v*a*1.5,0.0002),t0+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t0+1.3);o.start(t0);o.stop(t0+1.35)})});
    return true}
  const seq=kind==='crit'?[880,660,880]:[660];
  seq.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;o.connect(g);g.connect(AC.destination);
    const t0=AC.currentTime+i*0.32;g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(Math.max(v,0.0002),t0+0.03);g.gain.exponentialRampToValueAtTime(0.0001,t0+0.26);o.start(t0);o.stop(t0+0.28)});
  return true}
