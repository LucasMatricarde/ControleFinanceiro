package com.controle.financeiro.modules.forecasts.application.dto;

import java.math.BigDecimal;
import java.util.List;

public record ProjectionResponse(
    BigDecimal currentBalance,
    List<ProjectionMonthResponse> months
) {}
