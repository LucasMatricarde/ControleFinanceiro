package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.domain.CardPurchase;
import com.controle.financeiro.modules.cards.domain.CardPurchaseRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public class CardPurchaseRepositoryAdapter implements CardPurchaseRepository {

    private final CardPurchaseJpaRepository jpaRepository;

    public CardPurchaseRepositoryAdapter(CardPurchaseJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public CardPurchase save(CardPurchase purchase) {
        boolean exists = jpaRepository.existsById(purchase.getId());
        CardPurchaseJpaEntity entity = exists
            ? CardPurchaseJpaEntity.from(purchase)
            : CardPurchaseJpaEntity.newEntity(purchase);
        return jpaRepository.save(entity).toDomain();
    }

    @Override
    public Optional<CardPurchase> findById(UUID id) {
        return jpaRepository.findById(id).map(CardPurchaseJpaEntity::toDomain);
    }
}
