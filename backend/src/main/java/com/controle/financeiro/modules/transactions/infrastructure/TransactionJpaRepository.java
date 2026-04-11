package com.controle.financeiro.modules.transactions.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;

public interface TransactionJpaRepository extends JpaRepository<TransactionJpaEntity, UUID> {

    @Query("SELECT t FROM TransactionJpaEntity t WHERE t.userId = :userId " +
           "AND EXTRACT(MONTH FROM t.date) = :month AND EXTRACT(YEAR FROM t.date) = :year " +
           "ORDER BY t.date DESC")
    List<TransactionJpaEntity> findByUserIdAndMonthYear(
        @Param("userId") UUID userId,
        @Param("month") int month,
        @Param("year") int year
    );

    @Query("SELECT t FROM TransactionJpaEntity t WHERE t.userId = :userId ORDER BY t.date DESC LIMIT :limit")
    List<TransactionJpaEntity> findRecentByUserId(@Param("userId") UUID userId, @Param("limit") int limit);
}
