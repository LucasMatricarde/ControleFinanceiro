package com.controle.financeiro.modules.users.application;

import com.controle.financeiro.modules.users.application.dto.*;
import com.controle.financeiro.modules.users.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock UserRepository userRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock JwtTokenProvider jwtTokenProvider;

    @InjectMocks UserServiceImpl userService;

    private User existingUser;

    @BeforeEach
    void setUp() {
        existingUser = new User(
            UUID.randomUUID(), "Maria", "maria@email.com", "hashed_pw", UserRole.USER
        );
    }

    @Test
    void register_shouldCreateUserAndReturnToken() {
        RegisterRequest request = new RegisterRequest("João", "joao@email.com", "senha123");
        when(userRepository.existsByEmail("joao@email.com")).thenReturn(false);
        when(passwordEncoder.encode("senha123")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(jwtTokenProvider.generateAccessToken(any())).thenReturn("jwt-token");
        when(jwtTokenProvider.generateRefreshToken(any())).thenReturn("refresh-token");

        AuthResponse response = userService.register(request);

        assertThat(response.accessToken()).isEqualTo("jwt-token");
        assertThat(response.refreshToken()).isEqualTo("refresh-token");
        assertThat(response.user().email()).isEqualTo("joao@email.com");
        verify(userRepository).save(any(User.class));
    }

    @Test
    void register_shouldThrowWhenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest("João", "maria@email.com", "senha123");
        when(userRepository.existsByEmail("maria@email.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.register(request))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("já cadastrado");
    }

    @Test
    void login_shouldReturnTokenOnValidCredentials() {
        LoginRequest request = new LoginRequest("maria@email.com", "senha123");
        when(userRepository.findByEmail("maria@email.com")).thenReturn(Optional.of(existingUser));
        when(passwordEncoder.matches("senha123", "hashed_pw")).thenReturn(true);
        when(jwtTokenProvider.generateAccessToken(any())).thenReturn("jwt-token");
        when(jwtTokenProvider.generateRefreshToken(any())).thenReturn("refresh-token");

        AuthResponse response = userService.login(request);

        assertThat(response.accessToken()).isEqualTo("jwt-token");
    }

    @Test
    void login_shouldThrowOnInvalidPassword() {
        LoginRequest request = new LoginRequest("maria@email.com", "wrong");
        when(userRepository.findByEmail("maria@email.com")).thenReturn(Optional.of(existingUser));
        when(passwordEncoder.matches("wrong", "hashed_pw")).thenReturn(false);

        assertThatThrownBy(() -> userService.login(request))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("inválidos");
    }

    @Test
    void getProfile_shouldReturnUserProfile() {
        when(userRepository.findById(existingUser.getId())).thenReturn(Optional.of(existingUser));

        UserProfileResponse profile = userService.getProfile(existingUser.getId());

        assertThat(profile.name()).isEqualTo("Maria");
        assertThat(profile.email()).isEqualTo("maria@email.com");
    }
}
