# Design: Sistema de Controle Financeiro Pessoal

**Data:** 2026-04-10  
**Status:** Aprovado

---

## Visão Geral

Sistema web de controle financeiro pessoal com suporte a múltiplos usuários, voltado inicialmente para uso próprio e com arquitetura preparada para comercialização futura (SaaS). Permite gerenciar receitas, despesas, cartões de crédito, financiamentos, previsões e recebe dicas personalizadas de IA com base nos dados financeiros do usuário.

**Stack:**
- Frontend: Angular 21 (Standalone Components, Signals, TailwindCSS, Angular Material, ApexCharts)
- Backend: Java 21 + Spring Boot (Monólito Modular com princípios hexagonais por módulo)
- Banco de dados: PostgreSQL
- IA: Claude API (Anthropic, modelo claude-haiku-4-5-20251001)

---

## Arquitetura Geral

```
┌─────────────────────────────────────────────┐
│           Angular 21 (Frontend)             │
│  Dashboard │ Transações │ Cartões │ IA Tips  │
└────────────────────┬────────────────────────┘
                     │ HTTPS / REST + JWT
┌────────────────────▼────────────────────────┐
│         Spring Boot (Backend)               │
│                                             │
│  ┌──────────┐ ┌─────────────┐ ┌──────────┐ │
│  │  users   │ │transactions │ │  cards   │ │
│  └──────────┘ └─────────────┘ └──────────┘ │
│  ┌──────────┐ ┌─────────────┐ ┌──────────┐ │
│  │financing │ │  forecasts  │ │    ai    │ │
│  └──────────┘ └─────────────┘ └──────────┘ │
│                                             │
│  Cada módulo: domain / application / infra  │
└────────────────────┬────────────────────────┘
                     │
         ┌───────────┴────────────┐
         │                        │
┌────────▼────────┐    ┌──────────▼───────┐
│   PostgreSQL    │    │  Claude API (IA)  │
└─────────────────┘    └──────────────────┘
```

### Camadas por módulo

Cada módulo segue a separação:

- **`domain`** — Entidades, interfaces (ports), regras de negócio puras. Sem dependência de Spring ou JPA.
- **`application`** — Use cases (serviços de aplicação) que orquestram o domínio via interfaces.
- **`infrastructure`** — Controllers REST, repositórios JPA, adaptadores externos (Claude API, parser CSV/OFX).

---

## Módulos do Backend

### `users`
Autenticação e gestão de usuários.
- Registro, login, perfil, troca de senha
- Emissão e validação de JWT (access + refresh token)
- Entidades: `User` (id, name, email, password_hash, role, created_at)

### `transactions`
Coração do sistema — centraliza todos os lançamentos financeiros reais.
- Lançamento manual de receitas e despesas
- Importação de extratos em CSV e OFX
- Transações recorrentes com geração automática (frequência: diária, semanal, mensal, anual)
- Categorização por categoria personalizada do usuário
- Entidades: `Transaction`, `Category`, `RecurringTransaction`

### `cards`
Controle de cartões de crédito.
- Cadastro de múltiplos cartões (nome, limite, dia de fechamento, dia de vencimento)
- Lançamentos com suporte a parcelamento (gera N `CardInstallment` automaticamente)
- Cálculo de fatura atual e faturas futuras
- Entidades: `CreditCard`, `CardTransaction`, `CardInstallment`

### `financing`
Controle de financiamentos com amortização.
- Cadastro com valor principal, taxa de juros, prazo e sistema de amortização (SAC ou Price)
- Geração automática das parcelas com breakdown de principal + juros
- Amortização extraordinária: recalcula saldo devedor e parcelas restantes
- Entidades: `Financing`, `FinancingInstallment`

### `forecasts`
Previsões financeiras.
- Projeção de saldo futuro com base em transações recorrentes e parcelas agendadas
- Orçamento mensal por categoria (limite configurado vs. gasto real)
- Lê dados dos outros módulos via interfaces (ports)
- Entidade própria: `BudgetCategory` (limite mensal por categoria — id, user_id, category_id, month, year, limit_amount)

### `ai`
Integração com Claude API para dicas financeiras personalizadas.
- Coleta snapshot financeiro do usuário (últimos 3 meses)
- Monta contexto e envia para Claude API
- Salva dicas geradas com histórico
- Rate limiting: máximo 3 gerações por dia por usuário
- Entidades: `AiTip` (id, user_id, content, generated_at, was_read)

---

## Frontend (Angular 21)

### Estrutura de diretórios

```
src/app/
├── core/
│   ├── auth/           # JWT interceptor, auth guard, auth service
│   ├── api/            # HTTP clients base
│   └── layout/         # Shell, sidebar, header
│
├── features/
│   ├── dashboard/      # Visão geral com gráficos e resumos
│   ├── transactions/   # Lista, formulário, importação, recorrentes
│   ├── cards/          # Cartões, lançamentos, faturas
│   ├── financing/      # Financiamentos, amortização
│   ├── forecasts/      # Projeção de saldo + orçamento por categoria
│   ├── ai-tips/        # Painel de dicas da IA
│   └── settings/       # Perfil, categorias, preferências
│
└── shared/
    ├── components/     # Botões, cards, tabelas, modais, charts
    └── pipes/          # Currency, date, percentage formatters
```

### Decisões técnicas

| Decisão | Escolha | Motivo |
|---|---|---|
| Componentes | Standalone Components | Padrão moderno Angular 21, sem NgModules |
| Estado | Signals | Nativo do Angular 21, suficiente para este porte |
| Roteamento | Lazy loading por feature | Performance — carrega só o necessário |
| Estilo | TailwindCSS | Estilização rápida e consistente |
| Componentes UI | Angular Material | Formulários, tabelas, navegação |
| Gráficos | ApexCharts | Leve, bonito, boa integração com Angular |

### Dashboard (tela principal)

Layout inspirado nas referências Figma/Behance — sidebar à esquerda, conteúdo central com:
- Cards de resumo: saldo atual, receita do mês, despesa do mês, economia
- Gráfico de linha: evolução de saldo nos últimos 6 meses
- Gráfico donut: despesas por categoria no mês atual
- Lista das últimas transações
- Card de dica da IA (resumida, com link para ver todas)
- Visão de faturas de cartões em aberto
- Barras de progresso do orçamento por categoria

**Menus da sidebar:** Dashboard, Transações, Cartões, Financiamentos, Previsões, Dicas IA, Configurações. *(Sem Inbox e Promos)*

---

## Banco de Dados (PostgreSQL)

### Modelo de dados

```sql
-- Usuários
users
  id UUID PK, name, email, password_hash, role, created_at

-- Categorias (por usuário)
categories
  id UUID PK, user_id FK, name, type (INCOME|EXPENSE), color, icon

-- Transações (hub central de lançamentos reais)
transactions
  id UUID PK, user_id FK, category_id FK
  type (INCOME|EXPENSE), amount, description, date, is_imported
  card_installment_id FK nullable
  financing_installment_id FK nullable
  recurring_transaction_id FK nullable

-- Transações recorrentes
recurring_transactions
  id UUID PK, user_id FK, category_id FK
  type, amount, description
  frequency (DAILY|WEEKLY|MONTHLY|YEARLY)
  start_date, end_date nullable, next_occurrence, is_active

-- Cartões de crédito
credit_cards
  id UUID PK, user_id FK, name, limit_amount
  closing_day, due_day, color, last_four_digits

-- Lançamentos no cartão (compra original)
card_transactions
  id UUID PK, credit_card_id FK, category_id FK
  description, amount, date, total_installments

-- Parcelas do cartão
card_installments
  id UUID PK, card_transaction_id FK
  installment_number, amount, due_date, is_paid
  transaction_id FK nullable  -- preenchido quando pago

-- Financiamentos
financings
  id UUID PK, user_id FK, name
  principal_amount, interest_rate, total_installments
  start_date, amortization_type (SAC|PRICE)
  remaining_balance, is_active

-- Parcelas do financiamento
financing_installments
  id UUID PK, financing_id FK
  installment_number, due_date
  principal_amount, interest_amount, total_amount
  is_paid, transaction_id FK nullable  -- preenchido quando pago

-- Orçamento por categoria
budget_categories
  id UUID PK, user_id FK, category_id FK
  month, year, limit_amount

-- Dicas da IA
ai_tips
  id UUID PK, user_id FK, content TEXT
  generated_at, was_read
```

**Isolamento multi-usuário:** todo objeto financeiro possui `user_id`. Todas as queries filtram por usuário — nenhum dado vaza entre contas.

**Rastreabilidade:** `Transaction` centraliza todos os pagamentos reais. Quando uma parcela (cartão ou financiamento) é paga, gera-se uma `Transaction` e a FK correspondente é preenchida.

---

## Integração com IA (Claude API)

### Fluxo

```
Usuário clica "Gerar dicas"
        ↓
AiService coleta contexto financeiro do usuário
        ↓
Monta prompt estruturado com dados dos últimos 3 meses
        ↓
Chama Claude API (claude-haiku-4-5-20251001)
        ↓
Salva resposta em ai_tips com timestamp
        ↓
Exibe no frontend (card no dashboard + página dedicada)
```

### Contexto enviado para a IA

- Receita total e despesa total por mês (últimos 3 meses)
- Top 5 categorias com maior gasto
- Percentual de gasto vs. limite nos orçamentos configurados
- Parcelas de cartão e financiamentos nos próximos 60 dias
- Saldo projetado para os próximos 30 dias
- Lista de dicas já geradas (para evitar repetição)

### Regras

- Geração sob demanda (botão explícito do usuário)
- Rate limiting: máximo 3 gerações por dia por usuário
- Histórico de dicas salvo e consultável
- Modelo: `claude-haiku-4-5-20251001` (menor custo por token)

---

## Autenticação e Segurança

### Fluxo JWT

```
Login/Registro
     ↓
Spring Security valida credenciais
     ↓
Gera accessToken (15 min) + refreshToken (7 dias)
     ↓
Frontend: accessToken em memória, refreshToken em cookie httpOnly
     ↓
Interceptor Angular injeta Bearer token em cada requisição
     ↓
Spring extrai userId do JWT e filtra dados por usuário
```

### Medidas de segurança

| Área | Medida |
|---|---|
| Senha | bcrypt com salt (Spring Security) |
| Token | JWT access (15min) + refresh httpOnly cookie (imune a XSS) |
| CORS | Apenas domínio do frontend autorizado |
| Rate limiting | Login: 5 tentativas, bloqueio temporário; IA: 3x/dia |
| Validação | Bean Validation (`@Valid`) em todos os DTOs |
| SQL Injection | Zero SQL nativo — apenas JPA/JPQL com parâmetros |
| Roles | `ROLE_USER` (padrão) e `ROLE_ADMIN` (gestão SaaS futura) |

---

## Resumo das Decisões

| Aspecto | Decisão |
|---|---|
| Arquitetura | Monólito Modular + princípios hexagonais por módulo |
| Backend | Java 21 + Spring Boot, 6 módulos (users, transactions, cards, financing, forecasts, ai) |
| Frontend | Angular 21, Standalone Components, Signals, TailwindCSS, Angular Material, ApexCharts |
| Banco | PostgreSQL com isolamento por user_id |
| Autenticação | JWT access + refresh httpOnly com Spring Security |
| IA | Claude API (claude-haiku-4-5-20251001), sob demanda, rate limiting 3x/dia |
| Financiamentos | SAC e Price com amortização extraordinária |
| Cartões | Múltiplos cartões, parcelamento automático, fatura por ciclo |
| Transações | Manual + importação CSV/OFX + recorrentes automáticas |
| Previsões | Projeção de saldo futuro + orçamento mensal por categoria |
