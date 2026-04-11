package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.application.TransactionService;
import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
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
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(TransactionController.class)
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class TransactionControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean TransactionService transactionService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean UserDetailsServiceImpl userDetailsService;

    private static final String USER_ID = "00000000-0000-0000-0000-000000000001";

    private RequestPostProcessor authenticatedAs(String userId) {
        return SecurityMockMvcRequestPostProcessors.authentication(
            new UsernamePasswordAuthenticationToken(userId, null, List.of())
        );
    }

    @Test
    void listTransactions_shouldReturn200() throws Exception {
        UUID userId = UUID.fromString(USER_ID);
        TransactionResponse tx = new TransactionResponse(
            UUID.randomUUID(), UUID.randomUUID(), TransactionType.EXPENSE,
            new BigDecimal("100.00"), "Mercado", LocalDate.of(2026, 4, 10), false
        );
        when(transactionService.findByMonthYear(eq(userId), anyInt(), anyInt())).thenReturn(List.of(tx));

        mockMvc.perform(get("/api/transactions").with(authenticatedAs(USER_ID)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].description").value("Mercado"));
    }

    @Test
    void createTransaction_shouldReturn201() throws Exception {
        UUID userId = UUID.fromString(USER_ID);
        CreateTransactionRequest req = new CreateTransactionRequest(
            null, TransactionType.EXPENSE, new BigDecimal("100.00"),
            "Mercado", LocalDate.of(2026, 4, 10)
        );
        TransactionResponse response = new TransactionResponse(
            UUID.randomUUID(), null, TransactionType.EXPENSE,
            new BigDecimal("100.00"), "Mercado", LocalDate.of(2026, 4, 10), false
        );
        when(transactionService.create(eq(userId), any())).thenReturn(response);

        mockMvc.perform(post("/api/transactions")
                .with(authenticatedAs(USER_ID))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.description").value("Mercado"));
    }

    @Test
    void getMonthlySummary_shouldReturn200() throws Exception {
        UUID userId = UUID.fromString(USER_ID);
        MonthlySummaryResponse summary = new MonthlySummaryResponse(
            new BigDecimal("3000.00"), new BigDecimal("1500.00"), new BigDecimal("1500.00")
        );
        when(transactionService.getMonthlySummary(eq(userId), anyInt(), anyInt())).thenReturn(summary);

        mockMvc.perform(get("/api/transactions/summary").with(authenticatedAs(USER_ID)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalIncome").value(3000.00));
    }

    @Test
    void listTransactions_shouldReturn403WhenNotAuthenticated() throws Exception {
        mockMvc.perform(get("/api/transactions"))
            .andExpect(status().isForbidden());
    }

    @Test
    void createTransaction_shouldReturn403WhenNotAuthenticated() throws Exception {
        mockMvc.perform(post("/api/transactions")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isForbidden());
    }
}
