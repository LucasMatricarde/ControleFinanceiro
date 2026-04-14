package com.controle.financeiro.modules.cards.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CreditCardRepository {
    CreditCard save(CreditCard card);
    Optional<CreditCard> findById(UUID id);
    List<CreditCard> findByUserId(UUID userId);
    List<CreditCard> findByDueDay(int dueDay);
    void deleteById(UUID id);
}
