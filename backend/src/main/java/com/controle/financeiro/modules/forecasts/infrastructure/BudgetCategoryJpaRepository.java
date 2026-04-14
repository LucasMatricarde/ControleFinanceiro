package com.controle.financeiro.modules.forecasts.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BudgetCategoryJpaRepository extends JpaRepository<BudgetCategoryJpaEntity, UUID> {
    Optional<BudgetCategoryJpaEntity> findByUserIdAndCategoryId(UUID userId, UUID categoryId);
    List<BudgetCategoryJpaEntity> findByUserId(UUID userId);
    void deleteByUserIdAndCategoryId(UUID userId, UUID categoryId);
    boolean existsByUserIdAndCategoryId(UUID userId, UUID categoryId);
}
