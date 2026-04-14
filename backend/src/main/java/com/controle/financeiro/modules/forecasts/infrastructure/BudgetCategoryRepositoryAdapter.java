package com.controle.financeiro.modules.forecasts.infrastructure;

import com.controle.financeiro.modules.forecasts.domain.BudgetCategory;
import com.controle.financeiro.modules.forecasts.domain.BudgetCategoryRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class BudgetCategoryRepositoryAdapter implements BudgetCategoryRepository {

    private final BudgetCategoryJpaRepository jpa;

    public BudgetCategoryRepositoryAdapter(BudgetCategoryJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public BudgetCategory save(BudgetCategory budget) {
        boolean exists = jpa.existsById(budget.getId());
        BudgetCategoryJpaEntity entity = exists
            ? BudgetCategoryJpaEntity.from(budget)
            : BudgetCategoryJpaEntity.newEntity(budget);
        return jpa.save(entity).toDomain();
    }

    @Override
    public Optional<BudgetCategory> findByUserIdAndCategoryId(UUID userId, UUID categoryId) {
        return jpa.findByUserIdAndCategoryId(userId, categoryId).map(BudgetCategoryJpaEntity::toDomain);
    }

    @Override
    public List<BudgetCategory> findByUserId(UUID userId) {
        return jpa.findByUserId(userId).stream().map(BudgetCategoryJpaEntity::toDomain).toList();
    }

    @Override
    @Transactional
    public void deleteByUserIdAndCategoryId(UUID userId, UUID categoryId) {
        jpa.deleteByUserIdAndCategoryId(userId, categoryId);
    }

    @Override
    public boolean existsByUserIdAndCategoryId(UUID userId, UUID categoryId) {
        return jpa.existsByUserIdAndCategoryId(userId, categoryId);
    }
}
