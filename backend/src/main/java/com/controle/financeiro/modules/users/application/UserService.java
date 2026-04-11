package com.controle.financeiro.modules.users.application;

import com.controle.financeiro.modules.users.application.dto.*;
import java.util.UUID;

public interface UserService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    AuthResponse refresh(String refreshToken);
    UserProfileResponse getProfile(UUID userId);
    UserProfileResponse updateName(UUID userId, String newName);
    void updatePassword(UUID userId, String currentPassword, String newPassword);
}
