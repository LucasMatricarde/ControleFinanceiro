package com.controle.financeiro.modules.forecasts.application;

import com.controle.financeiro.modules.cards.domain.CardInstallment;
import com.controle.financeiro.modules.cards.domain.CardInstallmentRepository;
import com.controle.financeiro.modules.cards.domain.CreditCardRepository;
import com.controle.financeiro.modules.forecasts.application.dto.ProjectionMonthResponse;
import com.controle.financeiro.modules.forecasts.application.dto.ProjectionResponse;
import com.controle.financeiro.modules.transactions.domain.RecurringFrequency;
import com.controle.financeiro.modules.transactions.domain.RecurringTransaction;
import com.controle.financeiro.modules.transactions.domain.RecurringTransactionRepository;
import com.controle.financeiro.modules.transactions.domain.Transaction;
import com.controle.financeiro.modules.transactions.domain.TransactionRepository;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class ProjectionServiceImpl implements ProjectionService {

    private static final int MONTHS_AHEAD = 6;

    private final TransactionRepository transactionRepository;
    private final RecurringTransactionRepository recurringRepository;
    private final CreditCardRepository cardRepository;
    private final CardInstallmentRepository installmentRepository;

    public ProjectionServiceImpl(TransactionRepository transactionRepository,
                                 RecurringTransactionRepository recurringRepository,
                                 CreditCardRepository cardRepository,
                                 CardInstallmentRepository installmentRepository) {
        this.transactionRepository = transactionRepository;
        this.recurringRepository = recurringRepository;
        this.cardRepository = cardRepository;
        this.installmentRepository = installmentRepository;
    }

    @Override
    public ProjectionResponse project(UUID userId) {
        BigDecimal currentBalance = computeCurrentBalance(userId);

        List<RecurringTransaction> recurrings = recurringRepository.findActiveByUserId(userId);
        List<UUID> cardIds = cardRepository.findByUserId(userId).stream()
            .map(c -> c.getId()).toList();

        LocalDate today = LocalDate.now();
        List<ProjectionMonthResponse> months = new ArrayList<>();
        BigDecimal runningBalance = currentBalance;

        for (int i = 1; i <= MONTHS_AHEAD; i++) {
            YearMonth ym = YearMonth.from(today).plusMonths(i);
            int year = ym.getYear();
            int month = ym.getMonthValue();

            BigDecimal recurringIncome = computeRecurringIncome(recurrings, month, year);
            BigDecimal recurringExpense = computeRecurringExpense(recurrings, month, year);
            BigDecimal cardBills = computeCardBills(cardIds, year, month);

            runningBalance = runningBalance
                .add(recurringIncome)
                .subtract(recurringExpense)
                .subtract(cardBills);

            months.add(new ProjectionMonthResponse(year, month, runningBalance,
                recurringIncome, recurringExpense, cardBills));
        }

        return new ProjectionResponse(currentBalance, months);
    }

    private BigDecimal computeCurrentBalance(UUID userId) {
        return transactionRepository.findAllByUserId(userId).stream()
            .reduce(BigDecimal.ZERO, (acc, t) -> {
                if (t.getType() == TransactionType.INCOME) return acc.add(t.getAmount());
                return acc.subtract(t.getAmount());
            }, BigDecimal::add);
    }

    private BigDecimal computeRecurringIncome(List<RecurringTransaction> recurrings, int month, int year) {
        return recurrings.stream()
            .filter(r -> r.getType() == TransactionType.INCOME)
            .filter(r -> appliesInMonth(r, month, year))
            .reduce(BigDecimal.ZERO, (acc, r) -> acc.add(r.getAmount()), BigDecimal::add);
    }

    private BigDecimal computeRecurringExpense(List<RecurringTransaction> recurrings, int month, int year) {
        return recurrings.stream()
            .filter(r -> r.getType() == TransactionType.EXPENSE)
            .filter(r -> appliesInMonth(r, month, year))
            .reduce(BigDecimal.ZERO, (acc, r) -> acc.add(r.getAmount()), BigDecimal::add);
    }

    private boolean appliesInMonth(RecurringTransaction r, int month, int year) {
        if (r.getFrequency() == RecurringFrequency.MONTHLY) return true;
        if (r.getFrequency() == RecurringFrequency.YEARLY) {
            return r.getStartDate().getMonthValue() == month;
        }
        return false;
    }

    private BigDecimal computeCardBills(List<UUID> cardIds, int year, int month) {
        if (cardIds.isEmpty()) return BigDecimal.ZERO;
        return installmentRepository.findByCardIdsAndMonth(cardIds, year, month).stream()
            .reduce(BigDecimal.ZERO, (acc, inst) -> acc.add(inst.getAmount()), BigDecimal::add);
    }
}
