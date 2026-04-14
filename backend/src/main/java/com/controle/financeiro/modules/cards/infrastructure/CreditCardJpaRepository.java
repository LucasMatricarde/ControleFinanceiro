package com.controle.financeiro.modules.cards.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CreditCardJpaRepository extends JpaRepository<CreditCardJpaEntity, UUID> {
    List<CreditCardJpaEntity> findByUserId(UUID userId);
    List<CreditCardJpaEntity> findByDueDay(int dueDay);
}
