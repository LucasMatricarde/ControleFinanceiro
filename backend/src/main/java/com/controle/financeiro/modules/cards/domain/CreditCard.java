package com.controle.financeiro.modules.cards.domain;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public class CreditCard {
    private final UUID id;
    private final UUID userId;
    private String name;
    private int closingDay;
    private int dueDay;
    private BigDecimal creditLimit;
    private final LocalDateTime createdAt;

    /** Construtor de criação */
    public CreditCard(UUID id, UUID userId, String name, int closingDay, int dueDay,
                      BigDecimal creditLimit) {
        this.id = id;
        this.userId = userId;
        this.name = name;
        this.closingDay = closingDay;
        this.dueDay = dueDay;
        this.creditLimit = creditLimit;
        this.createdAt = LocalDateTime.now();
    }

    /** Construtor de reconstrução (do banco) */
    public CreditCard(UUID id, UUID userId, String name, int closingDay, int dueDay,
                      BigDecimal creditLimit, LocalDateTime createdAt) {
        this.id = id;
        this.userId = userId;
        this.name = name;
        this.closingDay = closingDay;
        this.dueDay = dueDay;
        this.creditLimit = creditLimit;
        this.createdAt = createdAt;
    }

    public UUID getId()              { return id; }
    public UUID getUserId()          { return userId; }
    public String getName()          { return name; }
    public int getClosingDay()       { return closingDay; }
    public int getDueDay()           { return dueDay; }
    public BigDecimal getCreditLimit() { return creditLimit; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
