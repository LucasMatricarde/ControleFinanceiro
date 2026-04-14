package com.controle.financeiro.modules.forecasts.application;

import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryRequest;
import com.controle.financeiro.modules.forecasts.application.dto.BudgetCategoryResponse;
import com.controle.financeiro.modules.forecasts.domain.BudgetCategory;
import com.controle.financeiro.modules.forecasts.domain.BudgetCategoryRepository;
import com.controle.financeiro.modules.transactions.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BudgetServiceImplTest {

    @Mock BudgetCategoryRepository budgetRepository;
    @Mock CategoryRepository categoryRepository;
    @Mock TransactionRepository transactionRepository;
    @InjectMocks BudgetServiceImpl budgetService;

    private UUID userId;
    private Category category;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        category = new Category(UUID.randomUUID(), userId, "Alimentação", CategoryType.EXPENSE, "#00b934", "restaurant");
    }

    @Test
    void createOrUpdate_shouldCreateNewBudgetWhenNotExists() {
        when(categoryRepository.findById(category.getId())).thenReturn(Optional.of(category));
        when(budgetRepository.findByUserIdAndCategoryId(userId, category.getId())).thenReturn(Optional.empty());
        when(budgetRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        BudgetCategoryRequest req = new BudgetCategoryRequest(category.getId(), new BigDecimal("800.00"));
        BudgetCategoryResponse response = budgetService.createOrUpdate(userId, req);

        assertThat(response.categoryName()).isEqualTo("Alimentação");
        assertThat(response.limitAmount()).isEqualByComparingTo(new BigDecimal("800.00"));
        verify(budgetRepository).save(any(BudgetCategory.class));
    }

    @Test
    void createOrUpdate_shouldUpdateExistingBudget() {
        BudgetCategory existing = new BudgetCategory(UUID.randomUUID(), userId, category.getId(), new BigDecimal("500.00"));
        when(categoryRepository.findById(category.getId())).thenReturn(Optional.of(category));
        when(budgetRepository.findByUserIdAndCategoryId(userId, category.getId())).thenReturn(Optional.of(existing));
        when(budgetRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        BudgetCategoryRequest req = new BudgetCategoryRequest(category.getId(), new BigDecimal("900.00"));
        BudgetCategoryResponse response = budgetService.createOrUpdate(userId, req);

        assertThat(response.limitAmount()).isEqualByComparingTo(new BigDecimal("900.00"));
    }

    @Test
    void createOrUpdate_shouldThrowWhenCategoryNotFound() {
        when(categoryRepository.findById(any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> budgetService.createOrUpdate(userId,
            new BudgetCategoryRequest(UUID.randomUUID(), new BigDecimal("500.00"))))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrada");
    }

    @Test
    void findByUser_shouldReturnSpentAmountForCurrentMonth() {
        BudgetCategory budget = new BudgetCategory(UUID.randomUUID(), userId, category.getId(), new BigDecimal("800.00"));
        Transaction tx = new Transaction(UUID.randomUUID(), userId, category.getId(),
            TransactionType.EXPENSE, new BigDecimal("650.00"), "Supermercado",
            LocalDate.of(2026, 4, 10), false, null, null, null);

        when(budgetRepository.findByUserId(userId)).thenReturn(List.of(budget));
        when(transactionRepository.findByUserIdAndMonthYear(userId, 4, 2026)).thenReturn(List.of(tx));
        when(categoryRepository.findById(category.getId())).thenReturn(Optional.of(category));

        List<BudgetCategoryResponse> result = budgetService.findByUser(userId, 4, 2026);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).spentAmount()).isEqualByComparingTo(new BigDecimal("650.00"));
        assertThat(result.get(0).limitAmount()).isEqualByComparingTo(new BigDecimal("800.00"));
    }

    @Test
    void delete_shouldThrowWhenBudgetNotFound() {
        when(budgetRepository.existsByUserIdAndCategoryId(userId, category.getId())).thenReturn(false);

        assertThatThrownBy(() -> budgetService.delete(userId, category.getId()))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrado");
    }

    @Test
    void delete_shouldCallDeleteWhenExists() {
        when(budgetRepository.existsByUserIdAndCategoryId(userId, category.getId())).thenReturn(true);

        budgetService.delete(userId, category.getId());

        verify(budgetRepository).deleteByUserIdAndCategoryId(userId, category.getId());
    }
}
