package com.controle.financeiro.modules.cards.application;

import com.controle.financeiro.modules.cards.domain.CardInstallment;
import com.controle.financeiro.modules.cards.domain.CardInstallmentRepository;
import com.controle.financeiro.modules.cards.domain.CreditCard;
import com.controle.financeiro.modules.cards.domain.CreditCardRepository;
import com.controle.financeiro.modules.transactions.application.TransactionService;
import com.controle.financeiro.modules.transactions.application.dto.CreateTransactionRequest;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class BillSchedulerService {

    private static final Logger log = LoggerFactory.getLogger(BillSchedulerService.class);

    private final CreditCardRepository creditCardRepository;
    private final CardInstallmentRepository installmentRepository;
    private final TransactionService transactionService;

    public BillSchedulerService(CreditCardRepository creditCardRepository,
                                CardInstallmentRepository installmentRepository,
                                TransactionService transactionService) {
        this.creditCardRepository = creditCardRepository;
        this.installmentRepository = installmentRepository;
        this.transactionService = transactionService;
    }

    /**
     * Roda às 8h todo dia. Para cada cartão cujo dia de vencimento == hoje,
     * soma as parcelas não pagas do mês corrente e cria uma transação EXPENSE.
     */
    @Scheduled(cron = "0 0 8 * * *")
    public void processDueBills() {
        LocalDate today = LocalDate.now();
        int todayDay = today.getDayOfMonth();
        int year = today.getYear();
        int month = today.getMonthValue();

        log.info("BillScheduler: verificando faturas com vencimento dia {}", todayDay);

        List<CreditCard> cards = creditCardRepository.findByDueDay(todayDay);
        for (CreditCard card : cards) {
            processCardBill(card, year, month, today);
        }
    }

    void processCardBill(CreditCard card, int year, int month, LocalDate date) {
        List<CardInstallment> unpaid = installmentRepository
            .findUnpaidByCardAndMonth(card.getId(), year, month);

        if (unpaid.isEmpty()) {
            return;
        }

        BigDecimal total = unpaid.stream()
            .map(CardInstallment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        UUID refInstallmentId = unpaid.get(0).getId();

        CreateTransactionRequest req = new CreateTransactionRequest(
            null, TransactionType.EXPENSE, total,
            "Fatura " + card.getName(), date
        );

        transactionService.createInternal(card.getUserId(), req, refInstallmentId);

        unpaid.forEach(inst -> {
            inst.markPaid();
            installmentRepository.save(inst);
        });

        log.info("BillScheduler: fatura do cartão {} processada — R$ {}", card.getName(), total);
    }
}
