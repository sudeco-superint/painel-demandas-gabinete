# PIGD · Painel Inteligente de Gestão de Demandas

Painel de acompanhamento de demandas do Gabinete da **Sudeco**. Reúne em uma só tela o que está em andamento, o que está atrasado, o que vence hoje e o que precisa de atenção. Também mostra um **telão** para a TV da sala e emite **alertas** com som para chamar a atenção da equipe.

- **Endereço:** https://sudeco-superint.github.io/painel-demandas-gabinete/
- **Situação:** protótipo funcional. Em modo demonstração (padrão), os dados são fictícios e ficam só no navegador. O modo corporativo (login Microsoft + SharePoint) está **pronto no código**, mas só liga depois que a TI registrar o aplicativo (veja [Modo corporativo](#modo-corporativo-entra-id--sharepoint)).

---

## Sumário

1. [Como o sistema é feito](#como-o-sistema-é-feito)
2. [Perfis e permissões](#perfis-e-permissões)
3. [Telas](#telas)
4. [Classificação de prazo](#classificação-de-prazo)
5. [Alertas](#alertas)
6. [Telão (TV)](#telão-tv)
7. [Filtros da lista de demandas](#filtros-da-lista-de-demandas)
8. [Divulgação e sigilo](#divulgação-e-sigilo)
9. [Modo corporativo (Entra ID + SharePoint)](#modo-corporativo-entra-id--sharepoint)
10. [Planilha tb_demandas e sincronização](#planilha-tb_demandas-e-sincronização)
11. [Estrutura do repositório](#estrutura-do-repositório)
12. [Como alterar e publicar](#como-alterar-e-publicar)
13. [Limitações conhecidas](#limitações-conhecidas)

---

## Como o sistema é feito

- **Uma única página HTML** (`index.html`), com CSS e JavaScript puros, sem framework e sem servidor próprio. Funciona em qualquer navegador atual e é hospedada de graça no **GitHub Pages**.
- O código-fonte fica em `src/` e o script `build.sh` junta tudo em `index.html`.
- **Dois modos de dados:**
  - **Demonstração:** 43 demandas fictícias geradas na primeira abertura e guardadas no `localStorage` do navegador (chave `pigd.proto.v1`). O botão de restaurar dados volta ao estado inicial.
  - **Microsoft (corporativo):** login com a conta da Sudeco (Microsoft Entra ID) e dados em listas do SharePoint. Ativa sozinho quando o arquivo `pigd-config.js` tem `tenantId` e `clientId` preenchidos.
- O fuso de referência para prazos é **America/Sao_Paulo**.
- Tipografia DM Sans e DM Serif Display (Google Fonts). Cores da Sudeco: verde `#00A85A`, amarelo `#FFF112`, azul `#3E4095`, vermelho `#EC3237`.

## Perfis e permissões

| Perfil | O que vê | O que pode fazer |
|---|---|---|
| **Administrador** | Todas as demandas e todas as telas | Criar e editar qualquer demanda, sincronizar, exportar, mudar configurações, ver auditoria |
| **Gestor** | Demandas institucionais e as do próprio setor; Painel, Demandas, Alertas, Relatórios, Integração e Telão | Criar e editar demandas do próprio setor, reconhecer alertas, exportar |
| **Colaborador** | Demandas institucionais e as do próprio setor; Painel, Demandas e Alertas | Criar e editar demandas do próprio setor, reconhecer alertas |
| **Visualizador institucional** | Só demandas de divulgação *Institucional*; Painel, Demandas, Alertas e Relatórios | Somente leitura |

No modo demonstração, o administrador pode trocar de perfil pelo seletor **"Ver como"** no topo, para testar o que cada pessoa enxerga. No modo corporativo o perfil e o setor vêm da lista `PIGD_Usuarios` e esse seletor some.

## Telas

**Painel.** Indicadores no topo (total em aberto, atrasadas, urgentes, vencem hoje, próximas), calendário semanal de vencimentos, gráfico de recebidas × concluídas por semana, demandas em aberto por setor e uma lista "Atenção agora". Os indicadores, as barras e os dias do calendário são clicáveis: levam à lista de demandas já filtrada. Também mostra indicadores dos últimos 30 dias (taxa de conclusão, cumprimento de prazo, tempo médio de atendimento, taxa de atraso), com botão "Como são calculados".

**Demandas.** Lista paginada e ordenável com ID, título, setor, responsável, prazo, situação do prazo, prioridade, status e divulgação. Cada linha abre a ficha completa (descrição, observações, histórico de alterações) ou o formulário de edição. O botão **Nova demanda** cria com ID automático (`DEM-AAAA-NNNN`). Toda alteração relevante vai para o histórico da demanda. Há exportação em CSV e Excel conforme o perfil.

**Alertas.** Lista dos alertas abertos e dos já reconhecidos, com filtro por tipo e setor. Cada alerta tem o botão **Reconhecer** (fica registrado quem deu ciência e quando) e um link para abrir a demanda.

**Relatórios.** Recebidas, concluídas, backlog e atrasadas em um período à escolha, com filtros por setor, responsável, prioridade, status e situação. Os cartões são clicáveis e levam à lista das demandas que compõem cada número.

**Telão.** Controla e pré-visualiza a apresentação da TV (veja abaixo) e abre em tela cheia.

**Integração.** Simula a sincronização com a planilha e mostra o registro de execução. Fica oculta no modo corporativo.

**Configurações** (só administrador). Quatro abas: *Regras de prazo* (com simulador), *Alertas e som*, *Telão* e *Notificações*.

**Acesso e auditoria** (só administrador). Perfis, grupos e registro de tudo o que foi feito no sistema.

## Classificação de prazo

Cada demanda recebe uma situação automática pelos dias corridos até o prazo final:

| Situação | Regra |
|---|---|
| Concluída | status Concluída |
| Sem prazo definido | prazo em branco (o sistema nunca inventa prazo) |
| **Atrasada** | prazo já passou |
| **Vence hoje** | 0 dia |
| **Crítica** | 1 a 3 dias |
| **Atenção** | 4 a 7 dias |
| **Monitorar** | 8 a 15 dias |
| **No prazo** | mais de 15 dias |

## Alertas

O sistema gera no máximo **um alerta por demanda e por regra**, enquanto ele não for reconhecido ou a demanda não for resolvida:

| Regra | Quando dispara |
|---|---|
| Atrasada | prazo vencido |
| Urgente | prioridade Urgente em aberto |
| Vence hoje | prazo é hoje |
| Prazo crítico | faltam de 1 a 3 dias |

Cada regra pode ser ligada ou desligada em *Configurações → Alertas e som*.

**Faixa de alerta no painel.** Enquanto houver alerta sem ciência, aparece no topo uma faixa azul (`#3E4095`) com triângulos de aviso piscando, o total de alertas e etiquetas por tipo (atrasadas, urgentes, vencem hoje, prazos críticos).
- O número e cada etiqueta são clicáveis e abrem a lista das demandas correspondentes.
- **Ver e dar ciência** leva à tela de Alertas.
- O som (um "ding-dong" de duas notas) se repete no intervalo configurado (padrão: 30 s).
- O botão **Silenciar o som por 10 min** alterna com **Reativar o som**.
- Respeita o horário de silêncio, o volume e a preferência do sistema por menos movimento.
- Some quando todos os alertas recebem ciência. O navegador só toca áudio depois do primeiro clique na página.

O número da faixa é o mesmo do selo do menu **Alertas**, e depende do perfil (cada pessoa conta só as demandas que pode ver).

## Telão (TV)

Apresentação em tela cheia pensada para a TV da sala, em rodízio de telas (atrasadas, prioridades, vencimentos, indicadores), com a duração de cada tela configurável. A tela **Atrasadas** lista todas as demandas em atraso, 3 por vez, avançando sozinha por páginas (cada página dura o tempo configurado para a tela).

- **Alerta em tela cheia:** quando há alertas, a apresentação para e cada demanda em alerta ocupa a tela inteira, uma por vez, em azul Sudeco, com o selo do tipo, título, setor, prazo, prioridade e código. Toca o "ding-dong" a cada cartão. Toda rodada inclui **todas as demandas atrasadas** (as demais alertas completam até 10 cartões, em rodízio). Depois da rodada, a apresentação volta e a próxima rodada vem após uma pausa. Tempos configuráveis em *Configurações → Alertas e som → Alarme contínuo* (padrão: 8 s por cartão e 45 s de pausa).
- **Privacidade:** o telão só mostra demandas de divulgação **Institucional**. O responsável só aparece se a opção correspondente estiver ligada. A descrição e as observações nunca aparecem.

## Filtros da lista de demandas

- **Busca** por ID ou título.
- **Seleção múltipla** em Setor, Responsáveis, Status, Prioridade, Situação e Divulgação: cada filtro é uma lista com caixas de seleção. Dentro de um filtro vale "qualquer um dos marcados"; entre filtros diferentes vale "todos ao mesmo tempo". Cada lista tem *Limpar seleção*.
- **Filtro de datas:** escolha o campo (prazo final, data de entrada ou data de conclusão) e o tipo: **dia**, **mês**, **ano** ou **período** (de/até). Aparece uma etiqueta com o filtro aplicado e o botão para removê-lo.
- **Atalhos:** os cartões do painel, os relatórios, as barras por setor e a faixa de alertas abrem a lista já filtrada, com chips para remover o recorte.
- O botão **Limpar** zera tudo.

## Divulgação e sigilo

Cada demanda tem um nível de divulgação:

| Nível | Quem vê |
|---|---|
| **Institucional** | todos os perfis e o telão |
| **Setorial** | administrador e pessoas do mesmo setor; nunca no telão |
| **Restrita** | administrador e pessoas do mesmo setor; nunca no telão |

> **Atenção (modo corporativo):** o navegador baixa todos os itens que a pessoa tem permissão de ler no SharePoint. Para o sigilo valer de verdade, as demandas Setoriais e Restritas precisam ser protegidas **no próprio SharePoint** (listas separadas ou permissão por item). Detalhes no `GUIA-TI.md`.

## Modo corporativo (Entra ID + SharePoint)

**Como funciona**
1. A pessoa entra com a conta da Sudeco (Microsoft Entra ID, pela biblioteca MSAL.js 3.28.1, já incluída em `vendor/`, com fluxo de redirecionamento).
2. O navegador acessa o Microsoft Graph **com a permissão da própria pessoa** (`Sites.Selected`, delegada). Não existe servidor nem segredo no código.
3. Os dados ficam em duas listas do site `https://sudeco.sharepoint.com/sites/Gabinete`:
   - `PIGD_Demandas`: as demandas (datas em texto `AAAA-MM-DD`, histórico em JSON).
   - `PIGD_Usuarios`: perfil, setor e situação (ativo/inativo) de cada pessoa. Quem não está na lista vê "acesso negado".
4. Gravações enviam só o que mudou, com checagem de ID duplicado na criação. O sistema relê as listas a cada 60 segundos e mostra o estado da sincronização no topo.
5. No modo corporativo as demandas **não** ficam no `localStorage`; só as preferências de configuração.

**O que a TI precisa fazer** (passo a passo completo no [`GUIA-TI.md`](GUIA-TI.md)):
- Registrar o aplicativo no Entra ID como página única (SPA), com o URI de redirecionamento do endereço acima.
- Conceder a permissão `Sites.Selected` e o consentimento do administrador.
- Criar as listas (o script [`provisionar-listas.ps1`](provisionar-listas.ps1), em PnP PowerShell, ajuda; ainda **não foi testado** em ambiente real).
- Entregar o `tenantId` e o `clientId`, que vão em [`pigd-config.js`](pigd-config.js):

```js
window.PIGD_CONFIG = {
  tenantId: '',          // ID do diretório (locatário)
  clientId: '',          // ID do aplicativo (cliente)
  site: 'https://sudeco.sharepoint.com/sites/Gabinete',
  listDemandas: 'PIGD_Demandas',
  listUsuarios: 'PIGD_Usuarios',
  scopes: ['Sites.Selected'],
  refreshSec: 60
};
```

Com `tenantId` e `clientId` vazios, o sistema roda em modo demonstração.

## Planilha tb_demandas e sincronização

[`modelos/PIGD-modelo-tb_demandas.xlsx`](modelos/PIGD-modelo-tb_demandas.xlsx) é o modelo da planilha de demandas para os servidores preencherem, com as abas *Instruções*, *tb_demandas* (colunas `ID_DEMANDA`, `TITULO`, `DESCRICAO`, `SETOR`, `RESPONSAVEL`, `DATA_ENTRADA`, `PRAZO_FINAL`, `PRIORIDADE`, `STATUS`, `OBSERVACAO`, `DATA_ATUALIZACAO`, `NIVEL_DIVULGACAO`) e *Listas* (valores permitidos).

Para a planilha e a lista do SharePoint ficarem sincronizadas **nos dois sentidos** (a pessoa cadastra pelo sistema ou pela planilha), o [`GUIA-POWER-AUTOMATE.md`](GUIA-POWER-AUTOMATE.md) descreve dois fluxos do Power Automate. A lista é a fonte da verdade, e uma comparação de conteúdo evita laços infinitos entre os dois fluxos. **Esses fluxos ainda não foram testados em ambiente real.**

## Estrutura do repositório

```
index.html                  # o sistema inteiro (gerado por build.sh; é o que o GitHub Pages publica)
pigd-config.js              # configuração do modo corporativo
vendor/                     # MSAL.js 3.28.1 (login Microsoft) e licença
src/
  a_core.js                 # constantes, regras de prazo, perfis, estado e dados de demonstração
  a2_logo.js                # logo da Sudeco
  a3_ms.js                  # login Microsoft, leitura e gravação nas listas do SharePoint
  a4_alarm.js               # faixa de alerta do painel e alerta em tela cheia do telão
  b_views.js                # painel, demandas, filtros, alertas, formulário
  c_views2.js               # relatórios, configurações, telão, integração, auditoria
  d_tv_init.js              # telão, ações de clique, eventos e inicialização
  style.css                 # estilos
build.sh                    # junta tudo em index.html e confere a sintaxe
modelos/                    # planilha modelo tb_demandas
GUIA-TI.md                  # implantação Entra ID + SharePoint (para a TI)
GUIA-POWER-AUTOMATE.md      # sincronização planilha ⇄ lista
provisionar-listas.ps1      # criação das listas (PnP PowerShell)
```

## Como alterar e publicar

```bash
# edite os arquivos em src/ e depois:
./build.sh                  # gera o index.html (precisa do Node.js só para conferir a sintaxe)

git add -A
git commit -m "descreva a mudança"
git push origin main        # o GitHub Pages republica em cerca de 1 minuto
```

O GitHub Pages precisa estar ligado em *Settings → Pages → Branch: main, pasta / (root)*. Depois de publicar, use **Ctrl+Shift+R** para o navegador carregar a versão nova.

Para testar localmente: `python3 -m http.server 8080` na pasta do projeto e abrir `http://localhost:8080/`.

## Limitações conhecidas

- **Não testado de verdade:** a conexão com o SharePoint (só com uma simulação do Graph), o script PowerShell e os fluxos do Power Automate.
- O **reconhecimento de alertas** fica salvo por navegador, não na lista do SharePoint. Duas pessoas podem dar ciência ao mesmo alerta separadamente.
- O **sigilo** de demandas Setoriais e Restritas no modo corporativo depende das permissões do SharePoint (veja a seção Divulgação e sigilo).
- **Integração com o SEI** (sei.sudeco.gov.br): não implementada. O SEI não oferece uma operação para listar os processos de uma unidade, então seria preciso um serviço intermediário. Decisão adiada.
- O alarme sonoro depende de um clique prévio na página (regra dos navegadores) e não toca fora do horário configurado.
- Dias úteis, feriados e calendários próprios dependem de decisão da gestão; os prazos hoje usam dias corridos.
