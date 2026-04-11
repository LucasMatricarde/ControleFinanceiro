package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.CategoryType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateCategoryRequest(
    @NotBlank @Size(max = 100) String name,
    @NotNull CategoryType type,
    @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String color,
    @NotBlank @Size(max = 50) String icon
) {}
