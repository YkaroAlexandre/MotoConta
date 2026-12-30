# MotoConta 🏍️💰

Aplicativo web (PWA) de **controle financeiro** — para o dia a dia de casa e para quem trabalha
na rua (entregador, vendedor, autônomo). Instala na tela do celular igual app de verdade,
funciona **sem internet** e os dados ficam salvos **no próprio aparelho**
(sem conta, sem servidor, sem custo).

## O que ele faz

- 🏍️ **Rodadas do dia** — registra o ganho e o **km inicial/final do odômetro**; o app calcula quantos km rodou e o **R$/km automático**
- 💸 **Extrato (entradas e saídas)** — entradas: salário, gorjeta, bônus, vendas… | saídas: transporte, alimentação, lazer, igreja, presente…
- 💳 **Parcelas de cartão** — compra parcelada vira lançamentos mês a mês, com barra de progresso,
  botão "Pagar parcela" e "Quitar"
- 🏦 **Financiamentos** — mesmo controle das parcelas, separado do cartão
- 📌 **Gastos fixos** — aluguel, plano de celular, seguro… repetem todo mês e você marca o que já pagou
- 🏦 **Valores guardados** — crie objetivos (reserva de emergência, investimento, moto nova) com meta em R$, registre aportes e retiradas com histórico
- 📊 **Relatórios** — escolha o mês (navegue entre eles) ou a semana (domingo a sábado, com os 7
  dias) e veja ganhos, gastos, saldo e R$/km, com comparativo de 6 meses
- 🎯 **Margem real por km** — informe o preço da gasolina e a média km/L da moto (+ manutenção por km)
  e veja quanto REALMENTE sobra por km rodado
- 🎫 **Passe da plataforma** — dois tipos: o **passe diário** (cartão na tela de Rodadas, uma vez
  por dia) e o **passe por valor** (campo opcional em cada rodada, em R$ ou % do ganho). O app
  desconta os dois dos ganhos no painel, nos relatórios e no saldo
- 💰 **Quanto guardar dos ganhos** — o painel calcula, a partir dos km rodados no mês, quanto apartar
  para combustível e manutenção (e quanto sobra de lucro real); cada rodada também mostra a reserva
- ⬇️ **Backup** — exporta e restaura todos os dados em um arquivo JSON
- 🌗 **Tema claro e escuro** — alterne no botão de sol/lua do topo (a preferência fica salva no aparelho)

## Como usar no celular

1. Abra o aplicativo no navegador do celular (veja "Como rodar" abaixo)
2. **Android (Chrome):** menu ⋮ → **"Instalar app"** ou **"Adicionar à tela inicial"**
3. **iPhone (Safari):** botão **Compartilhar** → **"Adicionar à Tela de Início"**
4. Pronto: o ícone do MotoConta fica na tela inicial e abre em tela cheia, funciona até sem internet

> Dica: comece em **☰ → Ajustes e backup** cadastrando o **preço da gasolina (R$/L)**, a
> **média km/L da moto** e o **custo de manutenção (R$/km)**. Se quiser considerar um saldo que
> você já tinha, lance uma entrada **"Ajuste de saldo"** no Extrato. Depois é só lançar as rodadas do dia a dia.

## Como rodar no computador (para testar)

```bash
npm install     # só na primeira vez
npm run dev     # abre em http://localhost:5173
```

No celular na mesma rede Wi-Fi, abra o endereço que aparece no terminal
(ex.: `http://192.168.0.15:5173`) — o Vite já fica acessível na rede (`--host`).

## Como publicar (para instalar de qualquer lugar)

O app precisa de um endereço HTTPS. Opções gratuitas:

- **Vercel / Netlify:** suba a pasta, mande rodar o build (`npm run build`, pasta `dist`) e pronto
- **GitHub Pages:** publique a pasta `dist` após o build

Depois é só abrir a URL no celular e instalar (passo acima).

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | roda em modo desenvolvimento (com hot-reload) |
| `npm run build` | gera a versão de produção na pasta `dist` (inclui o PWA) |
| `npm run preview` | testa a versão de produção localmente |

## Importante saber

- Os dados ficam salvos **apenas no navegador/aparelato** onde você lança. Se limpar os dados
  do navegador ou trocar de celular, **faça backup antes** (Mais → Ajustes e backup → Baixar backup)
  e restaure no aparelho novo.
- Parcelas e financiamentos: informe o **valor total** e o **nº de parcelas** — ou, no
  financiamento, informe também o **valor da parcela** (o valor fixo com juros) e o app usa ele
  no lugar da divisão. Se souber só a parcela e o nº, o total é calculado; se souber o total e a
  parcela, o nº é calculado.
- Gastos fixos entram no saldo do mês automaticamente; marque "✓ Pago" quando quitar.
