package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.CategoryType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CategoryJpaRepository extends JpaRepository<CategoryJpaEntity, UUID> {
    List<CategoryJpaEntity> findAllByUserId(UUID userId);
    List<CategoryJpaEntity> findAllByUserIdAndType(UUID userId, CategoryType type);
    boolean existsByUserIdAndName(UUID userId, String name);
    boolean existsByUserIdAndNameAndIdNot(UUID userId, String name, UUID excludeId);
}
