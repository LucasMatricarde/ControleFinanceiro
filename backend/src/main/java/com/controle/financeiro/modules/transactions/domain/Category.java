package com.controle.financeiro.modules.transactions.domain;

import java.util.UUID;

public class Category {
    private final UUID id;
    private final UUID userId;
    private String name;
    private final CategoryType type;
    private String color;
    private String icon;

    public Category(UUID id, UUID userId, String name, CategoryType type, String color, String icon) {
        this.id = id;
        this.userId = userId;
        this.name = name;
        this.type = type;
        this.color = color;
        this.icon = icon;
    }

    public UUID getId()           { return id; }
    public UUID getUserId()       { return userId; }
    public String getName()       { return name; }
    public CategoryType getType() { return type; }
    public String getColor()      { return color; }
    public String getIcon()       { return icon; }

    public void update(String name, String color, String icon) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name cannot be blank");
        this.name = name;
        this.color = color;
        this.icon = icon;
    }
}
