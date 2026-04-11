package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransactionServiceImplTest {

    @Mock TransactionRepository transactionRepository;
    @InjectMocks TransactionServiceImpl transactionService;

    private UUID userId;
    private Transaction existing;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        existing = new Transaction(
            UUID.randomUUID(), userId, UUID.randomUUID(),
            TransactionType.EXPENSE, new BigDecimal("150.00"),
            "Supermercado", LocalDate.of(2026, 4, 10), false,
            null, null, null
        );
    }

    @Test
    void create_shouldSaveAndReturnTransaction() {
        CreateTransactionRequest req = new CreateTransactionRequest(
            existing.getCategoryId(), TransactionType.EXPENSE,
            new BigDecimal("150.00"), "Supermercado", LocalDate.of(2026, 4, 10)
        );
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(i -> i.getArgument(0));

        TransactionResponse response = transactionService.create(userId, req);

        assertThat(response.description()).isEqualTo("Supermercado");
        assertThat(response.amount()).isEqualByComparingTo(new BigDecimal("150.00"));
        verify(transactionRepository).save(any(Transaction.class));
    }

    @Test
    void delete_shouldThrowWhenTransactionNotOwnedByUser() {
        UUID otherId = UUID.randomUUID();
        when(transactionRepository.findById(existing.getId())).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> transactionService.delete(otherId, existing.getId()))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrada");
    }

    @Test
    void getMonthlySummary_shouldCalculateCorrectTotals() {
        Transaction income = new Transaction(
            UUID.randomUUID(), userId, null,
            TransactionType.INCOME, new BigDecimal("3000.00"),
            "Salário", LocalDate.of(2026, 4, 5), false,
            null, null, null
        );
        Transaction expense = new Transaction(
            UUID.randomUUID(), userId, null,
            TransactionType.EXPENSE, new BigDecimal("500.00"),
            "Aluguel", LocalDate.of(2026, 4, 10), false,
            null, null, null
        );
        when(transactionRepository.findByUserIdAndMonthYear(userId, 4, 2026))
            .thenReturn(List.of(income, expense));

        MonthlySummaryResponse summary = transactionService.getMonthlySummary(userId, 4, 2026);

        assertThat(summary.totalIncome()).isEqualByComparingTo(new BigDecimal("3000.00"));
        assertThat(summary.totalExpense()).isEqualByComparingTo(new BigDecimal("500.00"));
        assertThat(summary.balance()).isEqualByComparingTo(new BigDecimal("2500.00"));
    }

    @Test
    void delete_shouldCallDeleteByIdWhenOwned() {
        when(transactionRepository.findById(existing.getId())).thenReturn(Optional.of(existing));

        transactionService.delete(userId, existing.getId());

        verify(transactionRepository).deleteById(existing.getId());
    }

    @Test
    void update_shouldSaveWithNewData() {
        UpdateTransactionRequest req = new UpdateTransactionRequest(
            null, new BigDecimal("200.00"), "Novo Supermercado", LocalDate.of(2026, 4, 15)
        );
        when(transactionRepository.findById(existing.getId())).thenReturn(Optional.of(existing));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(i -> i.getArgument(0));

        TransactionResponse response = transactionService.update(userId, existing.getId(), req);

        assertThat(response.description()).isEqualTo("Novo Supermercado");
        assertThat(response.amount()).isEqualByComparingTo(new BigDecimal("200.00"));
        verify(transactionRepository).save(any(Transaction.class));
    }

    @Test
    void getMonthlySummary_shouldReturnZerosWhenNoTransactions() {
        when(transactionRepository.findByUserIdAndMonthYear(userId, 4, 2026)).thenReturn(List.of());

        MonthlySummaryResponse summary = transactionService.getMonthlySummary(userId, 4, 2026);

        assertThat(summary.totalIncome()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(summary.totalExpense()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(summary.balance()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    void update_shouldThrowWhenTransactionNotOwnedByUser() {
        UUID otherId = UUID.randomUUID();
        UpdateTransactionRequest req = new UpdateTransactionRequest(
            null, new BigDecimal("100.00"), "Teste", LocalDate.of(2026, 4, 10)
        );
        when(transactionRepository.findById(existing.getId())).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> transactionService.update(otherId, existing.getId(), req))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrada");
    }
}
