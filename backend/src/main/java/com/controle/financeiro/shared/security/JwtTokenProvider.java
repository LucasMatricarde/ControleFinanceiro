package com.controle.financeiro.shared.security;

import com.controle.financeiro.modules.users.domain.User;
import java.util.UUID;

public interface JwtTokenProvider {
    String generateAccessToken(User user);
    String generateRefreshToken(User user);
    boolean isTokenValid(String token);
    UUID extractUserId(String token);
    String extractEmail(String token);
    String extractRole(String token);
}
