package com.controle.financeiro.modules.cards.application;

import com.controle.financeiro.modules.cards.application.dto.CardPurchaseRequest;
import com.controle.financeiro.modules.cards.application.dto.CardPurchaseResponse;
import com.controle.financeiro.modules.cards.application.dto.FaturaHistoryItem;
import com.controle.financeiro.modules.cards.application.dto.FaturaResponse;

import java.util.List;
import java.util.UUID;

public interface CardPurchaseService {
    CardPurchaseResponse create(UUID userId, CardPurchaseRequest request);
    FaturaResponse getFatura(UUID userId, UUID cardId, int year, int month);
    List<FaturaHistoryItem> getFaturaHistory(UUID userId, UUID cardId);
}
