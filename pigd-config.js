/* PIGD — configuração do modo Microsoft (Entra ID + SharePoint).
   Deixe tenantId, clientId e site vazios para rodar em MODO DEMONSTRAÇÃO (dados fictícios no navegador).
   Preencha os três para ligar o login corporativo e a gravação nas listas do SharePoint.
   Estes valores NÃO são segredos: o login é público (SPA, sem client secret). */
window.PIGD_CONFIG = {
  tenantId: '',   // ID do diretório (tenant) do Entra ID da Sudeco. Ex.: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
  clientId: '',   // ID do aplicativo (cliente) registrado pela TI. Ex.: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
  site: '',       // Site do SharePoint. Ex.: 'https://SEU-TENANT.sharepoint.com/sites/PIGD'
  listDemandas: 'PIGD_Demandas',
  listUsuarios: 'PIGD_Usuarios',
  scopes: ['Sites.ReadWrite.All'],  // com Sites.Selected a TI restringe o app a este site; ver GUIA-TI.md
  refreshSec: 60
};
