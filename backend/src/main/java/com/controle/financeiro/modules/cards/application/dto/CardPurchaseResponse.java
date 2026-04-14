package com.controle.financeiro.modules.cards.application.dto;

import com.controle.financeiro.modules.cards.domain.CardPurchase;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CardPurchaseResponse(
    UUID id,
    UUID cardId,
    String description,
    BigDecimal totalAmount,
    int installmentsCount,
    LocalDate purchaseDate,
    UUID categoryId
) {
    public static CardPurchaseResponse from(CardPurchase purchase) {
        return new CardPurchaseResponse(
            purchase.getId(), purchase.getCardId(), purchase.getDescription(),
            purchase.getTotalAmount(), purchase.getInstallmentsCount(),
            purchase.getPurchaseDate(), purchase.getCategoryId()
        );
    }
}
