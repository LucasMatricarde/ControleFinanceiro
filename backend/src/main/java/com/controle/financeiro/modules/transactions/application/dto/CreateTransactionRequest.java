package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.TransactionType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CreateTransactionRequest(
    UUID categoryId,
    @NotNull TransactionType type,
    @NotNull @DecimalMin("0.01") BigDecimal amount,
    @NotBlank @Size(max = 255) String description,
    @NotNull LocalDate date
) {}
