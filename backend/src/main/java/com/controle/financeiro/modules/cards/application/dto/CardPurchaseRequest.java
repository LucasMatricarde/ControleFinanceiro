package com.controle.financeiro.modules.cards.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CardPurchaseRequest(
    @NotNull UUID cardId,
    UUID categoryId,
    @NotNull @Positive BigDecimal totalAmount,
    @NotBlank String description,
    @NotNull LocalDate purchaseDate,
    @Min(1) @Max(24) int installmentsCount
) {}
