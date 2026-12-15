/* ---------- Modo Microsoft: Entra ID + Lista do SharePoint (Microsoft Graph) ----------
   Ligado só quando pigd-config.js traz tenantId, clientId e site. Sem isso, o protótipo roda em modo demonstração. */
const CFG=Object.assign({tenantId:'',clientId:'',site:'',listDemandas:'PIGD_Demandas',listUsuarios:'PIGD_Usuarios',scopes:['Sites.ReadWrite.All'],refreshSec:60},window.PIGD_CONFIG||{});
const MS={on:!!(CFG.tenantId&&CFG.clientId&&CFG.site),app:null,acct:null,siteId:null,state:'init',err:'',base:{},dirty:false,pushing:false,timer:null,sig:'',okAt:0};
const GRAPH='https://graph.microsoft.com/v1.0';
const msRedirect=()=>location.origin+location.pathname;
const msNorm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const MS_PERFIL={administrador:'admin',admin:'admin',gestor:'gestor',colaborador:'colab',visualizador:'visual','visualizador institucional':'visual'};

/* Site: aceita "host:/sites/nome" ou a URL completa do site */
function msSitePath(){let s=String(CFG.site).trim();if(/^https?:\/\//i.test(s)){const u=new URL(s);s=u.hostname+':'+u.pathname.replace(/\/$/,'')}return s}

function msLoadLib(){return new Promise((ok,no)=>{if(window.msal)return ok();const s=document.createElement('script');s.src='vendor/msal-browser.min.js';s.onload=ok;s.onerror=()=>no(new Error('Não foi possível carregar a biblioteca de login da Microsoft (vendor/msal-browser.min.js).'));document.head.appendChild(s)})}

async function msStart(){
  try{
    await msLoadLib();
    MS.app=new msal.PublicClientApplication({auth:{clientId:CFG.clientId,authority:'https://login.microsoftonline.com/'+CFG.tenantId,redirectUri:msRedirect(),postLogoutRedirectUri:msRedirect()},
      cache:{cacheLocation:location.hash==='#telao'?'localStorage':'sessionStorage'}});
    await MS.app.initialize();
    const r=await MS.app.handleRedirectPromise();
    MS.acct=(r&&r.account)||MS.app.getActiveAccount()||MS.app.getAllAccounts()[0]||null;
    if(MS.acct){MS.app.setActiveAccount(MS.acct);await msBoot()}else{MS.state='login';render()}
  }catch(e){MS.state='error';MS.err=msMsg(e);render()}}

function msLogin(){MS.app.loginRedirect({scopes:CFG.scopes,prompt:'select_account'})}
function msLogout(){clearInterval(MS.timer);S=msEmptyState();const a=MS.acct;MS.acct=null;MS.state='login';render();MS.app.logoutRedirect({account:a,postLogoutRedirectUri:msRedirect()})}

async function msToken(){
  try{return(await MS.app.acquireTokenSilent({scopes:CFG.scopes,account:MS.acct})).accessToken}
  catch(e){if(e&&/interaction_required|consent_required|login_required|no_tokens|InteractionRequired/i.test(e.errorCode+' '+e.name)){MS.app.acquireTokenRedirect({scopes:CFG.scopes,account:MS.acct});await new Promise(()=>{})}throw e}}

async function msFetch(url,opt={},retry=true){
  const tk=await msToken();
  const r=await fetch(url,Object.assign({},opt,{headers:Object.assign({Authorization:'Bearer '+tk,'Content-Type':'application/json'},opt.headers||{})}));
  if(r.status===429&&retry){const w=+(r.headers.get('Retry-After')||2);await new Promise(k=>setTimeout(k,Math.min(w,20)*1000));return msFetch(url,opt,false)}
  if(!r.ok){let m='';try{const j=await r.json();m=(j.error&&j.error.message)||''}catch(e){}const er=new Error(m||('Erro '+r.status));er.status=r.status;throw er}
  return r.status===204?null:r.json()}
const msGraph=(p,opt)=>msFetch(GRAPH+p,opt);
function msMsg(e){const s=e&&e.status;if(s===401||s===403)return'Sem permissão no SharePoint para esta ação. Confirme se o seu usuário tem acesso ao site e às listas do PIGD.';if(s===404)return'Site ou lista do PIGD não encontrado. Confira o endereço do site e os nomes das listas em pigd-config.js.';return(e&&e.message)||'Falha de comunicação com o Microsoft 365.'}

async function msSite(){if(!MS.siteId){const j=await msGraph('/sites/'+msSitePath());MS.siteId=j.id}return MS.siteId}
const msList=async n=>'/sites/'+await msSite()+'/lists/'+encodeURIComponent(n);
async function msAll(path){let url=GRAPH+path,out=[];while(url){const j=await msFetch(url);out=out.concat(j.value||[]);url=j['@odata.nextLink']||null}return out}

/* ---------- mapeamento demanda <-> item da lista ---------- */
const MS_TXT=['Descricao','Setor','Responsavel','Observacao'];
function toFields(d){return{Title:d.id,Demanda:d.titulo||'',Descricao:d.descricao||'',Setor:d.setor||'',Responsavel:d.resp||'',DataEntrada:d.entrada||'',PrazoFinal:d.prazo||'',Prioridade:d.prio||'',Status:d.status||'',Observacao:d.obs||'',NivelDivulgacao:d.div||'',DataConclusao:d.conclusao||'',Historico:JSON.stringify((d.hist||[]).slice(-60))}}
const d10=v=>v?String(v).slice(0,10):'';
function fromItem(it){const f=it.fields||{};let h=[];try{h=JSON.parse(f.Historico||'[]')}catch(e){}
  return{id:String(f.Title||''),titulo:f.Demanda||'',descricao:f.Descricao||'',setor:f.Setor||'',resp:f.Responsavel||'',entrada:d10(f.DataEntrada),prazo:d10(f.PrazoFinal),prio:f.Prioridade||'Média',status:f.Status||'Não iniciada',obs:f.Observacao||'',div:f.NivelDivulgacao||'',conclusao:d10(f.DataConclusao)||null,upd:Date.parse(it.lastModifiedDateTime)||Date.now(),hist:Array.isArray(h)?h:[],_msId:it.id}}

function msEmptyState(){const s=seed();s.demands=[];s.audit=[];s.runs=[];s.alerts={};s.session=null;
  try{const c=JSON.parse(localStorage.getItem(KEY+'.cfg')||'null');if(c&&c.settings)s.settings=c.settings}catch(e){}return s}

/* ---------- entrada: perfil vem da lista PIGD_Usuarios ---------- */
async function msBoot(){
  MS.state='loading';render();
  try{
    const email=(MS.acct.username||'').toLowerCase();
    const us=await msAll((await msList(CFG.listUsuarios))+'/items?$expand=fields&$top=999');
    const row=us.map(u=>u.fields||{}).find(f=>String(f.Title||'').toLowerCase()===email&&msNorm(f.Ativo)!=='nao'&&f.Ativo!==false);
    const role=row&&MS_PERFIL[msNorm(row.Perfil)];
    if(!row||!role){MS.state='denied';MS.err=email;S=msEmptyState();render();return}
    const setor=row.Setor||'';
    if(role!=='admin'&&role!=='visual'&&!SETORES.includes(setor)){MS.state='denied';MS.err=email+' (setor “'+setor+'” inválido)';S=msEmptyState();render();return}
    S=msEmptyState();S.session={role,ms:{user:row.Nome||MS.acct.name||email,setor:setor||ROLES[role].setor,email}};
    await msPull(true);
    MS.state='ok';UI.view='dashboard';audit('Acesso','Login','Entrada com a conta '+email+' (Microsoft Entra ID).');render();
    clearInterval(MS.timer);MS.timer=setInterval(msTick,Math.max(20,CFG.refreshSec)*1000);
    if(location.hash==='#telao')tvOpen();
  }catch(e){MS.state='error';MS.err=msMsg(e);S=msEmptyState();render()}}

/* ---------- leitura ---------- */
async function msPull(force){
  const items=await msAll((await msList(CFG.listDemandas))+'/items?$expand=fields&$top=999');
  const ds=items.map(fromItem).filter(d=>d.id);
  const sig=JSON.stringify(ds.map(d=>[d._msId,d.upd,d.id]));
  MS.base={};ds.forEach(d=>{MS.base[d.id]=toFields(d)});
  const changed=sig!==MS.sig;MS.sig=sig;MS.okAt=Date.now();
  if(changed||force){S.demands=ds}
  return changed}
async function msTick(){
  if(!S.session||MS.pushing||MS.dirty||document.visibilityState!=='visible')return;
  try{const ch=await msPull(false);MS.err='';if(ch){if(tv.open)tvDraw();else if(!$('#modal-root').firstChild)render()}else chipRefresh()}
  catch(e){MS.err=msMsg(e);chipRefresh()}}
function chipRefresh(){const c=$('.sync-chip');if(c){const s=msChip();c.innerHTML=`<span class="dot ${s[0]==='ok'?'':s[0]}"></span>${s[1]}`}}
function msChip(){if(MS.err)return['err','Sem conexão com o SharePoint'];if(MS.pushing||MS.dirty)return['warn','Salvando no SharePoint…'];return['ok','SharePoint · atualizado '+ago(MS.okAt)]}

/* ---------- gravação: só os campos que mudaram ---------- */
function msDirty(){MS.dirty=true;clearTimeout(msDirty.t);msDirty.t=setTimeout(msPush,500)}
async function msPush(){
  if(MS.pushing||!S.session)return;MS.pushing=true;MS.dirty=false;
  try{
    const lp=await msList(CFG.listDemandas);let n=0;
    for(const d of S.demands){
      const f=toFields(d),b=MS.base[d.id];
      if(!b){ // nova demanda: garante ID único (outra pessoa pode ter criado o mesmo número)
        const ex=await msAll(lp+'/items?$select=id&$expand=fields($select=Title)&$top=999');const ids=new Set(ex.map(x=>x.fields&&x.fields.Title));
        if(ids.has(d.id)){const old=d.id;d.id=nextId();while(ids.has(d.id)){d.id='DEM-2026-'+pad(+d.id.split('-')[2]+1,4)}f.Title=d.id;toast(`O código ${old} já existia no SharePoint. A demanda foi salva como ${d.id}.`,'wr')}
        const r=await msGraph(lp+'/items',{method:'POST',body:JSON.stringify({fields:f})});d._msId=r.id;MS.base[d.id]=f;n++}
      else{const ch={};Object.keys(f).forEach(k=>{if(f[k]!==b[k])ch[k]=f[k]});
        if(Object.keys(ch).length&&d._msId){
          await msGraph(lp+'/items/'+d._msId+'/fields',{method:'PATCH',body:JSON.stringify(ch)});MS.base[d.id]=f;n++}}}
    MS.err='';MS.okAt=Date.now();MS.pushing=false;chipRefresh();if(n)toast('Salvo no SharePoint.')
  }catch(e){MS.pushing=false;MS.dirty=true;MS.err=msMsg(e);chipRefresh();toast('Não foi possível salvar no SharePoint: '+MS.err,'wr');clearTimeout(msDirty.t);msDirty.t=setTimeout(msPush,30000)}}

/* configurações locais (alertas, telão) continuam por navegador; demandas nunca ficam no navegador */
function msSaveLocal(){try{localStorage.setItem(KEY+'.cfg',JSON.stringify({settings:S.settings}))}catch(e){}}
