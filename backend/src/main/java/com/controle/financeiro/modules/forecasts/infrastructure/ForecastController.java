package com.controle.financeiro.modules.forecasts.infrastructure;

import com.controle.financeiro.modules.forecasts.application.BudgetService;
import com.controle.financeiro.modules.forecasts.application.ProjectionService;
import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryRequest;
import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryResponse;
import com.controle.financeiro.modules.forecasts.application.dto.ProjectionResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/forecasts")
public class ForecastController {

    private final BudgetService budgetService;
    private final ProjectionService projectionService;

    public ForecastController(BudgetService budgetService, ProjectionService projectionService) {
        this.budgetService = budgetService;
        this.projectionService = projectionService;
    }

    @GetMapping("/projection")
    public ProjectionResponse getProjection(@AuthenticationPrincipal String userId) {
        return projectionService.project(UUID.fromString(userId));
    }

    @GetMapping("/budgets")
    public List<BudgetCategoryResponse> listBudgets(
            @AuthenticationPrincipal String userId,
            @RequestParam(defaultValue = "0") int month,
            @RequestParam(defaultValue = "0") int year) {
        LocalDate now = LocalDate.now();
        int m = month == 0 ? now.getMonthValue() : month;
        int y = year == 0 ? now.getYear() : year;
        return budgetService.findByUser(UUID.fromString(userId), m, y);
    }

    @PostMapping("/budgets")
    public ResponseEntity<BudgetCategoryResponse> createOrUpdate(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody BudgetCategoryRequest request) {
        return ResponseEntity.ok(budgetService.createOrUpdate(UUID.fromString(userId), request));
    }

    @DeleteMapping("/budgets/{categoryId}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID categoryId) {
        budgetService.delete(UUID.fromString(userId), categoryId);
        return ResponseEntity.noContent().build();
    }
}
