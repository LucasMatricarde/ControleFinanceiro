package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.domain.*;
import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceImplTest {

    @Mock CategoryRepository categoryRepository;
    @InjectMocks CategoryServiceImpl categoryService;

    private UUID userId;
    private Category existingCategory;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        existingCategory = new Category(
            UUID.randomUUID(), userId, "Alimentação",
            CategoryType.EXPENSE, "#ef4444", "restaurant"
        );
    }

    @Test
    void create_shouldSaveAndReturnCategory() {
        CreateCategoryRequest request = new CreateCategoryRequest("Salário", CategoryType.INCOME, "#22c55e", "payments");
        when(categoryRepository.existsByUserIdAndName(userId, "Salário")).thenReturn(false);
        when(categoryRepository.save(any(Category.class))).thenAnswer(i -> i.getArgument(0));

        CategoryResponse response = categoryService.create(userId, request);

        assertThat(response.name()).isEqualTo("Salário");
        assertThat(response.type()).isEqualTo(CategoryType.INCOME);
        verify(categoryRepository).save(any(Category.class));
    }

    @Test
    void create_shouldThrowWhenNameAlreadyExists() {
        CreateCategoryRequest request = new CreateCategoryRequest("Alimentação", CategoryType.EXPENSE, "#ef4444", "restaurant");
        when(categoryRepository.existsByUserIdAndName(userId, "Alimentação")).thenReturn(true);

        assertThatThrownBy(() -> categoryService.create(userId, request))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("já existe");
    }

    @Test
    void findAllByUser_shouldReturnUserCategories() {
        when(categoryRepository.findAllByUserId(userId)).thenReturn(List.of(existingCategory));

        List<CategoryResponse> result = categoryService.findAllByUser(userId);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).name()).isEqualTo("Alimentação");
    }

    @Test
    void delete_shouldThrowWhenCategoryNotOwnedByUser() {
        UUID otherId = UUID.randomUUID();
        when(categoryRepository.findById(existingCategory.getId())).thenReturn(Optional.of(existingCategory));

        assertThatThrownBy(() -> categoryService.delete(otherId, existingCategory.getId()))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrada");
    }

    @Test
    void update_shouldSaveWithNewData() {
        UpdateCategoryRequest request = new UpdateCategoryRequest("Comida", "#22c55e", "fastfood");
        when(categoryRepository.findById(existingCategory.getId())).thenReturn(Optional.of(existingCategory));
        when(categoryRepository.existsByUserIdAndNameAndIdNot(userId, "Comida", existingCategory.getId())).thenReturn(false);
        when(categoryRepository.save(any(Category.class))).thenAnswer(i -> i.getArgument(0));

        CategoryResponse response = categoryService.update(userId, existingCategory.getId(), request);

        assertThat(response.name()).isEqualTo("Comida");
        assertThat(response.color()).isEqualTo("#22c55e");
        verify(categoryRepository).save(any(Category.class));
    }

    @Test
    void update_shouldThrowWhenNameAlreadyExistsForOtherCategory() {
        UpdateCategoryRequest request = new UpdateCategoryRequest("Transporte", "#3b82f6", "directions_car");
        when(categoryRepository.findById(existingCategory.getId())).thenReturn(Optional.of(existingCategory));
        when(categoryRepository.existsByUserIdAndNameAndIdNot(userId, "Transporte", existingCategory.getId())).thenReturn(true);

        assertThatThrownBy(() -> categoryService.update(userId, existingCategory.getId(), request))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("já existe");
    }

    @Test
    void update_shouldThrowWhenCategoryNotOwnedByUser() {
        UUID otherId = UUID.randomUUID();
        when(categoryRepository.findById(existingCategory.getId())).thenReturn(Optional.of(existingCategory));

        assertThatThrownBy(() -> categoryService.update(otherId, existingCategory.getId(), new UpdateCategoryRequest("X", "#000000", "label")))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrada");
    }

    @Test
    void delete_shouldCallDeleteByIdWhenOwned() {
        when(categoryRepository.findById(existingCategory.getId())).thenReturn(Optional.of(existingCategory));

        categoryService.delete(userId, existingCategory.getId());

        verify(categoryRepository).deleteById(existingCategory.getId());
    }
}
