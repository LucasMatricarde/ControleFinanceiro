package com.controle.financeiro.modules.users.domain;

import java.time.Instant;
import java.util.UUID;

public class User {

    private final UUID id;
    private String name;
    private final String email;
    private String passwordHash;
    private final UserRole role;
    private final Instant createdAt;

    public User(UUID id, String name, String email, String passwordHash, UserRole role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.createdAt = Instant.now();
    }

    // Construtor completo (para reconstrução do banco)
    public User(UUID id, String name, String email, String passwordHash, UserRole role, Instant createdAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public UserRole getRole() { return role; }
    public Instant getCreatedAt() { return createdAt; }

    public void updateName(String newName) {
        this.name = newName;
    }

    public void updatePassword(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
    }
}
