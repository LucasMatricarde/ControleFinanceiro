package com.controle.financeiro.modules.cards.domain;

import java.math.BigDecimal;
import java.util.UUID;

public class CardInstallment {
    private final UUID id;
    private final UUID purchaseId;
    private final UUID cardId;
    private final int installmentNumber;
    private final int totalInstallments;
    private final BigDecimal amount;
    private final int competenceYear;
    private final int competenceMonth;
    private boolean paid;

    public CardInstallment(UUID id, UUID purchaseId, UUID cardId,
                           int installmentNumber, int totalInstallments,
                           BigDecimal amount, int competenceYear, int competenceMonth,
                           boolean paid) {
        this.id = id;
        this.purchaseId = purchaseId;
        this.cardId = cardId;
        this.installmentNumber = installmentNumber;
        this.totalInstallments = totalInstallments;
        this.amount = amount;
        this.competenceYear = competenceYear;
        this.competenceMonth = competenceMonth;
        this.paid = paid;
    }

    public void markPaid() { this.paid = true; }

    public UUID getId()               { return id; }
    public UUID getPurchaseId()       { return purchaseId; }
    public UUID getCardId()           { return cardId; }
    public int getInstallmentNumber() { return installmentNumber; }
    public int getTotalInstallments() { return totalInstallments; }
    public BigDecimal getAmount()     { return amount; }
    public int getCompetenceYear()    { return competenceYear; }
    public int getCompetenceMonth()   { return competenceMonth; }
    public boolean isPaid()           { return paid; }
}
