package com.controle.financeiro.modules.cards.infrastructure;

import com.controle.financeiro.modules.cards.application.CreditCardService;
import com.controle.financeiro.modules.cards.application.dto.CreditCardRequest;
import com.controle.financeiro.modules.cards.application.dto.CreditCardResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/cards")
public class CreditCardController {

    private final CreditCardService creditCardService;

    public CreditCardController(CreditCardService creditCardService) {
        this.creditCardService = creditCardService;
    }

    @GetMapping
    public ResponseEntity<List<CreditCardResponse>> list(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(creditCardService.findByUser(UUID.fromString(userId)));
    }

    @PostMapping
    public ResponseEntity<CreditCardResponse> create(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody CreditCardRequest request) {
        return ResponseEntity.status(201).body(creditCardService.create(UUID.fromString(userId), request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID id) {
        creditCardService.delete(UUID.fromString(userId), id);
        return ResponseEntity.noContent().build();
    }
}
