package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.domain.CreditCard;
import com.controle.financeiro.modules.cards.domain.CreditCardRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class CreditCardRepositoryAdapter implements CreditCardRepository {

    private final CreditCardJpaRepository jpaRepository;

    public CreditCardRepositoryAdapter(CreditCardJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public CreditCard save(CreditCard card) {
        boolean exists = jpaRepository.existsById(card.getId());
        CreditCardJpaEntity entity = exists
            ? CreditCardJpaEntity.from(card)
            : CreditCardJpaEntity.newEntity(card);
        return jpaRepository.save(entity).toDomain();
    }

    @Override
    public Optional<CreditCard> findById(UUID id) {
        return jpaRepository.findById(id).map(CreditCardJpaEntity::toDomain);
    }

    @Override
    public List<CreditCard> findByUserId(UUID userId) {
        return jpaRepository.findByUserId(userId).stream()
            .map(CreditCardJpaEntity::toDomain).toList();
    }

    @Override
    public List<CreditCard> findByDueDay(int dueDay) {
        return jpaRepository.findByDueDay(dueDay).stream()
            .map(CreditCardJpaEntity::toDomain).toList();
    }

    @Override
    public void deleteById(UUID id) {
        jpaRepository.deleteById(id);
    }
}
