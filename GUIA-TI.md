# PIGD · Guia de implantação (Entra ID + SharePoint)

Este guia é para quem administra o Microsoft 365 da Sudeco. O PIGD é uma página estática (sem servidor próprio). O servidor entra assim:

- **Login:** conta corporativa, pelo Microsoft Entra ID.
- **Dados:** duas listas do SharePoint, lidas e gravadas pelo navegador do usuário, com a permissão **da própria pessoa** (Microsoft Graph, permissão delegada).
- **Perfil e setor:** vêm da lista `PIGD_Usuarios`.

Nenhum segredo fica no código. O aplicativo é público (SPA) e usa PKCE, sem *client secret*.

## 1. Pedido à TI (checklist)

| # | O que fazer | Onde |
|---|---|---|
| 1 | Registrar um aplicativo chamado **PIGD**, em **Contas somente neste diretório** (tenant único). | Entra ID → Registros de aplicativo → Novo |
| 2 | Adicionar a plataforma **Aplicativo de página única (SPA)** com o URI de redirecionamento `https://sudeco-superint.github.io/painel-demandas-gabinete/` (com a barra no final, exatamente assim). Para testar localmente, incluir também `http://localhost:8080/`. | Autenticação |
| 3 | Anotar o **ID do aplicativo (cliente)** e o **ID do diretório (locatário)**. | Visão geral |
| 4 | Permissões de API → Microsoft Graph → **Delegadas** → `Sites.Selected` (recomendado) ou `Sites.ReadWrite.All`. Depois, **conceder consentimento do administrador**. | Permissões de API |
| 5 | Se usar `Sites.Selected`: conceder ao aplicativo a função **write** somente no site do PIGD (ver item 2.3). | PowerShell/Graph |
| 6 | Criar o site do SharePoint **PIGD** (ou escolher um existente) e as duas listas (seção 2). | SharePoint |
| 7 | Criar os grupos de acesso (seção 3) e preencher a lista `PIGD_Usuarios`. | SharePoint / Entra |
| 8 | Conferir se o **Acesso Condicional** da Sudeco permite entrar no aplicativo a partir da internet. | Entra ID |

### Onde hospedar a página
Hoje ela está no GitHub Pages, que é **público**: qualquer pessoa abre a tela de login, mas só quem tem conta e está na lista de usuários entra nos dados. Se a Sudeco preferir hospedar dentro do Microsoft 365 (biblioteca do SharePoint ou Azure Static Web Apps), basta trocar o URI do item 2 pelo novo endereço.

## 2. Listas do SharePoint

Os nomes **internos** das colunas precisam ser exatamente os abaixo (sem acento e sem espaço). O script `provisionar-listas.ps1` cria tudo; também dá para criar à mão.

### 2.1 `PIGD_Demandas`
Ative o **controle de versão** da lista: ele guarda quem mudou o quê (auditoria).

| Nome interno | Tipo | Observação |
|---|---|---|
| `Title` | Texto | É o `ID_DEMANDA` (ex.: DEM-2026-0001). Obrigatório, indexado e com valores únicos. |
| `Demanda` | Texto | Título da demanda. |
| `Descricao` | Várias linhas, texto simples | |
| `Setor` | Texto | Nome igual ao da lista de setores do PIGD. |
| `Responsavel` | Texto | |
| `DataEntrada` | Texto | Formato **AAAA-MM-DD**. |
| `PrazoFinal` | Texto | AAAA-MM-DD. Vazio = sem prazo definido (o prazo nunca é inventado). |
| `Prioridade` | Escolha | Baixa, Média, Alta, Urgente. |
| `Status` | Escolha | Não iniciada, Em andamento, Aguardando terceiros, Suspensa, Concluída. |
| `Observacao` | Várias linhas, texto simples | |
| `NivelDivulgacao` | Escolha | INSTITUCIONAL, SETORIAL, RESTRITA. |
| `DataConclusao` | Texto | AAAA-MM-DD. |
| `Historico` | Várias linhas, texto simples | JSON com o histórico da demanda. Preenchido pelo PIGD. |

As datas ficam como **texto AAAA-MM-DD** de propósito: colunas de data do SharePoint mudam o dia conforme o fuso do site, e isso faria demandas vencerem um dia antes ou depois. Se o Power Automate preencher a lista a partir da planilha `tb_demandas`, converta as datas para esse formato.

### 2.2 `PIGD_Usuarios`
| Nome interno | Tipo | Observação |
|---|---|---|
| `Title` | Texto | **UPN** da conta (o login corporativo, ex.: `nome.sobrenome@sudeco.gov.br`). Atenção: pode ser diferente do e-mail. |
| `Nome` | Texto | Como aparece no painel e no histórico. |
| `Perfil` | Escolha | Administrador, Gestor, Colaborador, Visualizador. |
| `Setor` | Escolha | Os setores do PIGD. Obrigatório para Gestor e Colaborador. |
| `Ativo` | Escolha | Sim, Não (padrão Sim). Quem estiver como Não não entra. |

Quem não estiver nesta lista vê a mensagem "Seu usuário não está liberado no PIGD".

### 2.3 Limitando o aplicativo a um site (`Sites.Selected`)
Com `Sites.Selected` o aplicativo só enxerga os sites que a TI autorizar. Exemplo com PnP PowerShell:

```powershell
Connect-PnPOnline -Url https://TENANT-admin.sharepoint.com -Interactive
Grant-PnPAzureADAppSitePermission -AppId "<ID-do-aplicativo>" -DisplayName "PIGD" `
  -Site "https://TENANT.sharepoint.com/sites/PIGD" -Permissions Write
```
No `pigd-config.js`, use `scopes: ['Sites.Selected']`.

## 3. Permissões: o que o painel garante e o que não garante

| Camada | Quem decide |
|---|---|
| Quem entra no PIGD | Lista `PIGD_Usuarios` (e a conta Microsoft válida) |
| O que o painel mostra e permite editar | Perfil e setor da lista `PIGD_Usuarios` |
| O que a pessoa consegue ler e gravar **de fato** | **Permissões do SharePoint** |

Atenção: o painel esconde na tela as demandas que o perfil não deve ver, mas o navegador recebe **todos** os itens que o SharePoint deixa aquela pessoa ler. Para que SETORIAL e RESTRITA sejam sigilosas de verdade, a TI precisa limitar isso no SharePoint. Opções:

1. **Listas separadas por nível** (por exemplo, `PIGD_Demandas` para as institucionais e outra lista restrita), cada uma com seus grupos.
2. **Permissão por item** definida por um fluxo do Power Automate, a partir de `Setor` e `NivelDivulgacao`.

Enquanto isso não for decidido, não coloque informação realmente restrita na lista.

Grupos sugeridos no site do PIGD:

- **PIGD_Administradores:** controle total.
- **PIGD_Editores** (gestores e colaboradores): *Contribuir* em `PIGD_Demandas`.
- **PIGD_Leitores** (visualizadores): *Leitura* em `PIGD_Demandas`.
- `PIGD_Usuarios`: *Leitura* para todos e *Editar* só para os administradores.

## 4. Ligando o painel
No repositório, edite `pigd-config.js` e preencha:

```js
window.PIGD_CONFIG = {
  tenantId: 'ID-do-diretorio',
  clientId: 'ID-do-aplicativo',
  site: 'https://TENANT.sharepoint.com/sites/PIGD',
  scopes: ['Sites.Selected'],   // ou ['Sites.ReadWrite.All']
};
```
Faça o *commit*. Em cerca de 1 minuto o GitHub Pages publica. Com os três campos vazios, o painel volta ao modo demonstração.

## 5. Comportamento a conhecer

- **Atualização:** o painel recarrega a lista a cada 60 segundos e, antes de gravar, só envia os campos que a pessoa mudou. Se duas pessoas editarem o mesmo campo ao mesmo tempo, vale a última gravação.
- **Código duplicado:** se duas pessoas criarem uma demanda no mesmo instante, o segundo código é renumerado e o usuário é avisado.
- **Telão:** abre com login. Use um computador da sala com uma conta de perfil **Visualizador**; nessa tela o login fica salvo no navegador. O telão só exibe demandas INSTITUCIONAIS.
- **Ainda local (por navegador):** confirmação de alertas, configurações de alertas e o quadro "Acesso e auditoria". A auditoria oficial é o histórico de versões da lista. Se precisar, esses itens viram listas na próxima etapa.
- **Dados no navegador:** em modo Microsoft, as demandas **não** são gravadas no `localStorage`.
- **Biblioteca de login:** `vendor/msal-browser.min.js` (MSAL.js 3.28.1, licença MIT) fica no próprio repositório, sem CDN.

## 6. Teste de aceite
1. Entrar com um Administrador: ver todas as demandas, criar uma e conferir o item novo na lista.
2. Entrar com um Colaborador do setor A: não ver restritas do setor B; editar só demandas do setor A.
3. Entrar com um Visualizador: ver só INSTITUCIONAIS, sem botões de edição.
4. Entrar com uma conta fora de `PIGD_Usuarios`: mensagem de acesso negado.
5. Editar um item direto na lista e ver a mudança no painel em até 1 minuto.
6. Remover o acesso de uma pessoa no SharePoint e confirmar que a gravação é recusada com aviso.
