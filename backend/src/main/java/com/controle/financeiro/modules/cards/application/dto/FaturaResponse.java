package com.controle.financeiro.modules.cards.application.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record FaturaResponse(
    UUID cardId,
    int year,
    int month,
    BigDecimal totalAmount,
    LocalDate dueDate,
    List<InstallmentLineResponse> installments
) {}
