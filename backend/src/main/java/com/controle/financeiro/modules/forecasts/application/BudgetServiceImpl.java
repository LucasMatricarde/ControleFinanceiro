package com.controle.financeiro.modules.forecasts.application;

import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryRequest;
import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryResponse;
import com.controle.financeiro.modules.forecasts.domain.BudgetCategory;
import com.controle.financeiro.modules.forecasts.domain.BudgetCategoryRepository;
import com.controle.financeiro.modules.transactions.domain.Category;
import com.controle.financeiro.modules.transactions.domain.CategoryRepository;
import com.controle.financeiro.modules.transactions.domain.Transaction;
import com.controle.financeiro.modules.transactions.domain.TransactionRepository;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import com.controle.financeiro.shared.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class BudgetServiceImpl implements BudgetService {

    private final BudgetCategoryRepository budgetRepository;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;

    public BudgetServiceImpl(BudgetCategoryRepository budgetRepository,
                             CategoryRepository categoryRepository,
                             TransactionRepository transactionRepository) {
        this.budgetRepository = budgetRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
    }

    @Override
    public BudgetCategoryResponse createOrUpdate(UUID userId, BudgetCategoryRequest request) {
        Category category = categoryRepository.findById(request.categoryId())
            .filter(c -> c.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("CATEGORY_NOT_FOUND", "Categoria não encontrada"));

        BudgetCategory budget = budgetRepository
            .findByUserIdAndCategoryId(userId, request.categoryId())
            .orElse(null);

        if (budget != null) {
            budget.updateLimit(request.limitAmount());
            budget = budgetRepository.save(budget);
        } else {
            budget = new BudgetCategory(UUID.randomUUID(), userId, request.categoryId(), request.limitAmount());
            budget = budgetRepository.save(budget);
        }

        return new BudgetCategoryResponse(budget.getId(), budget.getCategoryId(),
            category.getName(), budget.getLimitAmount(), BigDecimal.ZERO);
    }

    @Override
    public List<BudgetCategoryResponse> findByUser(UUID userId, int month, int year) {
        List<BudgetCategory> budgets = budgetRepository.findByUserId(userId);
        if (budgets.isEmpty()) return List.of();

        // Gasto real do mês por categoria
        List<Transaction> monthTx = transactionRepository.findByUserIdAndMonthYear(userId, month, year);
        Map<UUID, BigDecimal> spentByCategory = monthTx.stream()
            .filter(t -> t.getType() == TransactionType.EXPENSE && t.getCategoryId() != null)
            .collect(Collectors.groupingBy(
                Transaction::getCategoryId,
                Collectors.reducing(BigDecimal.ZERO, Transaction::getAmount, BigDecimal::add)
            ));

        return budgets.stream().map(b -> {
            String name = categoryRepository.findById(b.getCategoryId())
                .map(Category::getName).orElse("Categoria removida");
            BigDecimal spent = spentByCategory.getOrDefault(b.getCategoryId(), BigDecimal.ZERO);
            return new BudgetCategoryResponse(b.getId(), b.getCategoryId(), name, b.getLimitAmount(), spent);
        }).toList();
    }

    @Override
    public void delete(UUID userId, UUID categoryId) {
        if (!budgetRepository.existsByUserIdAndCategoryId(userId, categoryId)) {
            throw new BusinessException("BUDGET_NOT_FOUND", "Orçamento não encontrado");
        }
        budgetRepository.deleteByUserIdAndCategoryId(userId, categoryId);
    }
}
