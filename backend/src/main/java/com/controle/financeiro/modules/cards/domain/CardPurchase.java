package com.controle.financeiro.modules.cards.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public class CardPurchase {
    private final UUID id;
    private final UUID cardId;
    private final UUID userId;
    private final UUID categoryId;
    private final BigDecimal totalAmount;
    private final String description;
    private final LocalDate purchaseDate;
    private final int installmentsCount;
    private final LocalDateTime createdAt;

    /** Construtor de criação */
    public CardPurchase(UUID id, UUID cardId, UUID userId, UUID categoryId,
                        BigDecimal totalAmount, String description,
                        LocalDate purchaseDate, int installmentsCount) {
        this.id = id;
        this.cardId = cardId;
        this.userId = userId;
        this.categoryId = categoryId;
        this.totalAmount = totalAmount;
        this.description = description;
        this.purchaseDate = purchaseDate;
        this.installmentsCount = installmentsCount;
        this.createdAt = LocalDateTime.now();
    }

    /** Construtor de reconstrução (do banco) */
    public CardPurchase(UUID id, UUID cardId, UUID userId, UUID categoryId,
                        BigDecimal totalAmount, String description,
                        LocalDate purchaseDate, int installmentsCount, LocalDateTime createdAt) {
        this.id = id;
        this.cardId = cardId;
        this.userId = userId;
        this.categoryId = categoryId;
        this.totalAmount = totalAmount;
        this.description = description;
        this.purchaseDate = purchaseDate;
        this.installmentsCount = installmentsCount;
        this.createdAt = createdAt;
    }

    public UUID getId()                 { return id; }
    public UUID getCardId()             { return cardId; }
    public UUID getUserId()             { return userId; }
    public UUID getCategoryId()         { return categoryId; }
    public BigDecimal getTotalAmount()  { return totalAmount; }
    public String getDescription()      { return description; }
    public LocalDate getPurchaseDate()  { return purchaseDate; }
    public int getInstallmentsCount()   { return installmentsCount; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
