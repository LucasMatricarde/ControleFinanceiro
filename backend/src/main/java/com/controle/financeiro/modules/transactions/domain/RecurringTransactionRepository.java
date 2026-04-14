package com.controle.financeiro.modules.transactions.domain;

import java.util.List;
import java.util.UUID;

public interface RecurringTransactionRepository {
    List<RecurringTransaction> findActiveByUserId(UUID userId);
}
