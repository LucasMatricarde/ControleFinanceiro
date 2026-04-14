package com.controle.financeiro.modules.transactions.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RecurringTransactionJpaRepository extends JpaRepository<RecurringTransactionJpaEntity, UUID> {
    List<RecurringTransactionJpaEntity> findByUserIdAndActiveTrue(UUID userId);
}
