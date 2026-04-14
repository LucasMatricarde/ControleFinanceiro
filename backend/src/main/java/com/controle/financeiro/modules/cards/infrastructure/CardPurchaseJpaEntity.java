package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.domain.CardPurchase;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "card_purchases")
public class CardPurchaseJpaEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = false;

    @Column(name = "card_id", nullable = false)
    private UUID cardId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "category_id")
    private UUID categoryId;

    @Column(name = "total_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalAmount;

    @Column(nullable = false, length = 255)
    private String description;

    @Column(name = "purchase_date", nullable = false)
    private LocalDate purchaseDate;

    @Column(name = "installments_count", nullable = false)
    private int installmentsCount;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected CardPurchaseJpaEntity() {}

    public static CardPurchaseJpaEntity from(CardPurchase p) {
        CardPurchaseJpaEntity e = new CardPurchaseJpaEntity();
        e.id = p.getId();
        e.cardId = p.getCardId();
        e.userId = p.getUserId();
        e.categoryId = p.getCategoryId();
        e.totalAmount = p.getTotalAmount();
        e.description = p.getDescription();
        e.purchaseDate = p.getPurchaseDate();
        e.installmentsCount = p.getInstallmentsCount();
        e.createdAt = p.getCreatedAt();
        return e;
    }

    public static CardPurchaseJpaEntity newEntity(CardPurchase p) {
        CardPurchaseJpaEntity e = from(p);
        e.isNew = true;
        return e;
    }

    public CardPurchase toDomain() {
        return new CardPurchase(id, cardId, userId, categoryId, totalAmount,
            description, purchaseDate, installmentsCount, createdAt);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
