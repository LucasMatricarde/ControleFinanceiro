package com.controle.financeiro.modules.transactions.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class Transaction {
    private final UUID id;
    private final UUID userId;
    private UUID categoryId;
    private final TransactionType type;
    private BigDecimal amount;
    private String description;
    private LocalDate date;
    private final boolean imported;
    private final UUID cardInstallmentId;
    private final UUID financingInstallmentId;
    private final UUID recurringTransactionId;

    public Transaction(UUID id, UUID userId, UUID categoryId, TransactionType type,
                       BigDecimal amount, String description, LocalDate date, boolean imported,
                       UUID cardInstallmentId, UUID financingInstallmentId, UUID recurringTransactionId) {
        this.id = id;
        this.userId = userId;
        this.categoryId = categoryId;
        this.type = type;
        this.amount = amount;
        this.description = description;
        this.date = date;
        this.imported = imported;
        this.cardInstallmentId = cardInstallmentId;
        this.financingInstallmentId = financingInstallmentId;
        this.recurringTransactionId = recurringTransactionId;
    }

    public UUID getId()                        { return id; }
    public UUID getUserId()                    { return userId; }
    public UUID getCategoryId()                { return categoryId; }
    public TransactionType getType()           { return type; }
    public BigDecimal getAmount()              { return amount; }
    public String getDescription()             { return description; }
    public LocalDate getDate()                 { return date; }
    public boolean isImported()                { return imported; }
    public UUID getCardInstallmentId()         { return cardInstallmentId; }
    public UUID getFinancingInstallmentId()    { return financingInstallmentId; }
    public UUID getRecurringTransactionId()    { return recurringTransactionId; }

    public void update(UUID categoryId, BigDecimal amount, String description, LocalDate date) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0)
            throw new IllegalArgumentException("amount must be positive");
        if (description == null || description.isBlank())
            throw new IllegalArgumentException("description cannot be blank");
        if (date == null)
            throw new IllegalArgumentException("date cannot be null");
        this.categoryId = categoryId;
        this.amount = amount;
        this.description = description;
        this.date = date;
    }
}
