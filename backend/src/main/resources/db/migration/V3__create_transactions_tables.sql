-- V3__create_transactions_tables.sql

-- Categorias (por usuário — receita ou despesa)
CREATE TABLE categories (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(100) NOT NULL,
    type        VARCHAR(10)  NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    color       VARCHAR(7)   NOT NULL DEFAULT '#6366f1',
    icon        VARCHAR(50)  NOT NULL DEFAULT 'label',
    CONSTRAINT uq_category_user_name UNIQUE (user_id, name)
);

CREATE INDEX idx_categories_user ON categories(user_id);

-- Transações recorrentes (schema para Fase 2; geração automática em Fase futura)
CREATE TABLE recurring_transactions (
    id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id       UUID         REFERENCES categories(id) ON DELETE SET NULL,
    type              VARCHAR(10)  NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    amount            NUMERIC(15,2) NOT NULL CHECK (amount > 0),
    description       VARCHAR(255) NOT NULL,
    frequency         VARCHAR(10)  NOT NULL CHECK (frequency IN ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY')),
    start_date        DATE         NOT NULL,
    end_date          DATE,
    next_occurrence   DATE         NOT NULL,
    is_active         BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_recurring_user ON recurring_transactions(user_id);

-- Transações (hub central de lançamentos reais)
CREATE TABLE transactions (
    id                          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id                 UUID          REFERENCES categories(id) ON DELETE SET NULL,
    type                        VARCHAR(10)   NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    amount                      NUMERIC(15,2) NOT NULL CHECK (amount > 0),
    description                 VARCHAR(255)  NOT NULL,
    date                        DATE          NOT NULL,
    is_imported                 BOOLEAN       NOT NULL DEFAULT FALSE,
    card_installment_id         UUID, -- FK será adicionada em migration futura (create_cards_tables)
    financing_installment_id    UUID, -- FK será adicionada em migration futura (create_financings_tables)
    recurring_transaction_id    UUID          REFERENCES recurring_transactions(id) ON DELETE SET NULL
);

CREATE INDEX idx_transactions_user       ON transactions(user_id);
CREATE INDEX idx_transactions_user_date  ON transactions(user_id, date DESC);
CREATE INDEX idx_transactions_category   ON transactions(category_id);
CREATE INDEX idx_transactions_card_installment      ON transactions(card_installment_id)      WHERE card_installment_id IS NOT NULL;
CREATE INDEX idx_transactions_financing_installment ON transactions(financing_installment_id) WHERE financing_installment_id IS NOT NULL;
CREATE INDEX idx_recurring_next_occurrence ON recurring_transactions(next_occurrence) WHERE is_active = TRUE;
