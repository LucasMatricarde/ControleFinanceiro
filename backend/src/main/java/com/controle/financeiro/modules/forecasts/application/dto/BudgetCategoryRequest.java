package com.controle.financeiro.modules.forecasts.application.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.UUID;

public record BudgetCategoryRequest(
    @NotNull UUID categoryId,
    @NotNull @Positive BigDecimal limitAmount
) {}
