package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.application.CardPurchaseService;
import com.controle.financeiro.modules.cards.application.dto.CardPurchaseRequest;
import com.controle.financeiro.modules.cards.application.dto.CardPurchaseResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/cards/{cardId}/purchases")
public class CardPurchaseController {

    private final CardPurchaseService cardPurchaseService;

    public CardPurchaseController(CardPurchaseService cardPurchaseService) {
        this.cardPurchaseService = cardPurchaseService;
    }

    @PostMapping
    public ResponseEntity<CardPurchaseResponse> create(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID cardId,
            @Valid @RequestBody CardPurchaseRequest request) {
        // Garante que cardId do path prevaleça (ou poderia validar contra request.cardId())
        CardPurchaseRequest withCardId = new CardPurchaseRequest(
            cardId, request.categoryId(), request.totalAmount(),
            request.description(), request.purchaseDate(), request.installmentsCount()
        );
        return ResponseEntity.status(201)
            .body(cardPurchaseService.create(UUID.fromString(userId), withCardId));
    }
}
