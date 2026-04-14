package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.domain.CardInstallment;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "card_installments")
public class CardInstallmentJpaEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = false;

    @Column(name = "purchase_id", nullable = false)
    private UUID purchaseId;

    @Column(name = "card_id", nullable = false)
    private UUID cardId;

    @Column(name = "installment_number", nullable = false)
    private int installmentNumber;

    @Column(name = "total_installments", nullable = false)
    private int totalInstallments;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "competence_year", nullable = false)
    private int competenceYear;

    @Column(name = "competence_month", nullable = false)
    private int competenceMonth;

    @Column(nullable = false)
    private boolean paid;

    protected CardInstallmentJpaEntity() {}

    public static CardInstallmentJpaEntity from(CardInstallment inst) {
        CardInstallmentJpaEntity e = new CardInstallmentJpaEntity();
        e.id = inst.getId();
        e.purchaseId = inst.getPurchaseId();
        e.cardId = inst.getCardId();
        e.installmentNumber = inst.getInstallmentNumber();
        e.totalInstallments = inst.getTotalInstallments();
        e.amount = inst.getAmount();
        e.competenceYear = inst.getCompetenceYear();
        e.competenceMonth = inst.getCompetenceMonth();
        e.paid = inst.isPaid();
        return e;
    }

    public static CardInstallmentJpaEntity newEntity(CardInstallment inst) {
        CardInstallmentJpaEntity e = from(inst);
        e.isNew = true;
        return e;
    }

    public CardInstallment toDomain() {
        return new CardInstallment(id, purchaseId, cardId, installmentNumber,
            totalInstallments, amount, competenceYear, competenceMonth, paid);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
