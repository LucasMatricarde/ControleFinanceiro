package com.controle.financeiro.modules.transactions.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class RecurringTransaction {
    private final UUID id;
    private final UUID userId;
    private final UUID categoryId;
    private final TransactionType type;
    private final BigDecimal amount;
    private final String description;
    private final RecurringFrequency frequency;
    private final LocalDate startDate;
    private final LocalDate endDate;
    private LocalDate nextOccurrence;
    private boolean active;

    public RecurringTransaction(UUID id, UUID userId, UUID categoryId, TransactionType type,
                                BigDecimal amount, String description, RecurringFrequency frequency,
                                LocalDate startDate, LocalDate endDate, LocalDate nextOccurrence, boolean active) {
        this.id = id;
        this.userId = userId;
        this.categoryId = categoryId;
        this.type = type;
        this.amount = amount;
        this.description = description;
        this.frequency = frequency;
        this.startDate = startDate;
        this.endDate = endDate;
        this.nextOccurrence = nextOccurrence;
        this.active = active;
    }

    public UUID getId()                        { return id; }
    public UUID getUserId()                    { return userId; }
    public UUID getCategoryId()                { return categoryId; }
    public TransactionType getType()           { return type; }
    public BigDecimal getAmount()              { return amount; }
    public String getDescription()             { return description; }
    public RecurringFrequency getFrequency()   { return frequency; }
    public LocalDate getStartDate()            { return startDate; }
    public LocalDate getEndDate()              { return endDate; }
    public LocalDate getNextOccurrence()       { return nextOccurrence; }
    public boolean isActive()                  { return active; }

    public void advanceNextOccurrence(LocalDate next) {
        if (next == null) throw new IllegalArgumentException("next occurrence cannot be null");
        this.nextOccurrence = next;
    }

    public void deactivate() {
        this.active = false;
    }
}
