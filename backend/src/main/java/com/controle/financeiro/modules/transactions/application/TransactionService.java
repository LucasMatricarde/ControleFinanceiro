package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import java.util.List;
import java.util.UUID;

public interface TransactionService {
    TransactionResponse create(UUID userId, CreateTransactionRequest request);
    /** Criação interna usada pelo BillScheduler — bypassa autenticação */
    TransactionResponse createInternal(UUID userId, CreateTransactionRequest request, UUID cardInstallmentId);
    TransactionResponse update(UUID userId, UUID transactionId, UpdateTransactionRequest request);
    List<TransactionResponse> findByMonthYear(UUID userId, int month, int year);
    List<TransactionResponse> findRecent(UUID userId, int limit);
    MonthlySummaryResponse getMonthlySummary(UUID userId, int month, int year);
    void delete(UUID userId, UUID transactionId);
}
