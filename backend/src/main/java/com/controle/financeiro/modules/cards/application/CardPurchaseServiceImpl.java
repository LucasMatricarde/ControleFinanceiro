package com.controle.financeiro.modules.cards.application;

import com.controle.financeiro.modules.cards.application.dto.*;
import com.controle.financeiro.modules.cards.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class CardPurchaseServiceImpl implements CardPurchaseService {

    private final CardPurchaseRepository purchaseRepository;
    private final CardInstallmentRepository installmentRepository;
    private final CreditCardRepository creditCardRepository;

    public CardPurchaseServiceImpl(CardPurchaseRepository purchaseRepository,
                                   CardInstallmentRepository installmentRepository,
                                   CreditCardRepository creditCardRepository) {
        this.purchaseRepository = purchaseRepository;
        this.installmentRepository = installmentRepository;
        this.creditCardRepository = creditCardRepository;
    }

    @Override
    public CardPurchaseResponse create(UUID userId, CardPurchaseRequest request) {
        CreditCard card = creditCardRepository.findById(request.cardId())
            .filter(c -> c.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("CARD_NOT_FOUND", "Cartão não encontrado"));

        CardPurchase purchase = new CardPurchase(
            UUID.randomUUID(), card.getId(), userId, request.categoryId(),
            request.totalAmount(), request.description(),
            request.purchaseDate(), request.installmentsCount()
        );
        purchase = purchaseRepository.save(purchase);

        List<CardInstallment> installments = generateInstallments(purchase, card);
        installmentRepository.saveAll(installments);

        return CardPurchaseResponse.from(purchase);
    }

    @Override
    public FaturaResponse getFatura(UUID userId, UUID cardId, int year, int month) {
        CreditCard card = creditCardRepository.findById(cardId)
            .filter(c -> c.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("CARD_NOT_FOUND", "Cartão não encontrado"));

        List<CardInstallment> installments = installmentRepository.findByCardAndMonth(cardId, year, month);

        BigDecimal total = installments.stream()
            .map(CardInstallment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        LocalDate dueDate = buildDueDate(card.getDueDay(), year, month);

        List<InstallmentLineResponse> lines = installments.stream().map(inst -> {
            CardPurchase purchase = purchaseRepository.findById(inst.getPurchaseId()).orElse(null);
            String description = purchase != null ? purchase.getDescription() : "";
            UUID categoryId = purchase != null ? purchase.getCategoryId() : null;
            return InstallmentLineResponse.from(inst, description, categoryId);
        }).toList();

        return new FaturaResponse(cardId, year, month, total, dueDate, lines);
    }

    @Override
    public List<FaturaHistoryItem> getFaturaHistory(UUID userId, UUID cardId) {
        creditCardRepository.findById(cardId)
            .filter(c -> c.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("CARD_NOT_FOUND", "Cartão não encontrado"));

        List<FaturaHistoryItem> history = new ArrayList<>();
        YearMonth current = YearMonth.now();

        for (int i = -3; i <= 2; i++) {
            YearMonth ym = current.plusMonths(i);
            List<CardInstallment> installments = installmentRepository
                .findByCardAndMonth(cardId, ym.getYear(), ym.getMonthValue());

            BigDecimal total = installments.stream()
                .map(CardInstallment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

            boolean allPaid = !installments.isEmpty() && installments.stream().allMatch(CardInstallment::isPaid);

            history.add(new FaturaHistoryItem(ym.getYear(), ym.getMonthValue(), total, allPaid));
        }

        return history;
    }

    /**
     * Distribui as parcelas da compra nos meses corretos.
     * Regra de competência: se purchaseDate.day <= closingDay → 1ª parcela no mês atual;
     * caso contrário → 1ª parcela no mês seguinte.
     */
    List<CardInstallment> generateInstallments(CardPurchase purchase, CreditCard card) {
        int n = purchase.getInstallmentsCount();
        BigDecimal total = purchase.getTotalAmount();

        BigDecimal baseAmount = total.divide(BigDecimal.valueOf(n), 2, RoundingMode.DOWN);
        BigDecimal remainder = total.subtract(baseAmount.multiply(BigDecimal.valueOf(n)));

        LocalDate purchaseDate = purchase.getPurchaseDate();
        YearMonth firstMonth;
        if (purchaseDate.getDayOfMonth() <= card.getClosingDay()) {
            firstMonth = YearMonth.of(purchaseDate.getYear(), purchaseDate.getMonth());
        } else {
            firstMonth = YearMonth.of(purchaseDate.getYear(), purchaseDate.getMonth()).plusMonths(1);
        }

        List<CardInstallment> installments = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            YearMonth ym = firstMonth.plusMonths(i);
            BigDecimal amount = (i == n - 1) ? baseAmount.add(remainder) : baseAmount;
            installments.add(new CardInstallment(
                UUID.randomUUID(), purchase.getId(), purchase.getCardId(),
                i + 1, n, amount, ym.getYear(), ym.getMonthValue(), false
            ));
        }
        return installments;
    }

    private LocalDate buildDueDate(int dueDay, int year, int month) {
        YearMonth ym = YearMonth.of(year, month);
        int maxDay = ym.lengthOfMonth();
        return LocalDate.of(year, month, Math.min(dueDay, maxDay));
    }
}
