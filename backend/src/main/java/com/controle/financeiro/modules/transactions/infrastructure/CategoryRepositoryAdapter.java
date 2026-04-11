package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.*;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class CategoryRepositoryAdapter implements CategoryRepository {

    private final CategoryJpaRepository jpa;

    public CategoryRepositoryAdapter(CategoryJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Category save(Category category) {
        // TODO: N+1 — existsById (SELECT) + save (INSERT/UPDATE). Aceitável na Fase 1;
        //  para alta carga, considerar separar CategoryRepository em create()/update() para
        //  eliminar o SELECT desnecessário em inserts.
        boolean exists = jpa.existsById(category.getId());
        CategoryJpaEntity entity = exists ? CategoryJpaEntity.from(category) : CategoryJpaEntity.newEntity(category);
        return jpa.save(entity).toDomain();
    }

    @Override
    public Optional<Category> findById(UUID id) {
        return jpa.findById(id).map(CategoryJpaEntity::toDomain);
    }

    @Override
    public List<Category> findAllByUserId(UUID userId) {
        return jpa.findAllByUserId(userId).stream().map(CategoryJpaEntity::toDomain).toList();
    }

    @Override
    public List<Category> findAllByUserIdAndType(UUID userId, CategoryType type) {
        return jpa.findAllByUserIdAndType(userId, type).stream().map(CategoryJpaEntity::toDomain).toList();
    }

    @Override
    public boolean existsByUserIdAndName(UUID userId, String name) {
        return jpa.existsByUserIdAndName(userId, name);
    }

    @Override
    public boolean existsByUserIdAndNameAndIdNot(UUID userId, String name, UUID excludeId) {
        return jpa.existsByUserIdAndNameAndIdNot(userId, name, excludeId);
    }

    @Override
    public void deleteById(UUID id) {
        jpa.deleteById(id);
    }
}
