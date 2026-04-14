package com.controle.financeiro.modules.cards.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface CardInstallmentJpaRepository extends JpaRepository<CardInstallmentJpaEntity, UUID> {

    @Query("SELECT e FROM CardInstallmentJpaEntity e WHERE e.cardId = :cardId " +
           "AND e.competenceYear = :year AND e.competenceMonth = :month")
    List<CardInstallmentJpaEntity> findByCardAndMonth(
        @Param("cardId") UUID cardId,
        @Param("year") int year,
        @Param("month") int month
    );

    @Query("SELECT e FROM CardInstallmentJpaEntity e WHERE e.cardId = :cardId " +
           "AND e.competenceYear = :year AND e.competenceMonth = :month AND e.paid = false")
    List<CardInstallmentJpaEntity> findUnpaidByCardAndMonth(
        @Param("cardId") UUID cardId,
        @Param("year") int year,
        @Param("month") int month
    );

    List<CardInstallmentJpaEntity> findByPurchaseId(UUID purchaseId);

    @Query("SELECT e FROM CardInstallmentJpaEntity e WHERE e.cardId IN :cardIds " +
           "AND e.competenceYear = :year AND e.competenceMonth = :month")
    List<CardInstallmentJpaEntity> findByCardIdsAndMonth(
        @Param("cardIds") List<UUID> cardIds,
        @Param("year") int year,
        @Param("month") int month
    );
}
