package com.controle.financeiro.modules.cards.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface CardPurchaseJpaRepository extends JpaRepository<CardPurchaseJpaEntity, UUID> {
}
