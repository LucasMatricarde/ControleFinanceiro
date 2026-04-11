package com.controle.financeiro.modules.users.application;

import com.controle.financeiro.modules.users.application.dto.*;
import com.controle.financeiro.modules.users.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public UserServiceImpl(UserRepository userRepository,
                           PasswordEncoder passwordEncoder,
                           JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException("EMAIL_TAKEN", "E-mail já cadastrado");
        }
        User user = new User(
            UUID.randomUUID(),
            request.name(),
            request.email(),
            passwordEncoder.encode(request.password()),
            UserRole.USER
        );
        userRepository.save(user);
        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user);
        return AuthResponse.of(accessToken, refreshToken, UserProfileResponse.from(user));
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
            .orElseThrow(() -> new BusinessException("INVALID_CREDENTIALS", "Credenciais inválidos"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessException("INVALID_CREDENTIALS", "Credenciais inválidos");
        }
        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user);
        return AuthResponse.of(accessToken, refreshToken, UserProfileResponse.from(user));
    }

    @Override
    public AuthResponse refresh(String refreshToken) {
        if (!jwtTokenProvider.isTokenValid(refreshToken)) {
            throw new BusinessException("INVALID_TOKEN", "Refresh token inválido ou expirado");
        }
        UUID userId = jwtTokenProvider.extractUserId(refreshToken);
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "Usuário não encontrado"));
        String newAccessToken = jwtTokenProvider.generateAccessToken(user);
        return AuthResponse.of(newAccessToken, refreshToken, UserProfileResponse.from(user));
    }

    @Override
    public UserProfileResponse getProfile(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "Usuário não encontrado"));
        return UserProfileResponse.from(user);
    }

    @Override
    public UserProfileResponse updateName(UUID userId, String newName) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "Usuário não encontrado"));
        user.updateName(newName);
        userRepository.save(user);
        return UserProfileResponse.from(user);
    }

    @Override
    public void updatePassword(UUID userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "Usuário não encontrado"));
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BusinessException("INVALID_PASSWORD", "Senha atual incorreta");
        }
        user.updatePassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}
