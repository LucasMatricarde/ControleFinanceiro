package com.controle.financeiro.modules.cards.application.dto;

import java.math.BigDecimal;

public record FaturaHistoryItem(
    int year,
    int month,
    BigDecimal totalAmount,
    boolean paid
) {}
