package com.controle.financeiro.modules.forecasts.infrastructure;

import com.controle.financeiro.modules.forecasts.domain.BudgetCategory;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "budget_categories")
public class BudgetCategoryJpaEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = false;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "category_id", nullable = false)
    private UUID categoryId;

    @Column(name = "limit_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal limitAmount;

    protected BudgetCategoryJpaEntity() {}

    public static BudgetCategoryJpaEntity from(BudgetCategory budget) {
        BudgetCategoryJpaEntity e = new BudgetCategoryJpaEntity();
        e.id = budget.getId();
        e.userId = budget.getUserId();
        e.categoryId = budget.getCategoryId();
        e.limitAmount = budget.getLimitAmount();
        return e;
    }

    public static BudgetCategoryJpaEntity newEntity(BudgetCategory budget) {
        BudgetCategoryJpaEntity e = from(budget);
        e.isNew = true;
        return e;
    }

    public BudgetCategory toDomain() {
        return new BudgetCategory(id, userId, categoryId, limitAmount);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
