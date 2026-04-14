package com.controle.financeiro.modules.forecasts.infrastructure;

import com.controle.financeiro.modules.forecasts.application.BudgetService;
import com.controle.financeiro.modules.forecasts.application.ProjectionService;
import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryRequest;
import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryResponse;
import com.controle.financeiro.modules.forecasts.application.dto.ProjectionMonthResponse;
import com.controle.financeiro.modules.forecasts.application.dto.ProjectionResponse;
import com.controle.financeiro.shared.exception.BusinessException;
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

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ForecastController.class)
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class ForecastControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean BudgetService budgetService;
    @MockBean ProjectionService projectionService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean UserDetailsServiceImpl userDetailsService;

    private static final String USER_ID = "00000000-0000-0000-0000-000000000001";

    private RequestPostProcessor authenticatedAs(String userId) {
        return SecurityMockMvcRequestPostProcessors.authentication(
            new UsernamePasswordAuthenticationToken(userId, null, List.of())
        );
    }

    @Test
    void listBudgets_shouldReturn200() throws Exception {
        UUID categoryId = UUID.randomUUID();
        BudgetCategoryResponse resp = new BudgetCategoryResponse(
            UUID.randomUUID(), categoryId, "Alimentação", new BigDecimal("800.00"), new BigDecimal("650.00")
        );
        when(budgetService.findByUser(any(UUID.class), anyInt(), anyInt())).thenReturn(List.of(resp));

        mockMvc.perform(get("/api/forecasts/budgets").with(authenticatedAs(USER_ID)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].categoryName").value("Alimentação"))
            .andExpect(jsonPath("$[0].limitAmount").value(800.00));
    }

    @Test
    void createOrUpdate_shouldReturn200() throws Exception {
        UUID categoryId = UUID.randomUUID();
        BudgetCategoryRequest req = new BudgetCategoryRequest(categoryId, new BigDecimal("800.00"));
        BudgetCategoryResponse resp = new BudgetCategoryResponse(
            UUID.randomUUID(), categoryId, "Alimentação", new BigDecimal("800.00"), BigDecimal.ZERO
        );
        when(budgetService.createOrUpdate(any(UUID.class), any())).thenReturn(resp);

        mockMvc.perform(post("/api/forecasts/budgets")
                .with(authenticatedAs(USER_ID))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.categoryName").value("Alimentação"));
    }

    @Test
    void deleteBudget_shouldReturn204() throws Exception {
        UUID categoryId = UUID.randomUUID();
        doNothing().when(budgetService).delete(any(UUID.class), eq(categoryId));

        mockMvc.perform(delete("/api/forecasts/budgets/" + categoryId)
                .with(authenticatedAs(USER_ID)))
            .andExpect(status().isNoContent());
    }

    @Test
    void deleteBudget_shouldReturn404WhenNotFound() throws Exception {
        UUID categoryId = UUID.randomUUID();
        doThrow(new BusinessException("BUDGET_NOT_FOUND", "Orçamento não encontrado"))
            .when(budgetService).delete(any(UUID.class), eq(categoryId));

        mockMvc.perform(delete("/api/forecasts/budgets/" + categoryId)
                .with(authenticatedAs(USER_ID)))
            .andExpect(status().isNotFound());
    }

    @Test
    void getProjection_shouldReturn200() throws Exception {
        ProjectionResponse resp = new ProjectionResponse(new BigDecimal("5000.00"), List.of(
            new ProjectionMonthResponse(2026, 5, new BigDecimal("8000.00"),
                new BigDecimal("4000.00"), new BigDecimal("1000.00"), BigDecimal.ZERO)
        ));
        when(projectionService.project(any(UUID.class))).thenReturn(resp);

        mockMvc.perform(get("/api/forecasts/projection").with(authenticatedAs(USER_ID)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.currentBalance").value(5000.00))
            .andExpect(jsonPath("$.months[0].projectedBalance").value(8000.00));
    }

    @Test
    void listBudgets_shouldReturn403WhenNotAuthenticated() throws Exception {
        mockMvc.perform(get("/api/forecasts/budgets"))
            .andExpect(status().isForbidden());
    }
}
