package com.controle.financeiro.modules.forecasts.application.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record BudgetCategoryResponse(
    UUID id,
    UUID categoryId,
    String categoryName,
    BigDecimal limitAmount,
    BigDecimal spentAmount
) {}
