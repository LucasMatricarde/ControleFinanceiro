package com.controle.financeiro.modules.forecasts.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BudgetCategoryRepository {
    BudgetCategory save(BudgetCategory budget);
    Optional<BudgetCategory> findByUserIdAndCategoryId(UUID userId, UUID categoryId);
    List<BudgetCategory> findByUserId(UUID userId);
    void deleteByUserIdAndCategoryId(UUID userId, UUID categoryId);
    boolean existsByUserIdAndCategoryId(UUID userId, UUID categoryId);
}
