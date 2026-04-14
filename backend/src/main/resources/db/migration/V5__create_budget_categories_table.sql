-- V5__create_budget_categories_table.sql

-- Orçamento mensal fixo por categoria (limite igual para todos os meses)
CREATE TABLE budget_categories (
    id            UUID          PRIMARY KEY,
    user_id       UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id   UUID          NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    limit_amount  NUMERIC(15,2) NOT NULL CHECK (limit_amount > 0),
    CONSTRAINT uq_budget_user_category UNIQUE (user_id, category_id)
);

CREATE INDEX idx_budget_user ON budget_categories(user_id);
