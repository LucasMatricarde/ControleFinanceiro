-- V4__create_credit_cards_tables.sql

-- Cartões de crédito do usuário
CREATE TABLE credit_cards (
    id              UUID          PRIMARY KEY,
    user_id         UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(100)  NOT NULL,
    closing_day     INT           NOT NULL CHECK (closing_day BETWEEN 1 AND 28),
    due_day         INT           NOT NULL CHECK (due_day BETWEEN 1 AND 28),
    credit_limit    NUMERIC(15,2) NOT NULL CHECK (credit_limit > 0),
    created_at      TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_credit_cards_user ON credit_cards(user_id);

-- Registro original da compra no cartão
CREATE TABLE card_purchases (
    id                  UUID          PRIMARY KEY,
    card_id             UUID          NOT NULL REFERENCES credit_cards(id) ON DELETE CASCADE,
    user_id             UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id         UUID          REFERENCES categories(id) ON DELETE SET NULL,
    total_amount        NUMERIC(15,2) NOT NULL CHECK (total_amount > 0),
    description         VARCHAR(255)  NOT NULL,
    purchase_date       DATE          NOT NULL,
    installments_count  INT           NOT NULL DEFAULT 1 CHECK (installments_count >= 1),
    created_at          TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_card_purchases_card ON card_purchases(card_id);
CREATE INDEX idx_card_purchases_user ON card_purchases(user_id);

-- Uma linha por parcela por mês (competência)
CREATE TABLE card_installments (
    id                  UUID          PRIMARY KEY,
    purchase_id         UUID          NOT NULL REFERENCES card_purchases(id) ON DELETE CASCADE,
    card_id             UUID          NOT NULL REFERENCES credit_cards(id) ON DELETE CASCADE,
    installment_number  INT           NOT NULL,
    total_installments  INT           NOT NULL,
    amount              NUMERIC(15,2) NOT NULL CHECK (amount > 0),
    competence_year     INT           NOT NULL,
    competence_month    INT           NOT NULL CHECK (competence_month BETWEEN 1 AND 12),
    paid                BOOLEAN       NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_card_installments_card_month
    ON card_installments(card_id, competence_year, competence_month);
CREATE INDEX idx_card_installments_purchase ON card_installments(purchase_id);

-- Adicionar FK de card_installment_id em transactions (comentada na V3)
ALTER TABLE transactions
    ADD CONSTRAINT fk_transactions_card_installment
    FOREIGN KEY (card_installment_id) REFERENCES card_installments(id) ON DELETE SET NULL;
