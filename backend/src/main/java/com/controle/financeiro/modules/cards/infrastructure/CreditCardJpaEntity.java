package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.domain.CreditCard;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "credit_cards")
public class CreditCardJpaEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = false;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "closing_day", nullable = false)
    private int closingDay;

    @Column(name = "due_day", nullable = false)
    private int dueDay;

    @Column(name = "credit_limit", nullable = false, precision = 15, scale = 2)
    private BigDecimal creditLimit;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected CreditCardJpaEntity() {}

    public static CreditCardJpaEntity from(CreditCard card) {
        CreditCardJpaEntity e = new CreditCardJpaEntity();
        e.id = card.getId();
        e.userId = card.getUserId();
        e.name = card.getName();
        e.closingDay = card.getClosingDay();
        e.dueDay = card.getDueDay();
        e.creditLimit = card.getCreditLimit();
        e.createdAt = card.getCreatedAt();
        return e;
    }

    public static CreditCardJpaEntity newEntity(CreditCard card) {
        CreditCardJpaEntity e = from(card);
        e.isNew = true;
        return e;
    }

    public CreditCard toDomain() {
        return new CreditCard(id, userId, name, closingDay, dueDay, creditLimit, createdAt);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
