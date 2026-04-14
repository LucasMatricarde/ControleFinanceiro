package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.application.CardPurchaseService;
import com.controle.financeiro.modules.cards.application.dto.FaturaHistoryItem;
import com.controle.financeiro.modules.cards.application.dto.FaturaResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/cards/{cardId}/fatura")
public class FaturaController {

    private final CardPurchaseService cardPurchaseService;

    public FaturaController(CardPurchaseService cardPurchaseService) {
        this.cardPurchaseService = cardPurchaseService;
    }

    @GetMapping
    public ResponseEntity<FaturaResponse> getFatura(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID cardId,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month) {
        int y = (year != null) ? year : LocalDate.now().getYear();
        int m = (month != null) ? month : LocalDate.now().getMonthValue();
        return ResponseEntity.ok(cardPurchaseService.getFatura(UUID.fromString(userId), cardId, y, m));
    }

    @GetMapping("/history")
    public ResponseEntity<List<FaturaHistoryItem>> getHistory(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID cardId) {
        return ResponseEntity.ok(cardPurchaseService.getFaturaHistory(UUID.fromString(userId), cardId));
    }
}
