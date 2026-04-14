package com.controle.financeiro.modules.cards.application;

import com.controle.financeiro.modules.cards.application.dto.CreditCardRequest;
import com.controle.financeiro.modules.cards.application.dto.CreditCardResponse;

import java.util.List;
import java.util.UUID;

public interface CreditCardService {
    CreditCardResponse create(UUID userId, CreditCardRequest request);
    List<CreditCardResponse> findByUser(UUID userId);
    void delete(UUID userId, UUID cardId);
}
