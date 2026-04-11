package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.Transaction;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record TransactionResponse(
    UUID id, UUID categoryId, TransactionType type,
    BigDecimal amount, String description, LocalDate date, boolean imported
) {
    public static TransactionResponse from(Transaction t) {
        return new TransactionResponse(
            t.getId(), t.getCategoryId(), t.getType(),
            t.getAmount(), t.getDescription(), t.getDate(), t.isImported()
        );
    }
}
