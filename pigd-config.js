/* PIGD — configuração do modo Microsoft (Entra ID + SharePoint).
   Deixe tenantId, clientId e site vazios para rodar em MODO DEMONSTRAÇÃO (dados fictícios no navegador).
   Preencha os três para ligar o login corporativo e a gravação nas listas do SharePoint.
   Estes valores NÃO são segredos: o login é público (SPA, sem client secret). */
window.PIGD_CONFIG = {
  tenantId: '',   // ID do diretório (tenant) do Entra ID da Sudeco. Ex.: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
  clientId: '',   // ID do aplicativo (cliente) registrado pela TI. Ex.: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
  site: '',       // Site do SharePoint do Gabinete. Ex.: 'https://SEU-TENANT.sharepoint.com/sites/Gabinete'
  listDemandas: 'PIGD_Demandas',
  listUsuarios: 'PIGD_Usuarios',
  scopes: ['Sites.Selected'],  // a TI libera o app só neste site. Se ela optar por Sites.ReadWrite.All, troque aqui.
  refreshSec: 60
};
