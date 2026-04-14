package com.controle.financeiro.modules.cards.domain;

import java.util.List;
import java.util.UUID;

public interface CardInstallmentRepository {
    CardInstallment save(CardInstallment installment);
    List<CardInstallment> saveAll(List<CardInstallment> installments);
    List<CardInstallment> findByCardAndMonth(UUID cardId, int year, int month);
    List<CardInstallment> findUnpaidByCardAndMonth(UUID cardId, int year, int month);
    List<CardInstallment> findByPurchaseId(UUID purchaseId);
    List<CardInstallment> findByCardIdsAndMonth(List<UUID> cardIds, int year, int month);
}
