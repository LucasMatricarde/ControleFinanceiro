package com.controle.financeiro.modules.transactions.application.dto;

import java.math.BigDecimal;

public record MonthlySummaryResponse(BigDecimal totalIncome, BigDecimal totalExpense, BigDecimal balance) {}
