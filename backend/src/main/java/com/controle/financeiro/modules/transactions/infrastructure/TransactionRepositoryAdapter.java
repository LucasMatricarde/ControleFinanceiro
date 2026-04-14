package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class TransactionRepositoryAdapter implements TransactionRepository {

    private final TransactionJpaRepository jpa;

    public TransactionRepositoryAdapter(TransactionJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Transaction save(Transaction transaction) {
        // TODO: N+1 — existsById (SELECT) + save (INSERT/UPDATE). Aceitável na Fase 1;
        //  para alta carga, considerar separar TransactionRepository em create()/update() para
        //  eliminar o SELECT desnecessário em inserts.
        boolean exists = jpa.existsById(transaction.getId());
        TransactionJpaEntity entity = exists
            ? TransactionJpaEntity.from(transaction)
            : TransactionJpaEntity.newEntity(transaction);
        return jpa.save(entity).toDomain();
    }

    @Override
    public Optional<Transaction> findById(UUID id) {
        return jpa.findById(id).map(TransactionJpaEntity::toDomain);
    }

    @Override
    public List<Transaction> findByUserIdAndMonthYear(UUID userId, int month, int year) {
        return jpa.findByUserIdAndMonthYear(userId, month, year)
            .stream().map(TransactionJpaEntity::toDomain).toList();
    }

    @Override
    public List<Transaction> findRecentByUserId(UUID userId, int limit) {
        return jpa.findByUserIdOrderByDateDesc(userId, PageRequest.of(0, limit))
            .stream().map(TransactionJpaEntity::toDomain).toList();
    }

    @Override
    public List<Transaction> findAllByUserId(UUID userId) {
        return jpa.findByUserId(userId)
            .stream().map(TransactionJpaEntity::toDomain).toList();
    }

    @Override
    public void deleteById(UUID id) {
        jpa.deleteById(id);
    }
}
