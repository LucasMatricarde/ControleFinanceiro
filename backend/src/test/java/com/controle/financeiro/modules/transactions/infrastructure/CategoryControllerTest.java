package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.application.CategoryService;
import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.CategoryType;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import com.controle.financeiro.shared.security.UserDetailsServiceImpl;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CategoryController.class)
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class CategoryControllerTest {

    static final String USER_ID = "00000000-0000-0000-0000-000000000001";

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean CategoryService categoryService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean UserDetailsServiceImpl userDetailsService;

    private RequestPostProcessor auth() {
        UsernamePasswordAuthenticationToken token =
            new UsernamePasswordAuthenticationToken(USER_ID, null, List.of());
        return SecurityMockMvcRequestPostProcessors.authentication(token);
    }

    @Test
    void listCategories_shouldReturn200WithList() throws Exception {
        UUID userId = UUID.fromString(USER_ID);
        CategoryResponse cat = new CategoryResponse(UUID.randomUUID(), "Alimentação", CategoryType.EXPENSE, "#ef4444", "restaurant");
        when(categoryService.findAllByUser(userId)).thenReturn(List.of(cat));

        mockMvc.perform(get("/api/categories").with(auth()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Alimentação"));
    }

    @Test
    void createCategory_shouldReturn201OnSuccess() throws Exception {
        UUID userId = UUID.fromString(USER_ID);
        CreateCategoryRequest request = new CreateCategoryRequest("Salário", CategoryType.INCOME, "#22c55e", "payments");
        CategoryResponse response = new CategoryResponse(UUID.randomUUID(), "Salário", CategoryType.INCOME, "#22c55e", "payments");
        when(categoryService.create(eq(userId), any())).thenReturn(response);

        mockMvc.perform(post("/api/categories")
                .with(auth())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("Salário"));
    }

    @Test
    void listCategories_shouldReturn403WhenNotAuthenticated() throws Exception {
        mockMvc.perform(get("/api/categories"))
            .andExpect(status().isForbidden());
    }

    @Test
    void updateCategory_shouldReturn403WhenNotAuthenticated() throws Exception {
        UpdateCategoryRequest request = new UpdateCategoryRequest("Novo Nome", "#22c55e", "label");
        mockMvc.perform(put("/api/categories/" + UUID.randomUUID())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isForbidden());
    }

    @Test
    void deleteCategory_shouldReturn403WhenNotAuthenticated() throws Exception {
        mockMvc.perform(delete("/api/categories/" + UUID.randomUUID()))
            .andExpect(status().isForbidden());
    }
}
