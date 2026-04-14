package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;

    public TransactionServiceImpl(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    @Override
    public TransactionResponse create(UUID userId, CreateTransactionRequest request) {
        Transaction transaction = new Transaction(
            UUID.randomUUID(), userId, request.categoryId(), request.type(),
            request.amount(), request.description(), request.date(), false,
            null, null, null
        );
        return TransactionResponse.from(transactionRepository.save(transaction));
    }

    @Override
    public TransactionResponse createInternal(UUID userId, CreateTransactionRequest request,
                                              UUID cardInstallmentId) {
        Transaction transaction = new Transaction(
            UUID.randomUUID(), userId, request.categoryId(), request.type(),
            request.amount(), request.description(), request.date(), false,
            cardInstallmentId, null, null
        );
        return TransactionResponse.from(transactionRepository.save(transaction));
    }

    @Override
    public TransactionResponse update(UUID userId, UUID transactionId, UpdateTransactionRequest request) {
        Transaction transaction = findOwned(userId, transactionId);
        transaction.update(request.categoryId(), request.amount(), request.description(), request.date());
        return TransactionResponse.from(transactionRepository.save(transaction));
    }

    @Override
    public List<TransactionResponse> findByMonthYear(UUID userId, int month, int year) {
        return transactionRepository.findByUserIdAndMonthYear(userId, month, year)
            .stream().map(TransactionResponse::from).toList();
    }

    @Override
    public List<TransactionResponse> findRecent(UUID userId, int limit) {
        return transactionRepository.findRecentByUserId(userId, limit)
            .stream().map(TransactionResponse::from).toList();
    }

    @Override
    public MonthlySummaryResponse getMonthlySummary(UUID userId, int month, int year) {
        List<Transaction> transactions = transactionRepository.findByUserIdAndMonthYear(userId, month, year);
        BigDecimal income = transactions.stream()
            .filter(t -> t.getType() == TransactionType.INCOME)
            .map(Transaction::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal expense = transactions.stream()
            .filter(t -> t.getType() == TransactionType.EXPENSE)
            .map(Transaction::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new MonthlySummaryResponse(income, expense, income.subtract(expense));
    }

    @Override
    public void delete(UUID userId, UUID transactionId) {
        findOwned(userId, transactionId);
        transactionRepository.deleteById(transactionId);
    }

    private Transaction findOwned(UUID userId, UUID transactionId) {
        return transactionRepository.findById(transactionId)
            .filter(t -> t.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("TRANSACTION_NOT_FOUND", "Transação não encontrada"));
    }
}
