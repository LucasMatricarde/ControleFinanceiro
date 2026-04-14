package com.controle.financeiro.modules.cards.application;

import com.controle.financeiro.modules.cards.application.dto.CardPurchaseRequest;
import com.controle.financeiro.modules.cards.application.dto.CardPurchaseResponse;
import com.controle.financeiro.modules.cards.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CardPurchaseServiceImplTest {

    @Mock CardPurchaseRepository purchaseRepository;
    @Mock CardInstallmentRepository installmentRepository;
    @Mock CreditCardRepository creditCardRepository;
    @InjectMocks CardPurchaseServiceImpl service;

    private UUID userId;
    private CreditCard card;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        // closingDay=15, dueDay=2
        card = new CreditCard(UUID.randomUUID(), userId, "Nubank", 15, 2, new BigDecimal("5000.00"));
    }

    // ── Testes da regra de competência ──────────────────────────────────────

    @Test
    void generateInstallments_purchaseBeforeClosing_shouldStartInCurrentMonth() {
        // compra dia 10, fechamento dia 15 → 1ª parcela no mês atual
        CardPurchase purchase = new CardPurchase(
            UUID.randomUUID(), card.getId(), userId, null,
            new BigDecimal("300.00"), "Netflix", LocalDate.of(2026, 4, 10), 3
        );

        List<CardInstallment> installments = service.generateInstallments(purchase, card);

        assertThat(installments).hasSize(3);
        assertThat(installments.get(0).getCompetenceYear()).isEqualTo(2026);
        assertThat(installments.get(0).getCompetenceMonth()).isEqualTo(4);
        assertThat(installments.get(1).getCompetenceMonth()).isEqualTo(5);
        assertThat(installments.get(2).getCompetenceMonth()).isEqualTo(6);
    }

    @Test
    void generateInstallments_purchaseAfterClosing_shouldStartInNextMonth() {
        // compra dia 20, fechamento dia 15 → 1ª parcela no próximo mês
        CardPurchase purchase = new CardPurchase(
            UUID.randomUUID(), card.getId(), userId, null,
            new BigDecimal("300.00"), "iPhone", LocalDate.of(2026, 4, 20), 3
        );

        List<CardInstallment> installments = service.generateInstallments(purchase, card);

        assertThat(installments).hasSize(3);
        assertThat(installments.get(0).getCompetenceMonth()).isEqualTo(5);
        assertThat(installments.get(1).getCompetenceMonth()).isEqualTo(6);
        assertThat(installments.get(2).getCompetenceMonth()).isEqualTo(7);
    }

    @Test
    void generateInstallments_purchaseOnClosingDay_shouldStartInCurrentMonth() {
        // compra exatamente no dia do fechamento → entra na fatura atual
        CardPurchase purchase = new CardPurchase(
            UUID.randomUUID(), card.getId(), userId, null,
            new BigDecimal("100.00"), "Mercado", LocalDate.of(2026, 4, 15), 1
        );

        List<CardInstallment> installments = service.generateInstallments(purchase, card);

        assertThat(installments).hasSize(1);
        assertThat(installments.get(0).getCompetenceMonth()).isEqualTo(4);
    }

    @Test
    void generateInstallments_amountsShouldSumToTotal() {
        // verifica que as parcelas somam exatamente o total (sem perda por arredondamento)
        CardPurchase purchase = new CardPurchase(
            UUID.randomUUID(), card.getId(), userId, null,
            new BigDecimal("100.00"), "Produto", LocalDate.of(2026, 4, 10), 3
        );

        List<CardInstallment> installments = service.generateInstallments(purchase, card);
        BigDecimal sum = installments.stream()
            .map(CardInstallment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertThat(sum).isEqualByComparingTo(new BigDecimal("100.00"));
    }

    @Test
    void generateInstallments_installmentNumbersShouldBeSequential() {
        CardPurchase purchase = new CardPurchase(
            UUID.randomUUID(), card.getId(), userId, null,
            new BigDecimal("300.00"), "TV", LocalDate.of(2026, 4, 10), 3
        );

        List<CardInstallment> installments = service.generateInstallments(purchase, card);

        assertThat(installments.get(0).getInstallmentNumber()).isEqualTo(1);
        assertThat(installments.get(1).getInstallmentNumber()).isEqualTo(2);
        assertThat(installments.get(2).getInstallmentNumber()).isEqualTo(3);
        assertThat(installments.get(0).getTotalInstallments()).isEqualTo(3);
    }

    // ── Testes do serviço ────────────────────────────────────────────────────

    @Test
    void create_shouldSavePurchaseAndInstallments() {
        when(creditCardRepository.findById(card.getId())).thenReturn(Optional.of(card));
        when(purchaseRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        when(installmentRepository.saveAll(any())).thenAnswer(i -> i.getArgument(0));

        CardPurchaseRequest req = new CardPurchaseRequest(
            card.getId(), null, new BigDecimal("300.00"),
            "Notebook", LocalDate.of(2026, 4, 10), 3
        );

        CardPurchaseResponse response = service.create(userId, req);

        assertThat(response.description()).isEqualTo("Notebook");
        assertThat(response.installmentsCount()).isEqualTo(3);
        verify(installmentRepository).saveAll(argThat(list -> ((List<?>) list).size() == 3));
    }

    @Test
    void create_shouldThrowWhenCardNotOwnedByUser() {
        UUID otherId = UUID.randomUUID();
        when(creditCardRepository.findById(card.getId())).thenReturn(Optional.of(card));

        CardPurchaseRequest req = new CardPurchaseRequest(
            card.getId(), null, new BigDecimal("100.00"),
            "Compra", LocalDate.of(2026, 4, 10), 1
        );

        assertThatThrownBy(() -> service.create(otherId, req))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrado");
    }
}
