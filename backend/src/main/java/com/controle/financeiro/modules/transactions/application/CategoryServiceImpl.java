package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryServiceImpl(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Override
    public CategoryResponse create(UUID userId, CreateCategoryRequest request) {
        if (categoryRepository.existsByUserIdAndName(userId, request.name())) {
            throw new BusinessException("CATEGORY_NAME_TAKEN", "Categoria com esse nome já existe");
        }
        Category category = new Category(
            UUID.randomUUID(), userId, request.name(),
            request.type(), request.color(), request.icon()
        );
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Override
    public CategoryResponse update(UUID userId, UUID categoryId, UpdateCategoryRequest request) {
        Category category = findOwned(userId, categoryId);
        if (categoryRepository.existsByUserIdAndNameAndIdNot(userId, request.name(), categoryId)) {
            throw new BusinessException("CATEGORY_NAME_TAKEN", "Categoria com esse nome já existe");
        }
        category.update(request.name(), request.color(), request.icon());
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Override
    public List<CategoryResponse> findAllByUser(UUID userId) {
        return categoryRepository.findAllByUserId(userId)
            .stream().map(CategoryResponse::from).toList();
    }

    @Override
    public void delete(UUID userId, UUID categoryId) {
        findOwned(userId, categoryId);
        categoryRepository.deleteById(categoryId);
    }

    private Category findOwned(UUID userId, UUID categoryId) {
        return categoryRepository.findById(categoryId)
            .filter(c -> c.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("CATEGORY_NOT_FOUND", "Categoria não encontrada"));
    }
}
