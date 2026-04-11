package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.Category;
import com.controle.financeiro.modules.transactions.domain.CategoryType;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;
import java.util.UUID;

@Entity
@Table(name = "categories")
public class CategoryJpaEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = false;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private CategoryType type;

    @Column(nullable = false, length = 7)
    private String color;

    @Column(nullable = false, length = 50)
    private String icon;

    protected CategoryJpaEntity() {}

    public static CategoryJpaEntity from(Category c) {
        CategoryJpaEntity e = new CategoryJpaEntity();
        e.id = c.getId();
        e.userId = c.getUserId();
        e.name = c.getName();
        e.type = c.getType();
        e.color = c.getColor();
        e.icon = c.getIcon();
        return e;
    }

    public static CategoryJpaEntity newEntity(Category c) {
        CategoryJpaEntity e = from(c);
        e.isNew = true;
        return e;
    }

    public Category toDomain() {
        return new Category(id, userId, name, type, color, icon);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
