package com.controle.financeiro.modules.cards.domain;

import java.util.Optional;
import java.util.UUID;

public interface CardPurchaseRepository {
    CardPurchase save(CardPurchase purchase);
    Optional<CardPurchase> findById(UUID id);
}
