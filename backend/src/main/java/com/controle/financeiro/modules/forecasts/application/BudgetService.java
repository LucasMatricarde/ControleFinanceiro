package com.controle.financeiro.modules.forecasts.application;

import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryRequest;
import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryResponse;

import java.util.List;
import java.util.UUID;

public interface BudgetService {
    BudgetCategoryResponse createOrUpdate(UUID userId, BudgetCategoryRequest request);
    List<BudgetCategoryResponse> findByUser(UUID userId, int month, int year);
    void delete(UUID userId, UUID categoryId);
}
