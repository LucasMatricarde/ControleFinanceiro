package com.controle.financeiro.modules.cards.application.dto;

import com.controle.financeiro.modules.cards.domain.CreditCard;

import java.math.BigDecimal;
import java.util.UUID;

public record CreditCardResponse(
    UUID id,
    String name,
    int closingDay,
    int dueDay,
    BigDecimal creditLimit
) {
    public static CreditCardResponse from(CreditCard card) {
        return new CreditCardResponse(
            card.getId(), card.getName(), card.getClosingDay(),
            card.getDueDay(), card.getCreditLimit()
        );
    }
}
