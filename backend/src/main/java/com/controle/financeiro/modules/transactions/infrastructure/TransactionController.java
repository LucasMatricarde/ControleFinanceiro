package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.application.TransactionService;
import com.controle.financeiro.modules.transactions.application.dto.*;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping
    public ResponseEntity<List<TransactionResponse>> list(
            @AuthenticationPrincipal String userId,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        int m = (month != null) ? month : LocalDate.now().getMonthValue();
        int y = (year != null) ? year : LocalDate.now().getYear();
        return ResponseEntity.ok(transactionService.findByMonthYear(UUID.fromString(userId), m, y));
    }

    @GetMapping("/recent")
    public ResponseEntity<List<TransactionResponse>> recent(
            @AuthenticationPrincipal String userId,
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(transactionService.findRecent(UUID.fromString(userId), limit));
    }

    @GetMapping("/summary")
    public ResponseEntity<MonthlySummaryResponse> summary(
            @AuthenticationPrincipal String userId,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        int m = (month != null) ? month : LocalDate.now().getMonthValue();
        int y = (year != null) ? year : LocalDate.now().getYear();
        return ResponseEntity.ok(transactionService.getMonthlySummary(UUID.fromString(userId), m, y));
    }

    @PostMapping
    public ResponseEntity<TransactionResponse> create(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody CreateTransactionRequest request) {
        return ResponseEntity.status(201).body(transactionService.create(UUID.fromString(userId), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TransactionResponse> update(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateTransactionRequest request) {
        return ResponseEntity.ok(transactionService.update(UUID.fromString(userId), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID id) {
        transactionService.delete(UUID.fromString(userId), id);
        return ResponseEntity.noContent().build();
    }
}
