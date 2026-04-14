# Design: Fase 4 — Previsões e Orçamento

**Data:** 2026-04-13
**Status:** Aprovado

---

## Contexto

Fase 4 do ControleFinanceiro. Fases 1 (auth), 2 (transações), 3 (cartões) estão concluídas.
Esta fase adiciona o módulo `forecasts`: projeção de saldo futuro para os próximos 6 meses e orçamento mensal fixo por categoria.

---

## Decisões de Design

| Decisão | Escolha |
|---------|---------|
| Escopo da projeção | 6 meses à frente |
| Fontes da projeção | Transações recorrentes MONTHLY/YEARLY + faturas de cartão (`card_installments`) |
| Limites de orçamento | Fixos por categoria (mesmos para todos os meses) |
| Configuração de orçamento | Dialog/modal com select de categoria + valor |
| Layout da página `/forecasts` | Split view: gráfico à esquerda, orçamentos à direita |
| Arquitetura | Módulo dedicado `forecasts` com injeção direta dos repositórios de outros módulos |

---

## Modelo de Dados

### V5 Migration — 1 nova tabela

```sql
CREATE TABLE budget_categories (
    id            UUID          PRIMARY KEY,
    user_id       UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id   UUID          NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    limit_amount  NUMERIC(15,2) NOT NULL CHECK (limit_amount > 0),
    CONSTRAINT uq_budget_user_category UNIQUE (user_id, category_id)
);
CREATE INDEX idx_budget_user ON budget_categories(user_id);
```

Sem coluna de mês/ano — o limite é o mesmo para todos os meses. O gasto real é calculado dinamicamente consultando `transactions` do mês corrente.

A projeção não persiste dados — é calculada em memória a cada chamada.

---

## Backend

### Arquivos a criar

```
backend/src/main/resources/db/migration/
  V5__create_budget_categories_table.sql

backend/src/main/java/com/controle/financeiro/modules/forecasts/
  domain/
    BudgetCategory.java
    BudgetCategoryRepository.java

  application/
    BudgetService.java
    BudgetServiceImpl.java
    ProjectionService.java
    ProjectionServiceImpl.java
    dto/
      BudgetCategoryRequest.java       (categoryId, limitAmount)
      BudgetCategoryResponse.java      (id, categoryId, categoryName, limitAmount, spentAmount)
      ProjectionMonthResponse.java     (year, month, projectedBalance, recurringIncome,
                                        recurringExpense, cardBills)
      ProjectionResponse.java          (currentBalance, months: List<ProjectionMonthResponse>)

  infrastructure/
    BudgetCategoryJpaEntity.java
    BudgetCategoryJpaRepository.java
    BudgetCategoryRepositoryAdapter.java
    ForecastController.java

backend/src/test/java/.../modules/forecasts/
  application/
    BudgetServiceImplTest.java
    ProjectionServiceImplTest.java
  infrastructure/
    ForecastControllerTest.java
```

### Arquivos a modificar

| Arquivo | Mudança |
|---------|---------|
| `GlobalExceptionHandler.java` | Adicionar `BUDGET_NOT_FOUND` ao conjunto NOT_FOUND_CODES |

### Endpoints REST

| Método | URL | Descrição |
|--------|-----|-----------|
| GET | `/api/forecasts/projection` | Saldo projetado dos próximos 6 meses |
| GET | `/api/forecasts/budgets` | Lista orçamentos + gasto real do mês atual |
| POST | `/api/forecasts/budgets` | Cria ou atualiza limite de uma categoria |
| DELETE | `/api/forecasts/budgets/{categoryId}` | Remove limite de uma categoria |

### Lógica da projeção

`ProjectionServiceImpl` injeta diretamente:
- `TransactionRepository` — para calcular saldo atual (soma de todas as transações até hoje)
- `RecurringTransactionRepository` — recorrentes ativas para projetar receitas/despesas futuras
- `CardInstallmentRepository` — parcelas de cartão agrupadas por `competence_year/month`

**Algoritmo:**
1. `currentBalance` = soma de INCOME − soma de EXPENSE de todas as transactions até hoje
2. Para cada um dos próximos 6 meses (mês atual + 1 até mês atual + 6):
   - `recurringIncome` = soma das recorrentes INCOME que caem naquele mês
     - MONTHLY: todas as ativas
     - YEARLY: só as cujo `start_date.month == mês_alvo` e `is_active`
   - `recurringExpense` = mesmo critério para EXPENSE
   - `cardBills` = soma dos `card_installments.amount` onde `competence_year == ano` e `competence_month == mês`
   - `projectedBalance` = balance_do_mês_anterior + recurringIncome − recurringExpense − cardBills
3. Retorna lista de `ProjectionMonthResponse` com os 6 meses

Recorrentes DAILY e WEEKLY são ignoradas (granularidade inadequada para visão mensal).

---

## Frontend

### Arquivos a criar

```
frontend/src/app/core/models/forecast.model.ts
frontend/src/app/core/services/forecast.service.ts
frontend/src/app/features/forecasts/forecasts.component.ts
```

### Arquivos a modificar

| Arquivo | Mudança |
|---------|---------|
| `app.routes.ts` | Adicionar rota `/forecasts` com lazy loading |

### Layout da página `/forecasts` — split view

```
┌─────────────────────────────────────────────────────────┐
│  Previsões                                              │
├──────────────────────────┬──────────────────────────────┤
│  PROJEÇÃO DE SALDO       │  ORÇAMENTO — MAIO            │
│  ┌────────────────────┐  │  Alimentação  ████████░  81% │
│  │  ▐█ ▐█ ▐█ ░█ ░█ ░█│  │  R$650 / R$800               │
│  │  M  J  J  A  S  O │  │                              │
│  └────────────────────┘  │  Lazer        ██████████ 130%│
│                          │  R$520 / R$400               │
│  Atual   3m     6m       │                              │
│  R$4.2K  R$5.1K R$6.8K  │  Transporte   ████████░  83% │
│                          │  R$290 / R$350               │
│                          │                              │
│                          │  [+ Definir orçamento]       │
└──────────────────────────┴──────────────────────────────┘
```

**Painel esquerdo (projeção):**
- Gráfico de barras ApexCharts com os próximos 6 meses
- Barras amarelas (`#fff27a`) para meses passados/atual, roxas (`#8b85c1`) para meses futuros
- 3 chips de resumo: saldo atual, em 3 meses, em 6 meses

**Painel direito (orçamento do mês atual):**
- Barra de progresso por categoria com limite definido
- Verde < 80%, amarelo 80–99%, vermelho ≥ 100%
- Exibe `R$X gastos / R$Y limite`
- Categorias sem limite definido não aparecem
- Botão `+ Definir orçamento` abre dialog
- Dialog: select de categorias EXPENSE + campo de valor

---

## Padrões a seguir

- Domain: POJOs sem Spring/JPA, dois construtores (criação / reconstrução)
- JPA: `Persistable<UUID>`, `from()` e `newEntity()` factory methods
- Service tests: `@ExtendWith(MockitoExtension.class)` + `@Mock` + `@InjectMocks`
- Controller tests: `@WebMvcTest` + `@Import(SecurityConfig.class)` + `@MockBean`
- Frontend: standalone components, `inject()`, `signal()`, `computed()`, lazy routes

---

## Ordem de Implementação

1. V5 migration — tabela `budget_categories`
2. BudgetCategory domain + application + testes
3. BudgetCategory infrastructure + ForecastController (endpoints de budget) + testes
4. ProjectionService domain + application + testes
5. ForecastController (endpoint de projection)
6. Frontend: `forecast.model.ts` + `forecast.service.ts`
7. Frontend: `forecasts.component.ts` (split view completo)
8. Rota `/forecasts` em `app.routes.ts`

---

## Verificação

- [ ] Backend sobe sem erros (Flyway V5 aplicada)
- [ ] `POST /api/forecasts/budgets` cria orçamento; `GET /api/forecasts/budgets` retorna com `spentAmount` correto
- [ ] `DELETE /api/forecasts/budgets/{categoryId}` remove
- [ ] `GET /api/forecasts/projection` retorna 6 meses com balances calculados corretamente
- [ ] Mês com recorrente MONTHLY reflete na projeção
- [ ] Mês com parcela de cartão deduz da projeção
- [ ] Todos os testes passam (`mvn test`)
- [ ] `/forecasts` renderiza gráfico + orçamentos
- [ ] Dialog de orçamento cria/atualiza limite
- [ ] Progress bars mudam de cor corretamente (verde/amarelo/vermelho)
