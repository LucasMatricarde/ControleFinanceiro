# Fase 2: Módulo de Transações — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o módulo de Transações (Categories + Transactions + RecurringTransaction schema), com backend REST completo e frontend Angular funcional — lista, formulário, configurações de categorias e dashboard com dados reais.

**Architecture:** Monólito modular com princípios hexagonais — cada módulo tem `domain` (entidades + ports), `application` (serviços), `infrastructure` (JPA + controllers). Frontend Angular 21 com Standalone Components, Signals e Angular Material.

**Tech Stack:** Java 21 + Spring Boot, JPA/Hibernate, PostgreSQL, Flyway, JUnit 5 + Mockito, Angular 21, TailwindCSS, Angular Material

---

## Contexto Crítico (leia antes de implementar)

### Padrões estabelecidos na Fase 1 que DEVEM ser seguidos:

**Backend — Domain entities:**
- Plain Java classes, sem dependência de Spring ou JPA
- Dois construtores: um para criação (sem `createdAt`) e um para reconstrução do banco (com todos os campos)
- Getters manuais (sem Lombok), métodos de mutação explícitos

**Backend — JPA entities:**
- Implementam `Persistable<UUID>` com campo `@Transient boolean isNew = false`
- Dois factories estáticos: `from(DomainEntity)` (para updates) e `newEntity(DomainEntity)` (para inserts, seta `isNew = true`)
- Método `toDomain()` que retorna a entidade de domínio
- `@Enumerated(EnumType.STRING)` para enums, com `length = 10` ou `length = 20`

**Backend — Repository:**
- Interface no `domain` (port), `JpaRepository` na `infrastructure`
- `RepositoryAdapter` na `infrastructure` que wraps o JpaRepository e converte domain ↔ JPA entity

**Backend — Service:**
- Interface em `application`, `Impl` em `application`
- `BusinessException(code, message)` para erros de negócio
- `@AuthenticationPrincipal String userId` nos controllers para obter o UUID do usuário autenticado

**Backend — Testes:**
- Service: `@ExtendWith(MockitoExtension.class)` + `@Mock` + `@InjectMocks`
- Controller: `@WebMvcTest(XController.class)` + `@Import(SecurityConfig.class)` + `@MockBean` para todas as deps

**Frontend — Angular:**
- Standalone components com `inject()` para injeção de dependências
- `signal()` e `computed()` para estado local
- Lazy loading de rotas
- `@AuthenticationPrincipal String userId` vindo do JWT pelo filter existente
- `providedIn: 'root'` em todos os serviços

**DB — Regras:**
- NUNCA usar tipos ENUM do PostgreSQL — usar `VARCHAR(10)` ou `VARCHAR(20)` (lição aprendida na Fase 1: V2 migration teve que converter ENUM → VARCHAR por incompatibilidade com Hibernate)
- UUID como PK, gerado pelo Java antes de salvar
- Nomes de tabelas e colunas em snake_case

---

## File Structure

### Backend — Novos arquivos

```
backend/src/main/resources/db/migration/
  V3__create_transactions_tables.sql          # tabelas categories, transactions, recurring_transactions

backend/src/main/java/com/controle/financeiro/modules/
  transactions/
    domain/
      Category.java                           # entidade de domínio
      CategoryType.java                       # enum INCOME | EXPENSE
      CategoryRepository.java                 # port (interface)
      Transaction.java                        # entidade de domínio
      TransactionType.java                    # enum INCOME | EXPENSE
      TransactionRepository.java              # port (interface)
      RecurringTransaction.java               # entidade de domínio (schema only nesta fase)
      RecurringFrequency.java                 # enum DAILY | WEEKLY | MONTHLY | YEARLY
    application/
      CategoryService.java                    # interface
      CategoryServiceImpl.java               # implementação
      TransactionService.java                 # interface
      TransactionServiceImpl.java            # implementação
      dto/
        CreateCategoryRequest.java
        UpdateCategoryRequest.java
        CategoryResponse.java
        CreateTransactionRequest.java
        UpdateTransactionRequest.java
        TransactionResponse.java
        TransactionFilter.java               # record com filtros (month, year, type, categoryId)
        MonthlySummaryResponse.java          # record com totalIncome, totalExpense, balance
    infrastructure/
      CategoryJpaEntity.java
      CategoryJpaRepository.java
      CategoryRepositoryAdapter.java
      CategoryController.java
      TransactionJpaEntity.java
      TransactionJpaRepository.java
      TransactionRepositoryAdapter.java
      TransactionController.java

backend/src/test/java/com/controle/financeiro/modules/transactions/
  application/
    CategoryServiceImplTest.java
    TransactionServiceImplTest.java
  infrastructure/
    CategoryControllerTest.java
    TransactionControllerTest.java
```

### Frontend — Novos arquivos

```
frontend/src/app/
  core/
    models/
      category.model.ts                       # interface Category
      transaction.model.ts                    # interface Transaction, TransactionFilter, MonthlySummary
    services/
      category.service.ts
      transaction.service.ts
  features/
    transactions/
      transactions-list/
        transactions-list.component.ts        # lista com filtros e tabela
      transaction-form/
        transaction-form.component.ts         # dialog criar/editar
    settings/
      categories/
        settings-categories.component.ts      # CRUD de categorias
    dashboard/
      dashboard.component.ts                  # substituir placeholder com dados reais
```

---

## Task 1: Migration V3 — Tabelas de Categorias, Transações e Recorrentes

**Files:**
- Create: `backend/src/main/resources/db/migration/V3__create_transactions_tables.sql`

- [ ] **Step 1: Escrever a migration**

```sql
-- V3__create_transactions_tables.sql

-- Categorias (por usuário — receita ou despesa)
CREATE TABLE categories (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(100) NOT NULL,
    type        VARCHAR(10)  NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    color       VARCHAR(7)   NOT NULL DEFAULT '#6366f1',
    icon        VARCHAR(50)  NOT NULL DEFAULT 'label',
    CONSTRAINT uq_category_user_name UNIQUE (user_id, name)
);

CREATE INDEX idx_categories_user ON categories(user_id);

-- Transações recorrentes (schema para Fase 2; geração automática em Fase futura)
CREATE TABLE recurring_transactions (
    id                UUID         PRIMARY KEY,
    user_id           UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id       UUID         REFERENCES categories(id) ON DELETE SET NULL,
    type              VARCHAR(10)  NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    amount            NUMERIC(15,2) NOT NULL CHECK (amount > 0),
    description       VARCHAR(255) NOT NULL,
    frequency         VARCHAR(10)  NOT NULL CHECK (frequency IN ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY')),
    start_date        DATE         NOT NULL,
    end_date          DATE,
    next_occurrence   DATE         NOT NULL,
    is_active         BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_recurring_user ON recurring_transactions(user_id);

-- Transações (hub central de lançamentos reais)
CREATE TABLE transactions (
    id                          UUID          PRIMARY KEY,
    user_id                     UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id                 UUID          REFERENCES categories(id) ON DELETE SET NULL,
    type                        VARCHAR(10)   NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    amount                      NUMERIC(15,2) NOT NULL CHECK (amount > 0),
    description                 VARCHAR(255)  NOT NULL,
    date                        DATE          NOT NULL,
    is_imported                 BOOLEAN       NOT NULL DEFAULT FALSE,
    card_installment_id         UUID,
    financing_installment_id    UUID,
    recurring_transaction_id    UUID          REFERENCES recurring_transactions(id) ON DELETE SET NULL
);

CREATE INDEX idx_transactions_user       ON transactions(user_id);
CREATE INDEX idx_transactions_user_date  ON transactions(user_id, date DESC);
CREATE INDEX idx_transactions_category   ON transactions(category_id);
```

- [ ] **Step 2: Verificar que o backend inicia sem erros**

```bash
cd backend && ./mvnw spring-boot:run
```

Esperado: `Started ControleFinanceiroApplication` sem erros de Flyway.

- [ ] **Step 3: Commit**

```bash
git add backend/src/main/resources/db/migration/V3__create_transactions_tables.sql
git commit -m "feat: add V3 migration - categories, transactions, recurring_transactions tables"
```

---

## Task 2: Category — Domain + Application

**Files:**
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/domain/CategoryType.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/domain/Category.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/domain/CategoryRepository.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/dto/CreateCategoryRequest.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/dto/UpdateCategoryRequest.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/dto/CategoryResponse.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/CategoryService.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/CategoryServiceImpl.java`
- Test: `backend/src/test/java/com/controle/financeiro/modules/transactions/application/CategoryServiceImplTest.java`

- [ ] **Step 1: Escrever o teste de `CategoryServiceImpl` (deve FALHAR pois o código não existe)**

```java
// CategoryServiceImplTest.java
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
}
```

- [ ] **Step 2: Rodar para confirmar que FALHA**

```bash
cd backend && ./mvnw test -pl . -Dtest=CategoryServiceImplTest -q
```

Esperado: `COMPILATION ERROR` — classes ainda não existem.

- [ ] **Step 3: Implementar o domínio**

```java
// CategoryType.java
package com.controle.financeiro.modules.transactions.domain;
public enum CategoryType { INCOME, EXPENSE }
```

```java
// Category.java
package com.controle.financeiro.modules.transactions.domain;

import java.util.UUID;

public class Category {
    private final UUID id;
    private final UUID userId;
    private String name;
    private final CategoryType type;
    private String color;
    private String icon;

    public Category(UUID id, UUID userId, String name, CategoryType type, String color, String icon) {
        this.id = id;
        this.userId = userId;
        this.name = name;
        this.type = type;
        this.color = color;
        this.icon = icon;
    }

    public UUID getId()           { return id; }
    public UUID getUserId()       { return userId; }
    public String getName()       { return name; }
    public CategoryType getType() { return type; }
    public String getColor()      { return color; }
    public String getIcon()       { return icon; }

    public void update(String name, String color, String icon) {
        this.name = name;
        this.color = color;
        this.icon = icon;
    }
}
```

```java
// CategoryRepository.java
package com.controle.financeiro.modules.transactions.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CategoryRepository {
    Category save(Category category);
    Optional<Category> findById(UUID id);
    List<Category> findAllByUserId(UUID userId);
    List<Category> findAllByUserIdAndType(UUID userId, CategoryType type);
    boolean existsByUserIdAndName(UUID userId, String name);
    void deleteById(UUID id);
}
```

- [ ] **Step 4: Implementar DTOs e serviço**

```java
// CreateCategoryRequest.java
package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.CategoryType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateCategoryRequest(
    @NotBlank @Size(max = 100) String name,
    @NotNull CategoryType type,
    @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String color,
    @NotBlank @Size(max = 50) String icon
) {}
```

```java
// UpdateCategoryRequest.java
package com.controle.financeiro.modules.transactions.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateCategoryRequest(
    @NotBlank @Size(max = 100) String name,
    @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String color,
    @NotBlank @Size(max = 50) String icon
) {}
```

```java
// CategoryResponse.java
package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.Category;
import com.controle.financeiro.modules.transactions.domain.CategoryType;
import java.util.UUID;

public record CategoryResponse(UUID id, String name, CategoryType type, String color, String icon) {
    public static CategoryResponse from(Category c) {
        return new CategoryResponse(c.getId(), c.getName(), c.getType(), c.getColor(), c.getIcon());
    }
}
```

```java
// CategoryService.java
package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import java.util.List;
import java.util.UUID;

public interface CategoryService {
    CategoryResponse create(UUID userId, CreateCategoryRequest request);
    CategoryResponse update(UUID userId, UUID categoryId, UpdateCategoryRequest request);
    List<CategoryResponse> findAllByUser(UUID userId);
    void delete(UUID userId, UUID categoryId);
}
```

```java
// CategoryServiceImpl.java
package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryServiceImpl(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Override
    public CategoryResponse create(UUID userId, CreateCategoryRequest request) {
        if (categoryRepository.existsByUserIdAndName(userId, request.name())) {
            throw new BusinessException("CATEGORY_NAME_TAKEN", "Categoria com esse nome já existe");
        }
        Category category = new Category(
            UUID.randomUUID(), userId, request.name(),
            request.type(), request.color(), request.icon()
        );
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Override
    public CategoryResponse update(UUID userId, UUID categoryId, UpdateCategoryRequest request) {
        Category category = findOwned(userId, categoryId);
        category.update(request.name(), request.color(), request.icon());
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Override
    public List<CategoryResponse> findAllByUser(UUID userId) {
        return categoryRepository.findAllByUserId(userId)
            .stream().map(CategoryResponse::from).toList();
    }

    @Override
    public void delete(UUID userId, UUID categoryId) {
        findOwned(userId, categoryId);
        categoryRepository.deleteById(categoryId);
    }

    private Category findOwned(UUID userId, UUID categoryId) {
        return categoryRepository.findById(categoryId)
            .filter(c -> c.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("CATEGORY_NOT_FOUND", "Categoria não encontrada"));
    }
}
```

- [ ] **Step 5: Rodar os testes para confirmar que PASSAM**

```bash
cd backend && ./mvnw test -pl . -Dtest=CategoryServiceImplTest -q
```

Esperado: `BUILD SUCCESS`, 4 testes passando.

- [ ] **Step 6: Commit**

```bash
git add backend/src/main/java/com/controle/financeiro/modules/transactions/
git add backend/src/test/java/com/controle/financeiro/modules/transactions/application/CategoryServiceImplTest.java
git commit -m "feat: add Category domain, service, and DTOs"
```

---

## Task 3: Category — Infrastructure + REST API

**Files:**
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/CategoryJpaEntity.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/CategoryJpaRepository.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/CategoryRepositoryAdapter.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/CategoryController.java`
- Test: `backend/src/test/java/com/controle/financeiro/modules/transactions/infrastructure/CategoryControllerTest.java`

- [ ] **Step 1: Escrever o teste do controller (deve FALHAR)**

```java
// CategoryControllerTest.java
package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.application.CategoryService;
import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.CategoryType;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import com.controle.financeiro.shared.security.UserDetailsServiceImpl;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CategoryController.class)
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class CategoryControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean CategoryService categoryService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean UserDetailsServiceImpl userDetailsService;

    @Test
    @WithMockUser(username = "00000000-0000-0000-0000-000000000001")
    void listCategories_shouldReturn200WithList() throws Exception {
        UUID userId = UUID.fromString("00000000-0000-0000-0000-000000000001");
        CategoryResponse cat = new CategoryResponse(UUID.randomUUID(), "Alimentação", CategoryType.EXPENSE, "#ef4444", "restaurant");
        when(categoryService.findAllByUser(userId)).thenReturn(List.of(cat));

        mockMvc.perform(get("/api/categories"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Alimentação"));
    }

    @Test
    @WithMockUser(username = "00000000-0000-0000-0000-000000000001")
    void createCategory_shouldReturn201OnSuccess() throws Exception {
        UUID userId = UUID.fromString("00000000-0000-0000-0000-000000000001");
        CreateCategoryRequest request = new CreateCategoryRequest("Salário", CategoryType.INCOME, "#22c55e", "payments");
        CategoryResponse response = new CategoryResponse(UUID.randomUUID(), "Salário", CategoryType.INCOME, "#22c55e", "payments");
        when(categoryService.create(eq(userId), any())).thenReturn(response);

        mockMvc.perform(post("/api/categories")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("Salário"));
    }

    @Test
    void listCategories_shouldReturn401WhenNotAuthenticated() throws Exception {
        mockMvc.perform(get("/api/categories"))
            .andExpect(status().isUnauthorized());
    }
}
```

- [ ] **Step 2: Rodar para confirmar que FALHA**

```bash
cd backend && ./mvnw test -pl . -Dtest=CategoryControllerTest -q
```

Esperado: `COMPILATION ERROR` — `CategoryController` não existe ainda.

- [ ] **Step 3: Implementar JPA entity, repository e adapter**

```java
// CategoryJpaEntity.java
package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.Category;
import com.controle.financeiro.modules.transactions.domain.CategoryType;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;
import java.util.UUID;

@Entity
@Table(name = "categories")
public class CategoryJpaEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = false;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private CategoryType type;

    @Column(nullable = false, length = 7)
    private String color;

    @Column(nullable = false, length = 50)
    private String icon;

    protected CategoryJpaEntity() {}

    public static CategoryJpaEntity from(Category c) {
        CategoryJpaEntity e = new CategoryJpaEntity();
        e.id = c.getId();
        e.userId = c.getUserId();
        e.name = c.getName();
        e.type = c.getType();
        e.color = c.getColor();
        e.icon = c.getIcon();
        return e;
    }

    public static CategoryJpaEntity newEntity(Category c) {
        CategoryJpaEntity e = from(c);
        e.isNew = true;
        return e;
    }

    public Category toDomain() {
        return new Category(id, userId, name, type, color, icon);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
```

```java
// CategoryJpaRepository.java
package com.controle.financeiro.modules.transactions.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CategoryJpaRepository extends JpaRepository<CategoryJpaEntity, UUID> {
    List<CategoryJpaEntity> findAllByUserId(UUID userId);
    List<CategoryJpaEntity> findAllByUserIdAndType(UUID userId, com.controle.financeiro.modules.transactions.domain.CategoryType type);
    boolean existsByUserIdAndName(UUID userId, String name);
}
```

```java
// CategoryRepositoryAdapter.java
package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.*;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class CategoryRepositoryAdapter implements CategoryRepository {

    private final CategoryJpaRepository jpa;

    public CategoryRepositoryAdapter(CategoryJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Category save(Category category) {
        boolean exists = jpa.existsById(category.getId());
        CategoryJpaEntity entity = exists ? CategoryJpaEntity.from(category) : CategoryJpaEntity.newEntity(category);
        return jpa.save(entity).toDomain();
    }

    @Override
    public Optional<Category> findById(UUID id) {
        return jpa.findById(id).map(CategoryJpaEntity::toDomain);
    }

    @Override
    public List<Category> findAllByUserId(UUID userId) {
        return jpa.findAllByUserId(userId).stream().map(CategoryJpaEntity::toDomain).toList();
    }

    @Override
    public List<Category> findAllByUserIdAndType(UUID userId, CategoryType type) {
        return jpa.findAllByUserIdAndType(userId, type).stream().map(CategoryJpaEntity::toDomain).toList();
    }

    @Override
    public boolean existsByUserIdAndName(UUID userId, String name) {
        return jpa.existsByUserIdAndName(userId, name);
    }

    @Override
    public void deleteById(UUID id) {
        jpa.deleteById(id);
    }
}
```

- [ ] **Step 4: Implementar o controller**

```java
// CategoryController.java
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
```

- [ ] **Step 5: Rodar todos os testes de transactions**

```bash
cd backend && ./mvnw test -pl . -Dtest="CategoryServiceImplTest,CategoryControllerTest" -q
```

Esperado: `BUILD SUCCESS`, 7 testes passando.

- [ ] **Step 6: Commit**

```bash
git add backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/
git add backend/src/test/java/com/controle/financeiro/modules/transactions/infrastructure/CategoryControllerTest.java
git commit -m "feat: add Category infrastructure, JPA entity, and REST controller"
```

---

## Task 4: Transaction — Domain + Application

**Files:**
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/domain/TransactionType.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/domain/Transaction.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/domain/TransactionRepository.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/domain/RecurringTransaction.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/domain/RecurringFrequency.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/dto/CreateTransactionRequest.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/dto/UpdateTransactionRequest.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/dto/TransactionResponse.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/dto/TransactionFilter.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/dto/MonthlySummaryResponse.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/TransactionService.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/application/TransactionServiceImpl.java`
- Test: `backend/src/test/java/com/controle/financeiro/modules/transactions/application/TransactionServiceImplTest.java`

- [ ] **Step 1: Escrever testes (devem FALHAR)**

```java
// TransactionServiceImplTest.java
package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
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
import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransactionServiceImplTest {

    @Mock TransactionRepository transactionRepository;
    @InjectMocks TransactionServiceImpl transactionService;

    private UUID userId;
    private Transaction existing;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        existing = new Transaction(
            UUID.randomUUID(), userId, UUID.randomUUID(),
            TransactionType.EXPENSE, new BigDecimal("150.00"),
            "Supermercado", LocalDate.of(2026, 4, 10), false,
            null, null, null
        );
    }

    @Test
    void create_shouldSaveAndReturnTransaction() {
        CreateTransactionRequest req = new CreateTransactionRequest(
            existing.getCategoryId(), TransactionType.EXPENSE,
            new BigDecimal("150.00"), "Supermercado", LocalDate.of(2026, 4, 10)
        );
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(i -> i.getArgument(0));

        TransactionResponse response = transactionService.create(userId, req);

        assertThat(response.description()).isEqualTo("Supermercado");
        assertThat(response.amount()).isEqualByComparingTo(new BigDecimal("150.00"));
        verify(transactionRepository).save(any(Transaction.class));
    }

    @Test
    void delete_shouldThrowWhenTransactionNotOwnedByUser() {
        UUID otherId = UUID.randomUUID();
        when(transactionRepository.findById(existing.getId())).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> transactionService.delete(otherId, existing.getId()))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("não encontrada");
    }

    @Test
    void getMonthlySummary_shouldCalculateCorrectTotals() {
        Transaction income = new Transaction(
            UUID.randomUUID(), userId, null,
            TransactionType.INCOME, new BigDecimal("3000.00"),
            "Salário", LocalDate.of(2026, 4, 5), false,
            null, null, null
        );
        Transaction expense = new Transaction(
            UUID.randomUUID(), userId, null,
            TransactionType.EXPENSE, new BigDecimal("500.00"),
            "Aluguel", LocalDate.of(2026, 4, 10), false,
            null, null, null
        );
        when(transactionRepository.findByUserIdAndMonthYear(userId, 4, 2026))
            .thenReturn(List.of(income, expense));

        MonthlySummaryResponse summary = transactionService.getMonthlySummary(userId, 4, 2026);

        assertThat(summary.totalIncome()).isEqualByComparingTo(new BigDecimal("3000.00"));
        assertThat(summary.totalExpense()).isEqualByComparingTo(new BigDecimal("500.00"));
        assertThat(summary.balance()).isEqualByComparingTo(new BigDecimal("2500.00"));
    }
}
```

- [ ] **Step 2: Rodar para confirmar que FALHA**

```bash
cd backend && ./mvnw test -pl . -Dtest=TransactionServiceImplTest -q
```

Esperado: `COMPILATION ERROR`.

- [ ] **Step 3: Implementar enums e entidades de domínio**

```java
// TransactionType.java
package com.controle.financeiro.modules.transactions.domain;
public enum TransactionType { INCOME, EXPENSE }
```

```java
// RecurringFrequency.java
package com.controle.financeiro.modules.transactions.domain;
public enum RecurringFrequency { DAILY, WEEKLY, MONTHLY, YEARLY }
```

```java
// Transaction.java
package com.controle.financeiro.modules.transactions.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class Transaction {
    private final UUID id;
    private final UUID userId;
    private UUID categoryId;
    private final TransactionType type;
    private BigDecimal amount;
    private String description;
    private LocalDate date;
    private final boolean imported;
    private final UUID cardInstallmentId;
    private final UUID financingInstallmentId;
    private final UUID recurringTransactionId;

    public Transaction(UUID id, UUID userId, UUID categoryId, TransactionType type,
                       BigDecimal amount, String description, LocalDate date, boolean imported,
                       UUID cardInstallmentId, UUID financingInstallmentId, UUID recurringTransactionId) {
        this.id = id;
        this.userId = userId;
        this.categoryId = categoryId;
        this.type = type;
        this.amount = amount;
        this.description = description;
        this.date = date;
        this.imported = imported;
        this.cardInstallmentId = cardInstallmentId;
        this.financingInstallmentId = financingInstallmentId;
        this.recurringTransactionId = recurringTransactionId;
    }

    public UUID getId()                        { return id; }
    public UUID getUserId()                    { return userId; }
    public UUID getCategoryId()                { return categoryId; }
    public TransactionType getType()           { return type; }
    public BigDecimal getAmount()              { return amount; }
    public String getDescription()             { return description; }
    public LocalDate getDate()                 { return date; }
    public boolean isImported()                { return imported; }
    public UUID getCardInstallmentId()         { return cardInstallmentId; }
    public UUID getFinancingInstallmentId()    { return financingInstallmentId; }
    public UUID getRecurringTransactionId()    { return recurringTransactionId; }

    public void update(UUID categoryId, BigDecimal amount, String description, LocalDate date) {
        this.categoryId = categoryId;
        this.amount = amount;
        this.description = description;
        this.date = date;
    }
}
```

```java
// RecurringTransaction.java
package com.controle.financeiro.modules.transactions.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class RecurringTransaction {
    private final UUID id;
    private final UUID userId;
    private final UUID categoryId;
    private final TransactionType type;
    private final BigDecimal amount;
    private final String description;
    private final RecurringFrequency frequency;
    private final LocalDate startDate;
    private final LocalDate endDate;
    private LocalDate nextOccurrence;
    private boolean active;

    public RecurringTransaction(UUID id, UUID userId, UUID categoryId, TransactionType type,
                                BigDecimal amount, String description, RecurringFrequency frequency,
                                LocalDate startDate, LocalDate endDate, LocalDate nextOccurrence, boolean active) {
        this.id = id;
        this.userId = userId;
        this.categoryId = categoryId;
        this.type = type;
        this.amount = amount;
        this.description = description;
        this.frequency = frequency;
        this.startDate = startDate;
        this.endDate = endDate;
        this.nextOccurrence = nextOccurrence;
        this.active = active;
    }

    public UUID getId()                        { return id; }
    public UUID getUserId()                    { return userId; }
    public UUID getCategoryId()                { return categoryId; }
    public TransactionType getType()           { return type; }
    public BigDecimal getAmount()              { return amount; }
    public String getDescription()             { return description; }
    public RecurringFrequency getFrequency()   { return frequency; }
    public LocalDate getStartDate()            { return startDate; }
    public LocalDate getEndDate()              { return endDate; }
    public LocalDate getNextOccurrence()       { return nextOccurrence; }
    public boolean isActive()                  { return active; }
}
```

```java
// TransactionRepository.java
package com.controle.financeiro.modules.transactions.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TransactionRepository {
    Transaction save(Transaction transaction);
    Optional<Transaction> findById(UUID id);
    List<Transaction> findByUserIdAndMonthYear(UUID userId, int month, int year);
    List<Transaction> findRecentByUserId(UUID userId, int limit);
    void deleteById(UUID id);
}
```

- [ ] **Step 4: Implementar DTOs**

```java
// CreateTransactionRequest.java
package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.TransactionType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CreateTransactionRequest(
    UUID categoryId,
    @NotNull TransactionType type,
    @NotNull @DecimalMin("0.01") BigDecimal amount,
    @NotBlank @Size(max = 255) String description,
    @NotNull LocalDate date
) {}
```

```java
// UpdateTransactionRequest.java
package com.controle.financeiro.modules.transactions.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record UpdateTransactionRequest(
    UUID categoryId,
    @NotNull @DecimalMin("0.01") BigDecimal amount,
    @NotBlank @Size(max = 255) String description,
    @NotNull LocalDate date
) {}
```

```java
// TransactionResponse.java
package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.Transaction;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record TransactionResponse(
    UUID id, UUID categoryId, TransactionType type,
    BigDecimal amount, String description, LocalDate date, boolean imported
) {
    public static TransactionResponse from(Transaction t) {
        return new TransactionResponse(
            t.getId(), t.getCategoryId(), t.getType(),
            t.getAmount(), t.getDescription(), t.getDate(), t.isImported()
        );
    }
}
```

```java
// TransactionFilter.java
package com.controle.financeiro.modules.transactions.application.dto;

import com.controle.financeiro.modules.transactions.domain.TransactionType;
import java.util.UUID;

public record TransactionFilter(Integer month, Integer year, TransactionType type, UUID categoryId) {}
```

```java
// MonthlySummaryResponse.java
package com.controle.financeiro.modules.transactions.application.dto;

import java.math.BigDecimal;

public record MonthlySummaryResponse(BigDecimal totalIncome, BigDecimal totalExpense, BigDecimal balance) {}
```

- [ ] **Step 5: Implementar `TransactionService` e `TransactionServiceImpl`**

```java
// TransactionService.java
package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import java.util.List;
import java.util.UUID;

public interface TransactionService {
    TransactionResponse create(UUID userId, CreateTransactionRequest request);
    TransactionResponse update(UUID userId, UUID transactionId, UpdateTransactionRequest request);
    List<TransactionResponse> findByMonthYear(UUID userId, int month, int year);
    List<TransactionResponse> findRecent(UUID userId, int limit);
    MonthlySummaryResponse getMonthlySummary(UUID userId, int month, int year);
    void delete(UUID userId, UUID transactionId);
}
```

```java
// TransactionServiceImpl.java
package com.controle.financeiro.modules.transactions.application;

import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;

    public TransactionServiceImpl(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    @Override
    public TransactionResponse create(UUID userId, CreateTransactionRequest request) {
        Transaction transaction = new Transaction(
            UUID.randomUUID(), userId, request.categoryId(), request.type(),
            request.amount(), request.description(), request.date(), false,
            null, null, null
        );
        return TransactionResponse.from(transactionRepository.save(transaction));
    }

    @Override
    public TransactionResponse update(UUID userId, UUID transactionId, UpdateTransactionRequest request) {
        Transaction transaction = findOwned(userId, transactionId);
        transaction.update(request.categoryId(), request.amount(), request.description(), request.date());
        return TransactionResponse.from(transactionRepository.save(transaction));
    }

    @Override
    public List<TransactionResponse> findByMonthYear(UUID userId, int month, int year) {
        return transactionRepository.findByUserIdAndMonthYear(userId, month, year)
            .stream().map(TransactionResponse::from).toList();
    }

    @Override
    public List<TransactionResponse> findRecent(UUID userId, int limit) {
        return transactionRepository.findRecentByUserId(userId, limit)
            .stream().map(TransactionResponse::from).toList();
    }

    @Override
    public MonthlySummaryResponse getMonthlySummary(UUID userId, int month, int year) {
        List<Transaction> transactions = transactionRepository.findByUserIdAndMonthYear(userId, month, year);
        BigDecimal income = transactions.stream()
            .filter(t -> t.getType() == TransactionType.INCOME)
            .map(Transaction::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal expense = transactions.stream()
            .filter(t -> t.getType() == TransactionType.EXPENSE)
            .map(Transaction::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new MonthlySummaryResponse(income, expense, income.subtract(expense));
    }

    @Override
    public void delete(UUID userId, UUID transactionId) {
        findOwned(userId, transactionId);
        transactionRepository.deleteById(transactionId);
    }

    private Transaction findOwned(UUID userId, UUID transactionId) {
        return transactionRepository.findById(transactionId)
            .filter(t -> t.getUserId().equals(userId))
            .orElseThrow(() -> new BusinessException("TRANSACTION_NOT_FOUND", "Transação não encontrada"));
    }
}
```

- [ ] **Step 6: Rodar os testes**

```bash
cd backend && ./mvnw test -pl . -Dtest=TransactionServiceImplTest -q
```

Esperado: `BUILD SUCCESS`, 3 testes passando.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/java/com/controle/financeiro/modules/transactions/domain/Transaction.java
git add backend/src/main/java/com/controle/financeiro/modules/transactions/domain/TransactionType.java
git add backend/src/main/java/com/controle/financeiro/modules/transactions/domain/TransactionRepository.java
git add backend/src/main/java/com/controle/financeiro/modules/transactions/domain/RecurringTransaction.java
git add backend/src/main/java/com/controle/financeiro/modules/transactions/domain/RecurringFrequency.java
git add backend/src/main/java/com/controle/financeiro/modules/transactions/application/
git add backend/src/test/java/com/controle/financeiro/modules/transactions/application/TransactionServiceImplTest.java
git commit -m "feat: add Transaction and RecurringTransaction domain, service, and DTOs"
```

---

## Task 5: Transaction — Infrastructure + REST API

**Files:**
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/TransactionJpaEntity.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/TransactionJpaRepository.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/TransactionRepositoryAdapter.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/TransactionController.java`
- Test: `backend/src/test/java/com/controle/financeiro/modules/transactions/infrastructure/TransactionControllerTest.java`

- [ ] **Step 1: Escrever o teste do controller (deve FALHAR)**

```java
// TransactionControllerTest.java
package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.application.TransactionService;
import com.controle.financeiro.modules.transactions.application.dto.*;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import com.controle.financeiro.shared.security.UserDetailsServiceImpl;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(TransactionController.class)
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class TransactionControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean TransactionService transactionService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean UserDetailsServiceImpl userDetailsService;

    @Test
    @WithMockUser(username = "00000000-0000-0000-0000-000000000001")
    void listTransactions_shouldReturn200() throws Exception {
        UUID userId = UUID.fromString("00000000-0000-0000-0000-000000000001");
        TransactionResponse tx = new TransactionResponse(
            UUID.randomUUID(), UUID.randomUUID(), TransactionType.EXPENSE,
            new BigDecimal("100.00"), "Mercado", LocalDate.of(2026, 4, 10), false
        );
        when(transactionService.findByMonthYear(userId, 4, 2026)).thenReturn(List.of(tx));

        mockMvc.perform(get("/api/transactions").param("month", "4").param("year", "2026"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].description").value("Mercado"));
    }

    @Test
    @WithMockUser(username = "00000000-0000-0000-0000-000000000001")
    void createTransaction_shouldReturn201() throws Exception {
        UUID userId = UUID.fromString("00000000-0000-0000-0000-000000000001");
        CreateTransactionRequest req = new CreateTransactionRequest(
            null, TransactionType.EXPENSE, new BigDecimal("100.00"),
            "Mercado", LocalDate.of(2026, 4, 10)
        );
        TransactionResponse response = new TransactionResponse(
            UUID.randomUUID(), null, TransactionType.EXPENSE,
            new BigDecimal("100.00"), "Mercado", LocalDate.of(2026, 4, 10), false
        );
        when(transactionService.create(eq(userId), any())).thenReturn(response);

        mockMvc.perform(post("/api/transactions")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.description").value("Mercado"));
    }

    @Test
    @WithMockUser(username = "00000000-0000-0000-0000-000000000001")
    void getMonthlySummary_shouldReturn200() throws Exception {
        UUID userId = UUID.fromString("00000000-0000-0000-0000-000000000001");
        MonthlySummaryResponse summary = new MonthlySummaryResponse(
            new BigDecimal("3000.00"), new BigDecimal("1500.00"), new BigDecimal("1500.00")
        );
        when(transactionService.getMonthlySummary(userId, 4, 2026)).thenReturn(summary);

        mockMvc.perform(get("/api/transactions/summary").param("month", "4").param("year", "2026"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.balance").value(1500.00));
    }
}
```

- [ ] **Step 2: Rodar para confirmar que FALHA**

```bash
cd backend && ./mvnw test -pl . -Dtest=TransactionControllerTest -q
```

Esperado: `COMPILATION ERROR`.

- [ ] **Step 3: Implementar JPA entity, repository e adapter**

```java
// TransactionJpaEntity.java
package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.Transaction;
import com.controle.financeiro.modules.transactions.domain.TransactionType;
import jakarta.persistence.*;
import org.springframework.data.domain.Persistable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "transactions")
public class TransactionJpaEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = false;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "category_id")
    private UUID categoryId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TransactionType type;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 255)
    private String description;

    @Column(nullable = false)
    private LocalDate date;

    @Column(name = "is_imported", nullable = false)
    private boolean imported;

    @Column(name = "card_installment_id")
    private UUID cardInstallmentId;

    @Column(name = "financing_installment_id")
    private UUID financingInstallmentId;

    @Column(name = "recurring_transaction_id")
    private UUID recurringTransactionId;

    protected TransactionJpaEntity() {}

    public static TransactionJpaEntity from(Transaction t) {
        TransactionJpaEntity e = new TransactionJpaEntity();
        e.id = t.getId();
        e.userId = t.getUserId();
        e.categoryId = t.getCategoryId();
        e.type = t.getType();
        e.amount = t.getAmount();
        e.description = t.getDescription();
        e.date = t.getDate();
        e.imported = t.isImported();
        e.cardInstallmentId = t.getCardInstallmentId();
        e.financingInstallmentId = t.getFinancingInstallmentId();
        e.recurringTransactionId = t.getRecurringTransactionId();
        return e;
    }

    public static TransactionJpaEntity newEntity(Transaction t) {
        TransactionJpaEntity e = from(t);
        e.isNew = true;
        return e;
    }

    public Transaction toDomain() {
        return new Transaction(id, userId, categoryId, type, amount, description, date,
            imported, cardInstallmentId, financingInstallmentId, recurringTransactionId);
    }

    @Override public UUID getId()    { return id; }
    @Override public boolean isNew() { return isNew; }
}
```

```java
// TransactionJpaRepository.java
package com.controle.financeiro.modules.transactions.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;

public interface TransactionJpaRepository extends JpaRepository<TransactionJpaEntity, UUID> {

    @Query("SELECT t FROM TransactionJpaEntity t WHERE t.userId = :userId " +
           "AND EXTRACT(MONTH FROM t.date) = :month AND EXTRACT(YEAR FROM t.date) = :year " +
           "ORDER BY t.date DESC")
    List<TransactionJpaEntity> findByUserIdAndMonthYear(
        @Param("userId") UUID userId,
        @Param("month") int month,
        @Param("year") int year
    );

    @Query("SELECT t FROM TransactionJpaEntity t WHERE t.userId = :userId ORDER BY t.date DESC LIMIT :limit")
    List<TransactionJpaEntity> findRecentByUserId(@Param("userId") UUID userId, @Param("limit") int limit);
}
```

```java
// TransactionRepositoryAdapter.java
package com.controle.financeiro.modules.transactions.infrastructure;

import com.controle.financeiro.modules.transactions.domain.*;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class TransactionRepositoryAdapter implements TransactionRepository {

    private final TransactionJpaRepository jpa;

    public TransactionRepositoryAdapter(TransactionJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Transaction save(Transaction transaction) {
        boolean exists = jpa.existsById(transaction.getId());
        TransactionJpaEntity entity = exists
            ? TransactionJpaEntity.from(transaction)
            : TransactionJpaEntity.newEntity(transaction);
        return jpa.save(entity).toDomain();
    }

    @Override
    public Optional<Transaction> findById(UUID id) {
        return jpa.findById(id).map(TransactionJpaEntity::toDomain);
    }

    @Override
    public List<Transaction> findByUserIdAndMonthYear(UUID userId, int month, int year) {
        return jpa.findByUserIdAndMonthYear(userId, month, year)
            .stream().map(TransactionJpaEntity::toDomain).toList();
    }

    @Override
    public List<Transaction> findRecentByUserId(UUID userId, int limit) {
        return jpa.findRecentByUserId(userId, limit)
            .stream().map(TransactionJpaEntity::toDomain).toList();
    }

    @Override
    public void deleteById(UUID id) {
        jpa.deleteById(id);
    }
}
```

- [ ] **Step 4: Implementar o controller**

```java
// TransactionController.java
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
            @RequestParam(defaultValue = "#{T(java.time.LocalDate).now().getMonthValue()}") int month,
            @RequestParam(defaultValue = "#{T(java.time.LocalDate).now().getYear()}") int year) {
        return ResponseEntity.ok(transactionService.findByMonthYear(UUID.fromString(userId), month, year));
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
            @RequestParam(defaultValue = "#{T(java.time.LocalDate).now().getMonthValue()}") int month,
            @RequestParam(defaultValue = "#{T(java.time.LocalDate).now().getYear()}") int year) {
        return ResponseEntity.ok(transactionService.getMonthlySummary(UUID.fromString(userId), month, year));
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
```

- [ ] **Step 5: Rodar todos os testes do módulo**

```bash
cd backend && ./mvnw test -pl . -Dtest="CategoryServiceImplTest,CategoryControllerTest,TransactionServiceImplTest,TransactionControllerTest" -q
```

Esperado: `BUILD SUCCESS`, todos os testes passando.

- [ ] **Step 6: Rodar o backend completo e verificar endpoints**

```bash
cd backend && ./mvnw spring-boot:run &
sleep 8
# Registrar usuário de teste
curl -s -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Teste","email":"test2@test.com","password":"senha123"}' | python3 -m json.tool
```

Esperado: `{"accessToken":"...","user":{...}}` sem erros.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/java/com/controle/financeiro/modules/transactions/infrastructure/
git add backend/src/test/java/com/controle/financeiro/modules/transactions/infrastructure/TransactionControllerTest.java
git commit -m "feat: add Transaction infrastructure, JPA entity, and REST controller"
```

---

## Task 6: Frontend — Models e Services

**Files:**
- Create: `frontend/src/app/core/models/category.model.ts`
- Create: `frontend/src/app/core/models/transaction.model.ts`
- Create: `frontend/src/app/core/services/category.service.ts`
- Create: `frontend/src/app/core/services/transaction.service.ts`

- [ ] **Step 1: Criar os models TypeScript**

```typescript
// frontend/src/app/core/models/category.model.ts
export type CategoryType = 'INCOME' | 'EXPENSE';

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
}

export interface CreateCategoryRequest {
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
}

export interface UpdateCategoryRequest {
  name: string;
  color: string;
  icon: string;
}
```

```typescript
// frontend/src/app/core/models/transaction.model.ts
export type TransactionType = 'INCOME' | 'EXPENSE';

export interface Transaction {
  id: string;
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  date: string; // ISO date 'YYYY-MM-DD'
  imported: boolean;
}

export interface CreateTransactionRequest {
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
}

export interface UpdateTransactionRequest {
  categoryId: string | null;
  amount: number;
  description: string;
  date: string;
}

export interface MonthlySummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}
```

- [ ] **Step 2: Criar `CategoryService`**

```typescript
// frontend/src/app/core/services/category.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Category, CreateCategoryRequest, UpdateCategoryRequest } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/categories';

  getAll() {
    return this.http.get<Category[]>(this.apiUrl);
  }

  create(request: CreateCategoryRequest) {
    return this.http.post<Category>(this.apiUrl, request);
  }

  update(id: string, request: UpdateCategoryRequest) {
    return this.http.put<Category>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
```

- [ ] **Step 3: Criar `TransactionService`**

```typescript
// frontend/src/app/core/services/transaction.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  Transaction, CreateTransactionRequest, UpdateTransactionRequest, MonthlySummary
} from '../models/transaction.model';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/transactions';

  getByMonthYear(month: number, year: number) {
    const params = new HttpParams().set('month', month).set('year', year);
    return this.http.get<Transaction[]>(this.apiUrl, { params });
  }

  getRecent(limit = 10) {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<Transaction[]>(`${this.apiUrl}/recent`, { params });
  }

  getMonthlySummary(month: number, year: number) {
    const params = new HttpParams().set('month', month).set('year', year);
    return this.http.get<MonthlySummary>(`${this.apiUrl}/summary`, { params });
  }

  create(request: CreateTransactionRequest) {
    return this.http.post<Transaction>(this.apiUrl, request);
  }

  update(id: string, request: UpdateTransactionRequest) {
    return this.http.put<Transaction>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/app/core/models/ frontend/src/app/core/services/
git commit -m "feat: add Category and Transaction Angular models and services"
```

---

## Task 7: Frontend — Página de Listagem de Transações

**Files:**
- Create: `frontend/src/app/features/transactions/transactions-list/transactions-list.component.ts`
- Modify: `frontend/src/app/app.routes.ts`

- [ ] **Step 1: Criar o componente de listagem**

```typescript
// frontend/src/app/features/transactions/transactions-list/transactions-list.component.ts
import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { FormsModule } from '@angular/forms';
import { TransactionService } from '../../../core/services/transaction.service';
import { CategoryService } from '../../../core/services/category.service';
import { Transaction, MonthlySummary } from '../../../core/models/transaction.model';
import { Category } from '../../../core/models/category.model';

@Component({
  selector: 'app-transactions-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatChipsModule,
    DatePipe, CurrencyPipe,
  ],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-slate-800">Transações</h1>
          <p class="text-slate-500 text-sm mt-1">Gerencie suas receitas e despesas</p>
        </div>
        <button mat-flat-button color="primary" (click)="openCreateForm()">
          <mat-icon>add</mat-icon>
          Nova Transação
        </button>
      </div>

      <!-- Filtros -->
      <div class="bg-white rounded-2xl p-4 shadow-sm flex gap-4 items-center flex-wrap">
        <mat-form-field appearance="outline" class="w-36">
          <mat-label>Mês</mat-label>
          <mat-select [(ngModel)]="selectedMonth" (ngModelChange)="loadData()">
            @for (m of months; track m.value) {
              <mat-option [value]="m.value">{{ m.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-28">
          <mat-label>Ano</mat-label>
          <mat-select [(ngModel)]="selectedYear" (ngModelChange)="loadData()">
            @for (y of years; track y) {
              <mat-option [value]="y">{{ y }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (summary()) {
          <div class="flex gap-4 ml-auto">
            <div class="text-center">
              <p class="text-xs text-slate-500">Receitas</p>
              <p class="text-sm font-bold text-emerald-600">
                {{ summary()!.totalIncome | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </p>
            </div>
            <div class="text-center">
              <p class="text-xs text-slate-500">Despesas</p>
              <p class="text-sm font-bold text-red-500">
                {{ summary()!.totalExpense | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </p>
            </div>
            <div class="text-center">
              <p class="text-xs text-slate-500">Saldo</p>
              <p class="text-sm font-bold" [class]="summary()!.balance >= 0 ? 'text-primary-600' : 'text-red-500'">
                {{ summary()!.balance | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </p>
            </div>
          </div>
        }
      </div>

      <!-- Tabela -->
      <div class="bg-white rounded-2xl shadow-sm overflow-hidden">
        @if (loading()) {
          <div class="p-12 text-center text-slate-400">Carregando...</div>
        } @else if (transactions().length === 0) {
          <div class="p-12 text-center text-slate-400">
            <mat-icon class="text-5xl mb-2 opacity-30">receipt_long</mat-icon>
            <p>Nenhuma transação neste mês</p>
          </div>
        } @else {
          <table mat-table [dataSource]="transactions()" class="w-full">
            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef class="w-12"></th>
              <td mat-cell *matCellDef="let t">
                <div class="w-8 h-8 rounded-full flex items-center justify-center"
                     [class]="t.type === 'INCOME' ? 'bg-emerald-100' : 'bg-red-100'">
                  <mat-icon class="text-base"
                            [class]="t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-500'">
                    {{ t.type === 'INCOME' ? 'arrow_downward' : 'arrow_upward' }}
                  </mat-icon>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="description">
              <th mat-header-cell *matHeaderCellDef>Descrição</th>
              <td mat-cell *matCellDef="let t">
                <p class="font-medium text-slate-800">{{ t.description }}</p>
                <p class="text-xs text-slate-400">{{ getCategoryName(t.categoryId) }}</p>
              </td>
            </ng-container>

            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Data</th>
              <td mat-cell *matCellDef="let t" class="text-slate-500 text-sm">
                {{ t.date | date:'dd/MM/yyyy' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef class="text-right">Valor</th>
              <td mat-cell *matCellDef="let t" class="text-right font-semibold"
                  [class]="t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-500'">
                {{ (t.type === 'INCOME' ? '+' : '-') }}{{ t.amount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="w-24"></th>
              <td mat-cell *matCellDef="let t">
                <button mat-icon-button (click)="openEditForm(t)">
                  <mat-icon class="text-slate-400">edit</mat-icon>
                </button>
                <button mat-icon-button (click)="deleteTransaction(t.id)">
                  <mat-icon class="text-slate-400">delete</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns" class="bg-slate-50"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"
                class="hover:bg-slate-50 transition-colors border-b border-slate-100"></tr>
          </table>
        }
      </div>
    </div>
  `,
})
export class TransactionsListComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private categoryService = inject(CategoryService);
  private dialog = inject(MatDialog);

  transactions = signal<Transaction[]>([]);
  categories = signal<Category[]>([]);
  summary = signal<MonthlySummary | null>(null);
  loading = signal(false);

  selectedMonth = new Date().getMonth() + 1;
  selectedYear = new Date().getFullYear();

  displayedColumns = ['type', 'description', 'date', 'amount', 'actions'];

  months = [
    { value: 1, label: 'Janeiro' }, { value: 2, label: 'Fevereiro' },
    { value: 3, label: 'Março' }, { value: 4, label: 'Abril' },
    { value: 5, label: 'Maio' }, { value: 6, label: 'Junho' },
    { value: 7, label: 'Julho' }, { value: 8, label: 'Agosto' },
    { value: 9, label: 'Setembro' }, { value: 10, label: 'Outubro' },
    { value: 11, label: 'Novembro' }, { value: 12, label: 'Dezembro' },
  ];

  years = [2024, 2025, 2026, 2027];

  ngOnInit() {
    this.loadCategories();
    this.loadData();
  }

  loadData() {
    this.loading.set(true);
    this.transactionService.getByMonthYear(this.selectedMonth, this.selectedYear).subscribe({
      next: (data) => { this.transactions.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
    this.transactionService.getMonthlySummary(this.selectedMonth, this.selectedYear).subscribe({
      next: (s) => this.summary.set(s),
    });
  }

  loadCategories() {
    this.categoryService.getAll().subscribe({ next: (c) => this.categories.set(c) });
  }

  getCategoryName(categoryId: string | null): string {
    if (!categoryId) return 'Sem categoria';
    return this.categories().find(c => c.id === categoryId)?.name ?? 'Sem categoria';
  }

  openCreateForm() {
    import('../transaction-form/transaction-form.component').then(({ TransactionFormComponent }) => {
      const ref = this.dialog.open(TransactionFormComponent, {
        width: '480px',
        data: { categories: this.categories() },
      });
      ref.afterClosed().subscribe(saved => { if (saved) this.loadData(); });
    });
  }

  openEditForm(transaction: Transaction) {
    import('../transaction-form/transaction-form.component').then(({ TransactionFormComponent }) => {
      const ref = this.dialog.open(TransactionFormComponent, {
        width: '480px',
        data: { transaction, categories: this.categories() },
      });
      ref.afterClosed().subscribe(saved => { if (saved) this.loadData(); });
    });
  }

  deleteTransaction(id: string) {
    if (!confirm('Excluir esta transação?')) return;
    this.transactionService.delete(id).subscribe({ next: () => this.loadData() });
  }
}
```

- [ ] **Step 2: Atualizar as rotas em `app.routes.ts`**

```typescript
// frontend/src/app/app.routes.ts
import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login.component').then(m => m.LoginComponent),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register.component').then(m => m.RegisterComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./core/layout/shell/shell.component').then(m => m.ShellComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/transactions/transactions-list/transactions-list.component')
            .then(m => m.TransactionsListComponent),
      },
      {
        path: 'settings/categories',
        loadComponent: () =>
          import('./features/settings/categories/settings-categories.component')
            .then(m => m.SettingsCategoriesComponent),
      },
      { path: 'settings', redirectTo: 'settings/categories', pathMatch: 'full' },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: '/auth/login' },
];
```

- [ ] **Step 3: Verificar que a rota `/transactions` renderiza sem erros de compilação**

```bash
cd frontend && ng build --configuration=development 2>&1 | tail -20
```

Esperado: `Build at:` com 0 erros.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/app/features/transactions/transactions-list/
git add frontend/src/app/app.routes.ts
git commit -m "feat: add transactions list component and routes"
```

---

## Task 8: Frontend — Formulário de Transação (Dialog)

**Files:**
- Create: `frontend/src/app/features/transactions/transaction-form/transaction-form.component.ts`

- [ ] **Step 1: Criar o dialog de criação/edição**

```typescript
// frontend/src/app/features/transactions/transaction-form/transaction-form.component.ts
import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { TransactionService } from '../../../core/services/transaction.service';
import { Category } from '../../../core/models/category.model';
import { Transaction } from '../../../core/models/transaction.model';

interface DialogData {
  transaction?: Transaction;
  categories: Category[];
}

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatDatepickerModule,
    MatNativeDateModule, MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Editar Transação' : 'Nova Transação' }}</h2>

    <mat-dialog-content class="space-y-4 pt-4 min-w-96">
      <form [formGroup]="form" class="space-y-4">
        <!-- Tipo -->
        <div class="flex gap-3">
          <button type="button" class="flex-1 py-3 rounded-xl border-2 transition-colors font-medium text-sm"
                  [class]="form.get('type')?.value === 'EXPENSE'
                    ? 'border-red-500 bg-red-50 text-red-600'
                    : 'border-slate-200 text-slate-400 hover:border-slate-300'"
                  (click)="form.get('type')?.setValue('EXPENSE')">
            <mat-icon class="align-middle mr-1 text-base">arrow_upward</mat-icon>
            Despesa
          </button>
          <button type="button" class="flex-1 py-3 rounded-xl border-2 transition-colors font-medium text-sm"
                  [class]="form.get('type')?.value === 'INCOME'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-600'
                    : 'border-slate-200 text-slate-400 hover:border-slate-300'"
                  (click)="form.get('type')?.setValue('INCOME')">
            <mat-icon class="align-middle mr-1 text-base">arrow_downward</mat-icon>
            Receita
          </button>
        </div>

        <!-- Descrição -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Descrição</mat-label>
          <input matInput formControlName="description" />
          @if (form.get('description')?.hasError('required')) {
            <mat-error>Descrição obrigatória</mat-error>
          }
        </mat-form-field>

        <!-- Valor -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Valor (R$)</mat-label>
          <input matInput formControlName="amount" type="number" min="0.01" step="0.01" />
          @if (form.get('amount')?.hasError('required')) {
            <mat-error>Valor obrigatório</mat-error>
          }
          @if (form.get('amount')?.hasError('min')) {
            <mat-error>Valor deve ser maior que zero</mat-error>
          }
        </mat-form-field>

        <!-- Data -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Data</mat-label>
          <input matInput [matDatepicker]="picker" formControlName="date" />
          <mat-datepicker-toggle matIconSuffix [for]="picker" />
          <mat-datepicker #picker />
          @if (form.get('date')?.hasError('required')) {
            <mat-error>Data obrigatória</mat-error>
          }
        </mat-form-field>

        <!-- Categoria -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Categoria</mat-label>
          <mat-select formControlName="categoryId">
            <mat-option [value]="null">Sem categoria</mat-option>
            @for (cat of filteredCategories(); track cat.id) {
              <mat-option [value]="cat.id">
                <span class="inline-block w-3 h-3 rounded-full mr-2"
                      [style.background]="cat.color"></span>
                {{ cat.name }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (errorMessage()) {
          <div class="bg-red-50 border border-red-200 rounded-lg p-3 text-red-600 text-sm">
            {{ errorMessage() }}
          </div>
        }
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="gap-2 pb-4 pr-4">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary"
              [disabled]="form.invalid || saving()"
              (click)="save()">
        {{ saving() ? 'Salvando...' : (isEdit ? 'Salvar' : 'Criar') }}
      </button>
    </mat-dialog-actions>
  `,
})
export class TransactionFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private transactionService = inject(TransactionService);
  private dialogRef = inject(MatDialogRef<TransactionFormComponent>);
  private data: DialogData = inject(MAT_DIALOG_DATA);

  saving = signal(false);
  errorMessage = signal('');

  isEdit = !!this.data.transaction;
  categories = this.data.categories;

  form = this.fb.group({
    type: ['EXPENSE', Validators.required],
    description: ['', [Validators.required, Validators.maxLength(255)]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    date: [new Date(), Validators.required],
    categoryId: [null as string | null],
  });

  filteredCategories = signal<Category[]>([]);

  ngOnInit() {
    if (this.data.transaction) {
      const t = this.data.transaction;
      this.form.patchValue({
        type: t.type,
        description: t.description,
        amount: t.amount,
        date: new Date(t.date),
        categoryId: t.categoryId,
      });
    }
    this.updateFilteredCategories();
    this.form.get('type')?.valueChanges.subscribe(() => this.updateFilteredCategories());
  }

  updateFilteredCategories() {
    const type = this.form.get('type')?.value;
    this.filteredCategories.set(this.categories.filter(c => c.type === type));
    this.form.get('categoryId')?.setValue(null);
  }

  save() {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set('');

    const { type, description, amount, date, categoryId } = this.form.value;
    const dateStr = (date as Date).toISOString().split('T')[0];

    const obs = this.isEdit
      ? this.transactionService.update(this.data.transaction!.id, {
          categoryId: categoryId ?? null,
          amount: amount!,
          description: description!,
          date: dateStr,
        })
      : this.transactionService.create({
          categoryId: categoryId ?? null,
          type: type as 'INCOME' | 'EXPENSE',
          amount: amount!,
          description: description!,
          date: dateStr,
        });

    obs.subscribe({
      next: () => { this.saving.set(false); this.dialogRef.close(true); },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Erro ao salvar');
        this.saving.set(false);
      },
    });
  }
}
```

- [ ] **Step 2: Verificar compilação**

```bash
cd frontend && ng build --configuration=development 2>&1 | tail -20
```

Esperado: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/features/transactions/transaction-form/
git commit -m "feat: add transaction create/edit dialog form"
```

---

## Task 9: Frontend — Página de Configurações de Categorias

**Files:**
- Create: `frontend/src/app/features/settings/categories/settings-categories.component.ts`

- [ ] **Step 1: Criar o componente**

```typescript
// frontend/src/app/features/settings/categories/settings-categories.component.ts
import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CategoryService } from '../../../core/services/category.service';
import { Category } from '../../../core/models/category.model';

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4',
  '#3b82f6', '#8b5cf6', '#ec4899', '#64748b', '#10b981',
];

const PRESET_ICONS = [
  'restaurant', 'directions_car', 'home', 'shopping_cart',
  'health_and_safety', 'school', 'flight', 'sports_esports',
  'payments', 'work', 'savings', 'credit_card',
];

@Component({
  selector: 'app-settings-categories',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="space-y-6 max-w-3xl">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Categorias</h1>
        <p class="text-slate-500 text-sm mt-1">Gerencie suas categorias de receitas e despesas</p>
      </div>

      <!-- Formulário de criação -->
      <div class="bg-white rounded-2xl p-6 shadow-sm">
        <h2 class="text-base font-semibold text-slate-700 mb-4">Nova Categoria</h2>
        <form [formGroup]="form" (ngSubmit)="create()" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <mat-form-field appearance="outline">
              <mat-label>Nome</mat-label>
              <input matInput formControlName="name" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Tipo</mat-label>
              <mat-select formControlName="type">
                <mat-option value="EXPENSE">Despesa</mat-option>
                <mat-option value="INCOME">Receita</mat-option>
              </mat-select>
            </mat-form-field>
          </div>

          <div>
            <p class="text-sm text-slate-600 mb-2">Cor</p>
            <div class="flex gap-2 flex-wrap">
              @for (color of presetColors; track color) {
                <button type="button"
                        class="w-8 h-8 rounded-full border-2 transition-all"
                        [style.background]="color"
                        [class]="selectedColor() === color ? 'border-slate-800 scale-110' : 'border-transparent'"
                        (click)="selectColor(color)">
                </button>
              }
            </div>
          </div>

          <div>
            <p class="text-sm text-slate-600 mb-2">Ícone</p>
            <div class="flex gap-2 flex-wrap">
              @for (icon of presetIcons; track icon) {
                <button type="button"
                        class="w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-all"
                        [class]="selectedIcon() === icon
                          ? 'border-primary-500 bg-primary-50 text-primary-600'
                          : 'border-slate-200 text-slate-400 hover:border-slate-300'"
                        (click)="selectIcon(icon)">
                  <mat-icon class="text-base">{{ icon }}</mat-icon>
                </button>
              }
            </div>
          </div>

          @if (errorMessage()) {
            <p class="text-red-500 text-sm">{{ errorMessage() }}</p>
          }

          <button mat-flat-button color="primary" type="submit"
                  [disabled]="form.invalid || saving()">
            <mat-icon>add</mat-icon>
            Adicionar Categoria
          </button>
        </form>
      </div>

      <!-- Lista de categorias -->
      <div class="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100">
          <h2 class="text-base font-semibold text-slate-700">Minhas Categorias</h2>
        </div>
        @for (cat of categories(); track cat.id) {
          <div class="flex items-center justify-between px-6 py-4 border-b border-slate-50 hover:bg-slate-50">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center"
                   [style.background]="cat.color + '20'">
                <mat-icon [style.color]="cat.color" class="text-base">{{ cat.icon }}</mat-icon>
              </div>
              <div>
                <p class="font-medium text-slate-800">{{ cat.name }}</p>
                <p class="text-xs text-slate-400">{{ cat.type === 'INCOME' ? 'Receita' : 'Despesa' }}</p>
              </div>
            </div>
            <button mat-icon-button (click)="delete(cat)">
              <mat-icon class="text-slate-400">delete</mat-icon>
            </button>
          </div>
        } @empty {
          <div class="p-12 text-center text-slate-400">
            <mat-icon class="text-5xl mb-2 opacity-30">label</mat-icon>
            <p>Nenhuma categoria criada</p>
          </div>
        }
      </div>
    </div>
  `,
})
export class SettingsCategoriesComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private fb = inject(FormBuilder);

  categories = signal<Category[]>([]);
  saving = signal(false);
  errorMessage = signal('');
  selectedColor = signal('#ef4444');
  selectedIcon = signal('label');

  presetColors = PRESET_COLORS;
  presetIcons = PRESET_ICONS;

  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    type: ['EXPENSE', Validators.required],
  });

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.categoryService.getAll().subscribe({ next: (c) => this.categories.set(c) });
  }

  selectColor(color: string) { this.selectedColor.set(color); }
  selectIcon(icon: string)   { this.selectedIcon.set(icon); }

  create() {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.errorMessage.set('');

    this.categoryService.create({
      name: this.form.value.name!,
      type: this.form.value.type as 'INCOME' | 'EXPENSE',
      color: this.selectedColor(),
      icon: this.selectedIcon(),
    }).subscribe({
      next: () => {
        this.form.reset({ type: 'EXPENSE' });
        this.loadCategories();
        this.saving.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Erro ao criar categoria');
        this.saving.set(false);
      },
    });
  }

  delete(category: Category) {
    if (!confirm(`Excluir a categoria "${category.name}"?`)) return;
    this.categoryService.delete(category.id).subscribe({ next: () => this.loadCategories() });
  }
}
```

- [ ] **Step 2: Verificar compilação**

```bash
cd frontend && ng build --configuration=development 2>&1 | tail -20
```

Esperado: 0 erros.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/features/settings/
git commit -m "feat: add settings categories page"
```

---

## Task 10: Frontend — Dashboard com Dados Reais

**Files:**
- Modify: `frontend/src/app/features/dashboard/dashboard.component.ts`

- [ ] **Step 1: Substituir o placeholder pelo dashboard real**

```typescript
// frontend/src/app/features/dashboard/dashboard.component.ts
import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { TransactionService } from '../../core/services/transaction.service';
import { CategoryService } from '../../core/services/category.service';
import { AuthService } from '../../core/auth/auth.service';
import { Transaction, MonthlySummary } from '../../core/models/transaction.model';
import { Category } from '../../core/models/category.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-6">
      <!-- Saudação -->
      <div>
        <h1 class="text-2xl font-bold text-slate-800">
          Olá, {{ authService.currentUser()?.name?.split(' ')[0] }}!
        </h1>
        <p class="text-slate-500 text-sm mt-1">
          {{ currentMonthLabel }} {{ currentYear }}
        </p>
      </div>

      <!-- Cards de resumo -->
      @if (summary()) {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- Receitas -->
          <div class="bg-white rounded-2xl p-6 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <p class="text-sm font-medium text-slate-500">Receitas</p>
              <div class="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                <mat-icon class="text-emerald-600">arrow_downward</mat-icon>
              </div>
            </div>
            <p class="text-2xl font-bold text-emerald-600">
              {{ summary()!.totalIncome | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
            </p>
          </div>

          <!-- Despesas -->
          <div class="bg-white rounded-2xl p-6 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <p class="text-sm font-medium text-slate-500">Despesas</p>
              <div class="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                <mat-icon class="text-red-500">arrow_upward</mat-icon>
              </div>
            </div>
            <p class="text-2xl font-bold text-red-500">
              {{ summary()!.totalExpense | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
            </p>
          </div>

          <!-- Saldo -->
          <div class="bg-white rounded-2xl p-6 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <p class="text-sm font-medium text-slate-500">Saldo do Mês</p>
              <div class="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                <mat-icon class="text-primary-600">account_balance_wallet</mat-icon>
              </div>
            </div>
            <p class="text-2xl font-bold"
               [class]="summary()!.balance >= 0 ? 'text-primary-600' : 'text-red-500'">
              {{ summary()!.balance | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
            </p>
          </div>
        </div>
      } @else {
        <div class="grid grid-cols-3 gap-4">
          @for (i of [1,2,3]; track i) {
            <div class="bg-white rounded-2xl p-6 shadow-sm h-32 animate-pulse bg-slate-100"></div>
          }
        </div>
      }

      <!-- Últimas transações -->
      <div class="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div class="p-6 border-b border-slate-100 flex items-center justify-between">
          <h2 class="text-base font-semibold text-slate-700">Últimas Transações</h2>
          <a routerLink="/transactions"
             class="text-sm text-primary-600 hover:text-primary-700 font-medium">
            Ver todas
          </a>
        </div>

        @if (recentTransactions().length === 0 && !loadingTransactions()) {
          <div class="p-12 text-center text-slate-400">
            <mat-icon class="text-5xl mb-2 opacity-30">receipt_long</mat-icon>
            <p>Nenhuma transação ainda</p>
            <a routerLink="/transactions" class="mt-3 inline-block">
              <button mat-stroked-button color="primary" class="mt-3">
                Adicionar primeira transação
              </button>
            </a>
          </div>
        }

        @for (t of recentTransactions(); track t.id) {
          <div class="flex items-center justify-between px-6 py-4 border-b border-slate-50 hover:bg-slate-50">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                   [class]="t.type === 'INCOME' ? 'bg-emerald-100' : 'bg-red-100'">
                <mat-icon class="text-base"
                          [class]="t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-500'">
                  {{ t.type === 'INCOME' ? 'arrow_downward' : 'arrow_upward' }}
                </mat-icon>
              </div>
              <div>
                <p class="font-medium text-slate-800 text-sm">{{ t.description }}</p>
                <p class="text-xs text-slate-400">
                  {{ getCategoryName(t.categoryId) }} · {{ t.date | date:'dd/MM' }}
                </p>
              </div>
            </div>
            <span class="font-semibold text-sm"
                  [class]="t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-500'">
              {{ t.type === 'INCOME' ? '+' : '-' }}{{ t.amount | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
            </span>
          </div>
        }
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private categoryService = inject(CategoryService);
  authService = inject(AuthService);

  summary = signal<MonthlySummary | null>(null);
  recentTransactions = signal<Transaction[]>([]);
  categories = signal<Category[]>([]);
  loadingTransactions = signal(true);

  currentMonth = new Date().getMonth() + 1;
  currentYear = new Date().getFullYear();

  monthNames = [
    'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
    'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'
  ];

  get currentMonthLabel() { return this.monthNames[this.currentMonth - 1]; }

  ngOnInit() {
    this.categoryService.getAll().subscribe({ next: (c) => this.categories.set(c) });
    this.transactionService.getMonthlySummary(this.currentMonth, this.currentYear).subscribe({
      next: (s) => this.summary.set(s),
    });
    this.transactionService.getRecent(8).subscribe({
      next: (t) => { this.recentTransactions.set(t); this.loadingTransactions.set(false); },
      error: () => this.loadingTransactions.set(false),
    });
  }

  getCategoryName(categoryId: string | null): string {
    if (!categoryId) return 'Sem categoria';
    return this.categories().find(c => c.id === categoryId)?.name ?? 'Sem categoria';
  }
}
```

- [ ] **Step 2: Verificar compilação final completa**

```bash
cd frontend && ng build --configuration=development 2>&1 | tail -20
```

Esperado: 0 erros.

- [ ] **Step 3: Rodar todos os testes do backend uma última vez**

```bash
cd backend && ./mvnw test -q
```

Esperado: `BUILD SUCCESS`, todos os testes passando.

- [ ] **Step 4: Smoke test manual**
  1. Acessar http://localhost:4200/ → redireciona para `/auth/login`
  2. Fazer login com usuário existente
  3. Dashboard exibe cards de resumo (zerados se não há transações)
  4. Ir para `/settings/categories` → criar uma categoria "Alimentação" (Despesa, vermelho)
  5. Ir para `/transactions` → clicar "Nova Transação" → preencher e salvar
  6. Verificar que a transação aparece na lista
  7. Voltar ao Dashboard → verificar que os totais foram atualizados

- [ ] **Step 5: Commit final**

```bash
git add frontend/src/app/features/dashboard/dashboard.component.ts
git commit -m "feat: replace dashboard placeholder with real data (summary + recent transactions)"
```

---

## Self-Review

### Spec coverage

| Requisito do spec | Coberto por |
|---|---|
| Entidade `Category` (id, user_id, name, type, color, icon) | Tasks 1, 2, 3 |
| Entidade `Transaction` (id, user_id, category_id, type, amount, description, date, is_imported + nullable FKs) | Tasks 1, 4, 5 |
| Entidade `RecurringTransaction` (schema) | Tasks 1, 4 |
| CRUD de categorias por usuário | Tasks 2, 3, 9 |
| Lançamento manual de receitas e despesas | Tasks 4, 5, 7, 8 |
| Isolamento multi-usuário (filtro por user_id) | Tasks 2, 4 — `findOwned()` + queries com `userId` |
| Dashboard com resumo mensal e últimas transações | Task 10 |
| Sidebar com rota `/transactions` e `/settings` | Task 7 (routes) |

### Checklist de placeholders

- Nenhum "TODO", "TBD" ou "implement later" encontrado.
- Todos os steps de código têm código concreto.
- Todos os commands têm expected output.

### Consistência de tipos

- `CategoryType` enum Java = `'INCOME' | 'EXPENSE'` TypeScript ✓
- `TransactionType` enum Java = `'INCOME' | 'EXPENSE'` TypeScript ✓
- `TransactionResponse.date` → `LocalDate` no Java, `string` no TS (ISO `'YYYY-MM-DD'`) ✓
- `TransactionFormComponent` converte `Date` → `toISOString().split('T')[0]` antes de enviar ✓
- `MonthlySummaryResponse` Java = `MonthlySummary` TypeScript (campos idênticos) ✓
