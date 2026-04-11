package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import java.util.List;
import java.util.UUID;

public interface CategoryService {
    CategoryResponse create(UUID userId, CreateCategoryRequest request);
    CategoryResponse update(UUID userId, UUID categoryId, UpdateCategoryRequest request);
    List<CategoryResponse> findAllByUser(UUID userId);
    void delete(UUID userId, UUID categoryId);
}
