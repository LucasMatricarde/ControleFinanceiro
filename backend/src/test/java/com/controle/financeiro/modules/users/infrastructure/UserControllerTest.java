package com.controle.financeiro.modules.users.infrastructure;

import com.controle.financeiro.modules.users.application.UserService;
import com.controle.financeiro.modules.users.application.dto.*;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import com.controle.financeiro.shared.security.UserDetailsServiceImpl;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(UserController.class)
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class UserControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean UserService userService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean UserDetailsServiceImpl userDetailsService;

    @Test
    void register_shouldReturn201OnSuccess() throws Exception {
        RegisterRequest request = new RegisterRequest("João", "joao@email.com", "senha123");
        UserProfileResponse profile = new UserProfileResponse(UUID.randomUUID(), "João", "joao@email.com", "USER");
        AuthResponse response = AuthResponse.of("jwt-token", "refresh-token", profile);
        when(userService.register(any())).thenReturn(response);

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.accessToken").value("jwt-token"))
            .andExpect(jsonPath("$.user.email").value("joao@email.com"))
            .andExpect(jsonPath("$.refreshToken").doesNotExist());
    }

    @Test
    void register_shouldReturn400WhenEmailIsInvalid() throws Exception {
        RegisterRequest request = new RegisterRequest("João", "not-an-email", "senha123");

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isBadRequest());
    }

    @Test
    void login_shouldReturn200OnSuccess() throws Exception {
        LoginRequest request = new LoginRequest("joao@email.com", "senha123");
        UserProfileResponse profile = new UserProfileResponse(UUID.randomUUID(), "João", "joao@email.com", "USER");
        AuthResponse response = AuthResponse.of("jwt-token", "refresh-token", profile);
        when(userService.login(any())).thenReturn(response);

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").value("jwt-token"));
    }
}
