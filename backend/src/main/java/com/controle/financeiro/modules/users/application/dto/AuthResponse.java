package com.controle.financeiro.modules.users.application.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;

public record AuthResponse(
    String accessToken,
    String tokenType,
    @JsonIgnore String refreshToken,
    UserProfileResponse user
) {
    public static AuthResponse of(String accessToken, String refreshToken, UserProfileResponse user) {
        return new AuthResponse(accessToken, "Bearer", refreshToken, user);
    }
}
