package com.controle.financeiro.modules.cards.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreditCardRequest(
    @NotBlank String name,
    @Min(1) @Max(28) int closingDay,
    @Min(1) @Max(28) int dueDay,
    @NotNull @Positive BigDecimal creditLimit
) {}
