package com.controle.financeiro.modules.cards.application.dto;

import com.controle.financeiro.modules.cards.domain.CardInstallment;

import java.math.BigDecimal;
import java.util.UUID;

public record InstallmentLineResponse(
    UUID id,
    UUID purchaseId,
    String description,
    int installmentNumber,
    int totalInstallments,
    BigDecimal amount,
    boolean paid,
    UUID categoryId
) {
    public static InstallmentLineResponse from(CardInstallment inst, String description, UUID categoryId) {
        return new InstallmentLineResponse(
            inst.getId(), inst.getPurchaseId(), description,
            inst.getInstallmentNumber(), inst.getTotalInstallments(),
            inst.getAmount(), inst.isPaid(), categoryId
        );
    }
}
