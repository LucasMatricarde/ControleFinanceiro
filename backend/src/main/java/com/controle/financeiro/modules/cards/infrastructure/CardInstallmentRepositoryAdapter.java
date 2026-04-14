package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.domain.CardInstallment;
import com.controle.financeiro.modules.cards.domain.CardInstallmentRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public class CardInstallmentRepositoryAdapter implements CardInstallmentRepository {

    private final CardInstallmentJpaRepository jpaRepository;

    public CardInstallmentRepositoryAdapter(CardInstallmentJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public CardInstallment save(CardInstallment installment) {
        boolean exists = jpaRepository.existsById(installment.getId());
        CardInstallmentJpaEntity entity = exists
            ? CardInstallmentJpaEntity.from(installment)
            : CardInstallmentJpaEntity.newEntity(installment);
        return jpaRepository.save(entity).toDomain();
    }

    @Override
    public List<CardInstallment> saveAll(List<CardInstallment> installments) {
        List<CardInstallmentJpaEntity> entities = installments.stream()
            .map(CardInstallmentJpaEntity::newEntity).toList();
        return jpaRepository.saveAll(entities).stream()
            .map(CardInstallmentJpaEntity::toDomain).toList();
    }

    @Override
    public List<CardInstallment> findByCardAndMonth(UUID cardId, int year, int month) {
        return jpaRepository.findByCardAndMonth(cardId, year, month).stream()
            .map(CardInstallmentJpaEntity::toDomain).toList();
    }

    @Override
    public List<CardInstallment> findUnpaidByCardAndMonth(UUID cardId, int year, int month) {
        return jpaRepository.findUnpaidByCardAndMonth(cardId, year, month).stream()
            .map(CardInstallmentJpaEntity::toDomain).toList();
    }

    @Override
    public List<CardInstallment> findByPurchaseId(UUID purchaseId) {
        return jpaRepository.findByPurchaseId(purchaseId).stream()
            .map(CardInstallmentJpaEntity::toDomain).toList();
    }

    @Override
    public List<CardInstallment> findByCardIdsAndMonth(List<UUID> cardIds, int year, int month) {
        if (cardIds.isEmpty()) return List.of();
        return jpaRepository.findByCardIdsAndMonth(cardIds, year, month).stream()
            .map(CardInstallmentJpaEntity::toDomain).toList();
    }
}
