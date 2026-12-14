# PIGD · Sincronização automática planilha ⇄ lista (Power Automate)

**Por que a linha não apareceu:** o painel lê e grava na lista `PIGD_Demandas`. A planilha `tb_demandas` é outro arquivo, e hoje nada liga os dois. Dois fluxos do Power Automate resolvem isso nos dois sentidos, sem ninguém precisar fazer nada. Os conectores usados (SharePoint e Excel Online) já estão incluídos no Microsoft 365.

**Regra de ouro:** a **lista é a fonte oficial**. Os dois fluxos copiam as mudanças de um lado para o outro, e **só gravam quando os dados realmente mudaram**. É isso que impede o vai e vem infinito.

| Planilha (`tb_demandas`) | Lista (`PIGD_Demandas`) |
|---|---|
| ID_DEMANDA | Title |
| TITULO | Demanda |
| DESCRICAO | Descricao |
| SETOR | Setor |
| RESPONSAVEL | Responsavel |
| DATA_ENTRADA | DataEntrada (texto AAAA-MM-DD) |
| PRAZO_FINAL | PrazoFinal (texto AAAA-MM-DD) |
| PRIORIDADE | Prioridade |
| STATUS | Status |
| OBSERVACAO | Observacao |
| NIVEL_DIVULGACAO | NivelDivulgacao |
| DATA_ATUALIZACAO | (não grava na lista; o fluxo 2 preenche com a data da última alteração) |

`DataConclusao` e `Historico` existem só na lista. Os fluxos não apagam esses campos.

**Pré-requisitos**
- Renomeie o arquivo na pasta para **`tb_demandas.xlsx`** e mantenha a tabela do Excel com o nome `tb_demandas`.
- Toda linha da planilha precisa ter `ID_DEMANDA` preenchido e único (a célula fica destacada quando falta). Linhas sem ID são ignoradas.
- Crie os fluxos com uma conta **de serviço** da TI (não pessoal), com acesso de edição ao site do Gabinete.

---

## Fluxo 1: Planilha → Lista ("PIGD · Planilha para Lista")

**Gatilho:** SharePoint → *Quando um arquivo é criado ou modificado (somente propriedades)*
- Site: `https://sudeco.sharepoint.com/sites/Gabinete` · Biblioteca: Documentos Compartilhados · Pasta: `/Banco de dados Painéis`
- Configurações (⋯ → Configurações): **Controle de simultaneidade = 1** e **Condição do gatilho**:
  `@equals(triggerOutputs()?['body/{FilenameWithExtension}'],'tb_demandas.xlsx')`

**Ação 1:** Excel Online (Business) → *Listar linhas presentes em uma tabela*
- Local: site do Gabinete · Biblioteca: Documentos Compartilhados · Arquivo: `/Banco de dados Painéis/tb_demandas.xlsx` · Tabela: `tb_demandas`
- Avançado → **Formato de DataHora = ISO 8601**.

**Ação 2:** *Aplicar a cada* sobre `value` (em ⋯ → Configurações: **Controle de simultaneidade = 1**). Dentro dele:

1. **Condição:** `ID_DEMANDA` não está vazio. `@not(empty(items('Aplicar_a_cada')?['ID_DEMANDA']))`. Tudo o que segue vai no ramo **Sim**.
2. SharePoint → *Obter itens* · Lista `PIGD_Demandas` · Consulta de filtro: `Title eq '@{items('Aplicar_a_cada')?['ID_DEMANDA']}'` · Contagem máxima: 1.
3. **Compor** `linhaPlanilha`:
```
@concat(items('Aplicar_a_cada')?['TITULO'],'|',items('Aplicar_a_cada')?['DESCRICAO'],'|',items('Aplicar_a_cada')?['SETOR'],'|',items('Aplicar_a_cada')?['RESPONSAVEL'],'|',take(string(items('Aplicar_a_cada')?['DATA_ENTRADA']),10),'|',take(string(items('Aplicar_a_cada')?['PRAZO_FINAL']),10),'|',items('Aplicar_a_cada')?['PRIORIDADE'],'|',items('Aplicar_a_cada')?['STATUS'],'|',items('Aplicar_a_cada')?['OBSERVACAO'],'|',items('Aplicar_a_cada')?['NIVEL_DIVULGACAO'])
```
4. **Condição:** `@equals(length(body('Obter_itens')?['value']),0)`
   - **Sim (não existe na lista):** SharePoint → *Criar item* em `PIGD_Demandas`:
     - Title = `ID_DEMANDA` · Demanda = `TITULO` · Descricao = `DESCRICAO` · Setor = `SETOR` · Responsavel = `RESPONSAVEL`
     - DataEntrada = `@take(string(items('Aplicar_a_cada')?['DATA_ENTRADA']),10)`
     - PrazoFinal = `@take(string(items('Aplicar_a_cada')?['PRAZO_FINAL']),10)`
     - Prioridade = `PRIORIDADE` · Status = `STATUS` · Observacao = `OBSERVACAO` · NivelDivulgacao = `NIVEL_DIVULGACAO`
     - DataConclusao = `@if(equals(items('Aplicar_a_cada')?['STATUS'],'Concluída'),convertFromUtc(utcNow(),'E. South America Standard Time','yyyy-MM-dd'),'')`
     - Historico = `[]`
   - **Não (já existe):** **Compor** `linhaLista` com o mesmo padrão, usando `first(body('Obter_itens')?['value'])?['Demanda']`, `['Descricao']`, `['Setor']`, `['Responsavel']`, `['DataEntrada']`, `['PrazoFinal']`, `['Prioridade']`, `['Status']`, `['Observacao']`, `['NivelDivulgacao']`, nesta mesma ordem, separados por `'|'`.
     Depois uma **Condição** `@not(equals(outputs('linhaPlanilha'),outputs('linhaLista')))`:
     - **Sim:** SharePoint → *Atualizar item* (ID = `first(body('Obter_itens')?['value'])?['ID']`) com os mesmos campos do "Criar item". Em DataConclusao use:
       `@if(equals(items('Aplicar_a_cada')?['STATUS'],'Concluída'),if(empty(first(body('Obter_itens')?['value'])?['DataConclusao']),convertFromUtc(utcNow(),'E. South America Standard Time','yyyy-MM-dd'),first(body('Obter_itens')?['value'])?['DataConclusao']),'')`
       Deixe **Historico** em branco para não apagar o histórico do painel.
     - **Não:** não faça nada.

---

## Fluxo 2: Lista → Planilha ("PIGD · Lista para Planilha")

**Gatilho:** SharePoint → *Quando um item é criado ou modificado* · Lista `PIGD_Demandas`. Em Configurações: **Controle de simultaneidade = 1**.

1. Excel Online → *Listar linhas presentes em uma tabela* (mesmo arquivo e tabela) · Avançado → **Consulta de filtro**: `ID_DEMANDA eq '@{triggerOutputs()?['body/Title']}'` · **Contagem de principais: 1** · Formato de DataHora = ISO 8601.
2. **Compor** `linhaLista` (campos do gatilho, na mesma ordem do fluxo 1): `triggerOutputs()?['body/Demanda']`, `['body/Descricao']`, `['body/Setor']`, `['body/Responsavel']`, `['body/DataEntrada']`, `['body/PrazoFinal']`, `['body/Prioridade/Value']`, `['body/Status/Value']`, `['body/Observacao']`, `['body/NivelDivulgacao/Value']`, separados por `'|'`.
3. **Condição:** `@equals(length(body('Listar_linhas')?['value']),0)`
   - **Sim:** Excel → *Adicionar uma linha a uma tabela* com `ID_DEMANDA` = `Title`, os demais campos mapeados como na tabela do início deste guia e `DATA_ATUALIZACAO` = `@convertFromUtc(triggerOutputs()?['body/Modified'],'E. South America Standard Time','dd/MM/yyyy HH:mm')`.
   - **Não:** **Compor** `linhaPlanilha` com o mesmo padrão do fluxo 1 (sobre `first(body('Listar_linhas')?['value'])`). Depois, **Condição** `@not(equals(outputs('linhaPlanilha'),outputs('linhaLista')))`. Se **Sim**, Excel → *Atualizar uma linha* (Coluna-chave `ID_DEMANDA`, Valor da chave = `Title`) com os mesmos campos e `DATA_ATUALIZACAO`. Se **Não**, nada.

> `DATA_ATUALIZACAO` fica **fora** da comparação de propósito. Se ela entrasse, cada gravação do fluxo dispararia o outro fluxo para sempre.

---

## Como testar (nesta ordem)
1. Adicione uma linha na planilha com ID novo (ex.: `DEM-2026-0900`). Em até 1 a 5 minutos o item aparece na lista e, depois, no painel (que se atualiza a cada 60 s).
2. Crie uma demanda **pelo painel**. Em alguns minutos a linha nova aparece na planilha.
3. Edite o status de uma demanda na planilha e confira a mudança no painel; faça o contrário também.
4. Confira o **histórico de execuções** dos dois fluxos: não pode haver uma sequência sem fim de execuções iguais.

## Limites que você precisa conhecer
- **Não é instantâneo:** o Power Automate leva de 1 a 5 minutos para perceber a mudança.
- **Arquivo em uso:** se alguém estiver com a planilha aberta, as ações do Excel podem falhar e o fluxo tenta de novo. Ative a **nova tentativa** nas ações do Excel.
- **Datas:** na planilha, mantenha as colunas de data como **Data** ou texto `AAAA-MM-DD`. Se a data da planilha vier como número (ex.: 46010), confira se o formato ISO 8601 foi ativado na ação do Excel.
- **Edição simultânea do mesmo campo** pelos dois lados: vale a última gravação.
- **Valores fora da lista** (um setor ou prioridade digitado errado na planilha) fazem o fluxo falhar naquela linha. As validações da planilha modelo reduzem isso. Revise as falhas no histórico de execuções.
