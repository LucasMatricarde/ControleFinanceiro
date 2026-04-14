package com.controle.financeiro.modules.transactions.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TransactionRepository {
    Transaction save(Transaction transaction);
    Optional<Transaction> findById(UUID id);
    List<Transaction> findByUserIdAndMonthYear(UUID userId, int month, int year);
    List<Transaction> findAllByUserId(UUID userId);
    List<Transaction> findRecentByUserId(UUID userId, int limit);
    void deleteById(UUID id);
}
