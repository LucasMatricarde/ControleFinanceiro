package com.controle.financeiro.shared.security;

import com.controle.financeiro.modules.users.domain.User;
import com.controle.financeiro.modules.users.domain.UserRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.*;

class JwtTokenProviderImplTest {

    private JwtTokenProviderImpl provider;
    private User user;

    @BeforeEach
    void setUp() {
        String secret = "test-secret-key-for-unit-tests-that-is-long-enough-256-bits-ok";
        provider = new JwtTokenProviderImpl(secret, 900_000L, 604_800_000L);
        user = new User(UUID.randomUUID(), "João", "joao@email.com", "hash", UserRole.USER);
    }

    @Test
    void shouldGenerateAndValidateAccessToken() {
        String token = provider.generateAccessToken(user);
        assertThat(token).isNotBlank();
        assertThat(provider.isTokenValid(token)).isTrue();
    }

    @Test
    void shouldExtractUserIdFromToken() {
        String token = provider.generateAccessToken(user);
        UUID extractedId = provider.extractUserId(token);
        assertThat(extractedId).isEqualTo(user.getId());
    }

    @Test
    void shouldReturnFalseForTamperedToken() {
        String token = provider.generateAccessToken(user) + "tampered";
        assertThat(provider.isTokenValid(token)).isFalse();
    }

    @Test
    void shouldGenerateRefreshToken() {
        String token = provider.generateRefreshToken(user);
        assertThat(token).isNotBlank();
        assertThat(provider.isTokenValid(token)).isTrue();
    }

    @Test
    void shouldExtractRoleFromToken() {
        String token = provider.generateAccessToken(user);
        String role = provider.extractRole(token);
        assertThat(role).isEqualTo("USER");
    }
}
