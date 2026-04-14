package com.controle.financeiro.modules.forecasts.application.dto;

import java.math.BigDecimal;

public record ProjectionMonthResponse(
    int year,
    int month,
    BigDecimal projectedBalance,
    BigDecimal recurringIncome,
    BigDecimal recurringExpense,
    BigDecimal cardBills
) {}
