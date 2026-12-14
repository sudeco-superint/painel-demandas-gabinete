# PIGD - cria as listas PIGD_Demandas e PIGD_Usuarios no site do SharePoint.
# Requisitos: PowerShell 7 e o módulo PnP.PowerShell (Install-Module PnP.PowerShell).
# Uso: .\provisionar-listas.ps1 -SiteUrl "https://TENANT.sharepoint.com/sites/PIGD"
# ATENÇÃO: script não executado em ambiente real. Rode primeiro em um site de teste e confira as colunas.
param([Parameter(Mandatory=$true)][string]$SiteUrl)
Connect-PnPOnline -Url $SiteUrl -Interactive

function Novo-Campo($lista,$xml){ Add-PnPFieldFromXml -List $lista -FieldXml $xml | Out-Null }
function Escolha($nome,$opcoes,$padrao){
  $c = ($opcoes | ForEach-Object { "<CHOICE>$_</CHOICE>" }) -join ''
  $d = if($padrao){"<Default>$padrao</Default>"}else{""}
  return "<Field Type=`"Choice`" DisplayName=`"$nome`" Name=`"$nome`" StaticName=`"$nome`" Format=`"Dropdown`" FillInChoice=`"FALSE`">$d<CHOICES>$c</CHOICES></Field>"
}
function Texto($nome){ "<Field Type=`"Text`" DisplayName=`"$nome`" Name=`"$nome`" StaticName=`"$nome`" MaxLength=`"255`" />" }
function Multi($nome){ "<Field Type=`"Note`" DisplayName=`"$nome`" Name=`"$nome`" StaticName=`"$nome`" RichText=`"FALSE`" NumLines=`"8`" />" }

$setores = 'Gabinete','Planejamento e Orçamento','Tecnologia da Informação','Administração','Jurídico','Comunicação','Gestão de Pessoas','Fiscalização e Controle'

# ---- PIGD_Demandas ----
New-PnPList -Title "PIGD_Demandas" -Template GenericList -EnableVersioning -OnQuickLaunch | Out-Null
Set-PnPField -List "PIGD_Demandas" -Identity "Title" -Values @{ Title="ID_DEMANDA"; Required=$true } | Out-Null
Set-PnPField -List "PIGD_Demandas" -Identity "Title" -Values @{ Indexed=$true } | Out-Null
Set-PnPField -List "PIGD_Demandas" -Identity "Title" -Values @{ EnforceUniqueValues=$true } | Out-Null
Novo-Campo "PIGD_Demandas" (Texto "Demanda")
Novo-Campo "PIGD_Demandas" (Multi "Descricao")
Novo-Campo "PIGD_Demandas" (Texto "Setor")
Novo-Campo "PIGD_Demandas" (Texto "Responsavel")
Novo-Campo "PIGD_Demandas" (Texto "DataEntrada")
Novo-Campo "PIGD_Demandas" (Texto "PrazoFinal")
Novo-Campo "PIGD_Demandas" (Escolha "Prioridade" @('Baixa','Média','Alta','Urgente') 'Média')
Novo-Campo "PIGD_Demandas" (Escolha "Status" @('Não iniciada','Em andamento','Aguardando terceiros','Suspensa','Concluída') 'Não iniciada')
Novo-Campo "PIGD_Demandas" (Multi "Observacao")
Novo-Campo "PIGD_Demandas" (Escolha "NivelDivulgacao" @('INSTITUCIONAL','SETORIAL','RESTRITA') $null)
Novo-Campo "PIGD_Demandas" (Texto "DataConclusao")
Novo-Campo "PIGD_Demandas" (Multi "Historico")

# ---- PIGD_Usuarios ----
New-PnPList -Title "PIGD_Usuarios" -Template GenericList -EnableVersioning -OnQuickLaunch | Out-Null
Set-PnPField -List "PIGD_Usuarios" -Identity "Title" -Values @{ Title="Conta (UPN)"; Required=$true } | Out-Null
Novo-Campo "PIGD_Usuarios" (Texto "Nome")
Novo-Campo "PIGD_Usuarios" (Escolha "Perfil" @('Administrador','Gestor','Colaborador','Visualizador') 'Colaborador')
Novo-Campo "PIGD_Usuarios" (Escolha "Setor" $setores $null)
Novo-Campo "PIGD_Usuarios" (Escolha "Ativo" @('Sim','Não') 'Sim')

Write-Host "Listas criadas. Cadastre ao menos um Administrador em PIGD_Usuarios (Title = UPN da conta)."
