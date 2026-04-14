package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.RecurringTransaction;
import com.controle.financeiro.modules.transactions.domain.RecurringTransactionRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public class RecurringTransactionRepositoryAdapter implements RecurringTransactionRepository {

    private final RecurringTransactionJpaRepository jpa;

    public RecurringTransactionRepositoryAdapter(RecurringTransactionJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public List<RecurringTransaction> findActiveByUserId(UUID userId) {
        return jpa.findByUserIdAndActiveTrue(userId)
            .stream().map(RecurringTransactionJpaEntity::toDomain).toList();
    }
}
