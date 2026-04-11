package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.Category;
import com.controle.financeiro.modules.transactions.domain.CategoryType;
import java.util.UUID;

public record CategoryResponse(UUID id, String name, CategoryType type, String color, String icon) {
    public static CategoryResponse from(Category c) {
        return new CategoryResponse(c.getId(), c.getName(), c.getType(), c.getColor(), c.getIcon());
    }
}
