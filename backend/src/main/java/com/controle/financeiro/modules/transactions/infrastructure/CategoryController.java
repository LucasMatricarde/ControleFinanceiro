package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.application.CategoryService;
import com.controle.financeiro.modules.transactions.application.dto.*;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public ResponseEntity<List<CategoryResponse>> list(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(categoryService.findAllByUser(UUID.fromString(userId)));
    }

    @PostMapping
    public ResponseEntity<CategoryResponse> create(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody CreateCategoryRequest request) {
        return ResponseEntity.status(201).body(categoryService.create(UUID.fromString(userId), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CategoryResponse> update(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCategoryRequest request) {
        return ResponseEntity.ok(categoryService.update(UUID.fromString(userId), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID id) {
        categoryService.delete(UUID.fromString(userId), id);
        return ResponseEntity.noContent().build();
    }
}
