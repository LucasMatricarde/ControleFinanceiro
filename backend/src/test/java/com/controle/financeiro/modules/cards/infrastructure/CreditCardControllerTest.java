package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.application.CreditCardService;
import com.controle.financeiro.modules.cards.application.dto.CreditCardRequest;
import com.controle.financeiro.modules.cards.application.dto.CreditCardResponse;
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

@WebMvcTest(CreditCardController.class)
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class CreditCardControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean CreditCardService creditCardService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean UserDetailsServiceImpl userDetailsService;

    private static final String USER_ID = "00000000-0000-0000-0000-000000000001";

    private RequestPostProcessor authenticatedAs(String userId) {
        return SecurityMockMvcRequestPostProcessors.authentication(
            new UsernamePasswordAuthenticationToken(userId, null, List.of())
        );
    }

    @Test
    void listCards_shouldReturn200() throws Exception {
        CreditCardResponse card = new CreditCardResponse(
            UUID.randomUUID(), "Nubank", 15, 2, new BigDecimal("5000.00")
        );
        when(creditCardService.findByUser(any(UUID.class))).thenReturn(List.of(card));

        mockMvc.perform(get("/api/cards").with(authenticatedAs(USER_ID)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Nubank"));
    }

    @Test
    void createCard_shouldReturn201() throws Exception {
        CreditCardRequest req = new CreditCardRequest("Nubank", 15, 2, new BigDecimal("5000.00"));
        CreditCardResponse response = new CreditCardResponse(
            UUID.randomUUID(), "Nubank", 15, 2, new BigDecimal("5000.00")
        );
        when(creditCardService.create(any(UUID.class), any())).thenReturn(response);

        mockMvc.perform(post("/api/cards")
                .with(authenticatedAs(USER_ID))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("Nubank"));
    }

    @Test
    void deleteCard_shouldReturn204() throws Exception {
        UUID cardId = UUID.randomUUID();
        doNothing().when(creditCardService).delete(any(UUID.class), eq(cardId));

        mockMvc.perform(delete("/api/cards/" + cardId).with(authenticatedAs(USER_ID)))
            .andExpect(status().isNoContent());
    }

    @Test
    void deleteCard_shouldReturn404WhenNotFound() throws Exception {
        UUID cardId = UUID.randomUUID();
        doThrow(new BusinessException("CARD_NOT_FOUND", "Cartão não encontrado"))
            .when(creditCardService).delete(any(UUID.class), eq(cardId));

        mockMvc.perform(delete("/api/cards/" + cardId).with(authenticatedAs(USER_ID)))
            .andExpect(status().isNotFound());
    }

    @Test
    void listCards_shouldReturn403WhenNotAuthenticated() throws Exception {
        mockMvc.perform(get("/api/cards"))
            .andExpect(status().isForbidden());
    }
}
