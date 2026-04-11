package com.controle.financeiro.modules.transactions.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CategoryRepository {
    Category save(Category category);
    Optional<Category> findById(UUID id);
    List<Category> findAllByUserId(UUID userId);
    List<Category> findAllByUserIdAndType(UUID userId, CategoryType type);
    boolean existsByUserIdAndName(UUID userId, String name);
    boolean existsByUserIdAndNameAndIdNot(UUID userId, String name, UUID excludeId);
    void deleteById(UUID id);
}
