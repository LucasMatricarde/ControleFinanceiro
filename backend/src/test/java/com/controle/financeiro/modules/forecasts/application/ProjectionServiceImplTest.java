package com.controle.financeiro.modules.forecasts.application;

import com.controle.financeiro.modules.cards.domain.CardInstallment;
import com.controle.financeiro.modules.cards.domain.CardInstallmentRepository;
import com.controle.financeiro.modules.cards.domain.CreditCard;
import com.controle.financeiro.modules.cards.domain.CreditCardRepository;
import com.controle.financeiro.modules.forecasts.application.dto.ProjectionResponse;
import com.controle.financeiro.modules.transactions.domain.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProjectionServiceImplTest {

    @Mock TransactionRepository transactionRepository;
    @Mock RecurringTransactionRepository recurringRepository;
    @Mock CreditCardRepository cardRepository;
    @Mock CardInstallmentRepository installmentRepository;
    @InjectMocks ProjectionServiceImpl projectionService;

    private UUID userId;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
    }

    @Test
    void project_shouldReturnSixMonths() {
        when(transactionRepository.findAllByUserId(userId)).thenReturn(List.of());
        when(recurringRepository.findActiveByUserId(userId)).thenReturn(List.of());
        when(cardRepository.findByUserId(userId)).thenReturn(List.of());

        ProjectionResponse result = projectionService.project(userId);

        assertThat(result.months()).hasSize(6);
    }

    @Test
    void project_shouldComputeCurrentBalanceFromTransactions() {
        Transaction income = new Transaction(UUID.randomUUID(), userId, null,
            TransactionType.INCOME, new BigDecimal("3000.00"), "Salário",
            LocalDate.now().minusDays(5), false, null, null, null);
        Transaction expense = new Transaction(UUID.randomUUID(), userId, null,
            TransactionType.EXPENSE, new BigDecimal("1000.00"), "Aluguel",
            LocalDate.now().minusDays(3), false, null, null, null);

        when(transactionRepository.findAllByUserId(userId)).thenReturn(List.of(income, expense));
        when(recurringRepository.findActiveByUserId(userId)).thenReturn(List.of());
        when(cardRepository.findByUserId(userId)).thenReturn(List.of());

        ProjectionResponse result = projectionService.project(userId);

        assertThat(result.currentBalance()).isEqualByComparingTo(new BigDecimal("2000.00"));
    }

    @Test
    void project_shouldAddMonthlyRecurringIncomeEachMonth() {
        RecurringTransaction salary = new RecurringTransaction(
            UUID.randomUUID(), userId, null,
            TransactionType.INCOME, new BigDecimal("5000.00"), "Salário",
            RecurringFrequency.MONTHLY, LocalDate.now().minusMonths(1), null, LocalDate.now(), true
        );

        when(transactionRepository.findAllByUserId(userId)).thenReturn(List.of());
        when(recurringRepository.findActiveByUserId(userId)).thenReturn(List.of(salary));
        when(cardRepository.findByUserId(userId)).thenReturn(List.of());

        ProjectionResponse result = projectionService.project(userId);

        // Each month should have recurringIncome = 5000
        result.months().forEach(m ->
            assertThat(m.recurringIncome()).isEqualByComparingTo(new BigDecimal("5000.00"))
        );
        // Balance grows by 5000 each month
        assertThat(result.months().get(0).projectedBalance()).isEqualByComparingTo(new BigDecimal("5000.00"));
        assertThat(result.months().get(5).projectedBalance()).isEqualByComparingTo(new BigDecimal("30000.00"));
    }

    @Test
    void project_shouldDeductCardInstallmentsFromCorrectMonth() {
        UUID cardId = UUID.randomUUID();
        CreditCard card = new CreditCard(cardId, userId, "Visa", 15, 10,
            new BigDecimal("5000.00"), LocalDateTime.now());

        // Installment in the second future month
        int targetMonth = LocalDate.now().plusMonths(2).getMonthValue();
        int targetYear = LocalDate.now().plusMonths(2).getYear();
        CardInstallment installment = new CardInstallment(
            UUID.randomUUID(), UUID.randomUUID(), cardId, 1, 3,
            new BigDecimal("300.00"), targetYear, targetMonth, false
        );

        when(transactionRepository.findAllByUserId(userId)).thenReturn(List.of());
        when(recurringRepository.findActiveByUserId(userId)).thenReturn(List.of());
        when(cardRepository.findByUserId(userId)).thenReturn(List.of(card));
        when(installmentRepository.findByCardIdsAndMonth(anyList(), anyInt(), anyInt()))
            .thenReturn(List.of());
        when(installmentRepository.findByCardIdsAndMonth(anyList(), eq(targetYear), eq(targetMonth)))
            .thenReturn(List.of(installment));

        ProjectionResponse result = projectionService.project(userId);

        assertThat(result.months().get(1).cardBills()).isEqualByComparingTo(new BigDecimal("300.00"));
        assertThat(result.months().get(1).projectedBalance()).isEqualByComparingTo(new BigDecimal("-300.00"));
    }

    @Test
    void project_shouldOnlyApplyYearlyRecurringInCorrectMonth() {
        LocalDate startDate = LocalDate.now().plusMonths(3).withDayOfMonth(1); // Starts 3 months ahead
        RecurringTransaction yearly = new RecurringTransaction(
            UUID.randomUUID(), userId, null,
            TransactionType.INCOME, new BigDecimal("1200.00"), "Bônus anual",
            RecurringFrequency.YEARLY, startDate, null, startDate, true
        );

        when(transactionRepository.findAllByUserId(userId)).thenReturn(List.of());
        when(recurringRepository.findActiveByUserId(userId)).thenReturn(List.of(yearly));
        when(cardRepository.findByUserId(userId)).thenReturn(List.of());

        ProjectionResponse result = projectionService.project(userId);

        // Only month index 2 (which is month+3) should have the income
        long countWithIncome = result.months().stream()
            .filter(m -> m.recurringIncome().compareTo(BigDecimal.ZERO) > 0)
            .count();
        assertThat(countWithIncome).isEqualTo(1);
        assertThat(result.months().get(2).recurringIncome()).isEqualByComparingTo(new BigDecimal("1200.00"));
    }
}
