# MotoConta — Checkpoints

Snapshots do código-fonte completo do app (sem `node_modules` e `dist`).
Para criar um novo: pedir ao assistente "marque um checkpoint" ou rodar:

```powershell
# na pasta do projeto (PowerShell)
$stamp = Get-Date -Format 'yyyy-MM-dd_HHmm'
$items = Get-ChildItem -Force | Where-Object { $_.Name -notin @('node_modules','dist','dev-dist','checkpoints','.git') }
Compress-Archive -LiteralPath $items.FullName -DestinationPath "checkpoints\checkpoint_$stamp.zip"
```

## Histórico

| Arquivo | Data | Descrição |
|---|---|---|
| `checkpoint_2026-12-29_2035.zip` | 29/12/2026 20:35 | **v1.0 — primeiro checkpoint.** App completo: rodadas com odômetro (km inicial/final), Extrato (entradas/saídas com categoria Salário), parcelas de cartão e financiamentos, gastos fixos mensais, Poupança/valores guardados, relatórios semanais/mensais, tema claro/escuro, custos por km (gasolina R$/L + km/L + manutenção), backup/restauração JSON. |

## Como restaurar um checkpoint

1. Extraia o `.zip` para uma pasta (ex.: na Área de Trabalho)
2. Abra um terminal nessa pasta e rode `npm install`
3. `npm run dev` (testar) ou `npm run build` (gerar versão final em `dist/`)

> Os dados lançados no app ficam no navegador do celular/computador (IndexedDB),
> separados do código. Para não perdê-los, exporte o backup em **☰ → Ajustes e backup**
> antes de restaurar um checkpoint antigo.
