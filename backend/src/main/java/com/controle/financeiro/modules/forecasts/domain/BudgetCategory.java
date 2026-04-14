package com.controle.financeiro.modules.forecasts.domain;

import java.math.BigDecimal;
import java.util.UUID;

public class BudgetCategory {
    private final UUID id;
    private final UUID userId;
    private final UUID categoryId;
    private BigDecimal limitAmount;

    /** Construtor de criação */
    public BudgetCategory(UUID id, UUID userId, UUID categoryId, BigDecimal limitAmount) {
        this.id = id;
        this.userId = userId;
        this.categoryId = categoryId;
        this.limitAmount = limitAmount;
    }

    public void updateLimit(BigDecimal limitAmount) {
        this.limitAmount = limitAmount;
    }

    public UUID getId()              { return id; }
    public UUID getUserId()          { return userId; }
    public UUID getCategoryId()      { return categoryId; }
    public BigDecimal getLimitAmount() { return limitAmount; }
}
