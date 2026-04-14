package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.application.CardPurchaseService;
import com.controle.financeiro.modules.cards.application.dto.*;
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

@WebMvcTest({CardPurchaseController.class, FaturaController.class})
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class CardPurchaseControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean CardPurchaseService cardPurchaseService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean UserDetailsServiceImpl userDetailsService;

    private static final String USER_ID = "00000000-0000-0000-0000-000000000001";
    private static final UUID CARD_ID = UUID.fromString("00000000-0000-0000-0000-000000000002");

    private RequestPostProcessor authenticatedAs(String userId) {
        return SecurityMockMvcRequestPostProcessors.authentication(
            new UsernamePasswordAuthenticationToken(userId, null, List.of())
        );
    }

    @Test
    void createPurchase_shouldReturn201() throws Exception {
        CardPurchaseRequest req = new CardPurchaseRequest(
            CARD_ID, null, new BigDecimal("300.00"),
            "iPhone 16", LocalDate.of(2026, 4, 10), 3
        );
        CardPurchaseResponse response = new CardPurchaseResponse(
            UUID.randomUUID(), CARD_ID, "iPhone 16",
            new BigDecimal("300.00"), 3, LocalDate.of(2026, 4, 10), null
        );
        when(cardPurchaseService.create(any(UUID.class), any())).thenReturn(response);

        mockMvc.perform(post("/api/cards/" + CARD_ID + "/purchases")
                .with(authenticatedAs(USER_ID))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.description").value("iPhone 16"))
            .andExpect(jsonPath("$.installmentsCount").value(3));
    }

    @Test
    void getFatura_shouldReturn200() throws Exception {
        FaturaResponse fatura = new FaturaResponse(
            CARD_ID, 2026, 4, new BigDecimal("300.00"),
            LocalDate.of(2026, 4, 2), List.of()
        );
        when(cardPurchaseService.getFatura(any(UUID.class), eq(CARD_ID), eq(2026), eq(4)))
            .thenReturn(fatura);

        mockMvc.perform(get("/api/cards/" + CARD_ID + "/fatura?year=2026&month=4")
                .with(authenticatedAs(USER_ID)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalAmount").value(300.00));
    }

    @Test
    void getFaturaHistory_shouldReturn200() throws Exception {
        FaturaHistoryItem item = new FaturaHistoryItem(2026, 4, new BigDecimal("300.00"), false);
        when(cardPurchaseService.getFaturaHistory(any(UUID.class), eq(CARD_ID)))
            .thenReturn(List.of(item));

        mockMvc.perform(get("/api/cards/" + CARD_ID + "/fatura/history")
                .with(authenticatedAs(USER_ID)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].totalAmount").value(300.00));
    }

    @Test
    void createPurchase_shouldReturn403WhenNotAuthenticated() throws Exception {
        mockMvc.perform(post("/api/cards/" + CARD_ID + "/purchases")
                .contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isForbidden());
    }
}
