# Fase 1: Fundação & Autenticação — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar a infraestrutura base do projeto (backend Spring Boot + frontend Angular) com autenticação JWT completa — registro, login, proteção de rotas e layout principal.

**Architecture:** Monólito modular com princípios hexagonais por módulo. O módulo `users` segue a divisão `domain / application / infrastructure`. O frontend usa Angular 21 Standalone Components com Signals, TailwindCSS e Angular Material.

**Tech Stack:** Java 21, Spring Boot 3.x, Spring Security, JJWT, Flyway, PostgreSQL, JUnit 5, Mockito, Testcontainers | Angular 21, TailwindCSS v4, Angular Material 21, HttpClient

---

## Estrutura de Arquivos

### Backend (`backend/`)

```
backend/
├── pom.xml
├── src/
│   ├── main/
│   │   ├── java/com/controle/financeiro/
│   │   │   ├── ControleFinanceiroApplication.java
│   │   │   ├── shared/
│   │   │   │   ├── config/
│   │   │   │   │   ├── SecurityConfig.java
│   │   │   │   │   └── JwtConfig.java
│   │   │   │   ├── security/
│   │   │   │   │   ├── JwtTokenProvider.java
│   │   │   │   │   ├── JwtAuthenticationFilter.java
│   │   │   │   │   └── UserDetailsServiceImpl.java
│   │   │   │   └── exception/
│   │   │   │       ├── GlobalExceptionHandler.java
│   │   │   │       ├── ApiError.java
│   │   │   │       └── BusinessException.java
│   │   │   └── modules/
│   │   │       └── users/
│   │   │           ├── domain/
│   │   │           │   ├── User.java
│   │   │           │   ├── UserRole.java
│   │   │           │   └── UserRepository.java
│   │   │           ├── application/
│   │   │           │   ├── UserService.java
│   │   │           │   ├── UserServiceImpl.java
│   │   │           │   └── dto/
│   │   │           │       ├── RegisterRequest.java
│   │   │           │       ├── LoginRequest.java
│   │   │           │       ├── AuthResponse.java
│   │   │           │       └── UserProfileResponse.java
│   │   │           └── infrastructure/
│   │   │               ├── UserJpaEntity.java
│   │   │               ├── UserJpaRepository.java
│   │   │               ├── UserRepositoryAdapter.java
│   │   │               └── UserController.java
│   │   └── resources/
│   │       ├── application.yml
│   │       └── db/migration/
│   │           └── V1__create_users_table.sql
│   └── test/
│       └── java/com/controle/financeiro/
│           ├── shared/
│           │   └── security/
│           │       └── JwtTokenProviderTest.java
│           └── modules/
│               └── users/
│                   ├── application/
│                   │   └── UserServiceImplTest.java
│                   └── infrastructure/
│                       └── UserControllerTest.java
```

### Frontend (`frontend/`)

```
frontend/
├── package.json
├── angular.json
├── tailwind.config.js
├── src/
│   ├── app/
│   │   ├── app.config.ts
│   │   ├── app.routes.ts
│   │   ├── core/
│   │   │   ├── auth/
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.guard.ts
│   │   │   │   ├── jwt.interceptor.ts
│   │   │   │   └── models/
│   │   │   │       ├── auth-response.model.ts
│   │   │   │       └── user.model.ts
│   │   │   └── layout/
│   │   │       ├── shell/
│   │   │       │   └── shell.component.ts
│   │   │       └── sidebar/
│   │   │           └── sidebar.component.ts
│   │   └── features/
│   │       └── auth/
│   │           ├── login/
│   │           │   └── login.component.ts
│   │           └── register/
│   │               └── register.component.ts
│   ├── styles.css
│   └── index.html
```

---

## Task 1: Scaffolding do Backend

**Files:**
- Create: `backend/pom.xml`
- Create: `backend/src/main/java/com/controle/financeiro/ControleFinanceiroApplication.java`
- Create: `backend/src/main/resources/application.yml`

- [ ] **Step 1: Criar estrutura do projeto Spring Boot**

Na raiz `/home/lucas/ProjetosPessoais/ControleFinanceiro`, criar o diretório `backend/` e o `pom.xml`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.4</version>
    </parent>

    <groupId>com.controle</groupId>
    <artifactId>financeiro</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>controle-financeiro</name>

    <properties>
        <java.version>21</java.version>
        <jjwt.version>0.12.6</jjwt.version>
    </properties>

    <dependencies>
        <!-- Web -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- Security -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>

        <!-- Data / JPA -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>

        <!-- Validation -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>

        <!-- PostgreSQL -->
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- Flyway -->
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-core</artifactId>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-database-postgresql</artifactId>
        </dependency>

        <!-- JWT -->
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-api</artifactId>
            <version>${jjwt.version}</version>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-impl</artifactId>
            <version>${jjwt.version}</version>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-jackson</artifactId>
            <version>${jjwt.version}</version>
            <scope>runtime</scope>
        </dependency>

        <!-- Lombok -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>

        <!-- Test -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.springframework.security</groupId>
            <artifactId>spring-security-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>postgresql</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>junit-jupiter</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
```

- [ ] **Step 2: Criar classe principal da aplicação**

`backend/src/main/java/com/controle/financeiro/ControleFinanceiroApplication.java`:

```java
package com.controle.financeiro;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ControleFinanceiroApplication {
    public static void main(String[] args) {
        SpringApplication.run(ControleFinanceiroApplication.class, args);
    }
}
```

- [ ] **Step 3: Criar application.yml**

`backend/src/main/resources/application.yml`:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/controle_financeiro
    username: ${DB_USERNAME:postgres}
    password: ${DB_PASSWORD:postgres}
    driver-class-name: org.postgresql.Driver
  jpa:
    hibernate:
      ddl-auto: validate
    show-sql: false
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
        format_sql: true
  flyway:
    enabled: true
    locations: classpath:db/migration

jwt:
  secret: ${JWT_SECRET:your-256-bit-secret-key-change-in-production-environment}
  access-token-expiration: 900000       # 15 minutos em ms
  refresh-token-expiration: 604800000   # 7 dias em ms

server:
  port: 8080

logging:
  level:
    com.controle.financeiro: DEBUG
```

- [ ] **Step 4: Criar application.yml para testes**

`backend/src/test/resources/application-test.yml`:

```yaml
spring:
  jpa:
    hibernate:
      ddl-auto: validate
    show-sql: true
  flyway:
    enabled: true
    locations: classpath:db/migration

jwt:
  secret: test-secret-key-for-unit-and-integration-tests-256bits
  access-token-expiration: 900000
  refresh-token-expiration: 604800000
```

- [ ] **Step 5: Verificar que o projeto compila**

```bash
cd backend && mvn compile -q
```

Expected: `BUILD SUCCESS`

- [ ] **Step 6: Commit**

```bash
git add backend/
git commit -m "feat: scaffold backend Spring Boot project"
```

---

## Task 2: Migration do Banco e Domínio de Usuários

**Files:**
- Create: `backend/src/main/resources/db/migration/V1__create_users_table.sql`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/domain/UserRole.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/domain/User.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/domain/UserRepository.java`

- [ ] **Step 1: Escrever o teste do domínio User**

`backend/src/test/java/com/controle/financeiro/modules/users/domain/UserTest.java`:

```java
package com.controle.financeiro.modules.users.domain;

import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.assertj.core.api.Assertions.*;

class UserTest {

    @Test
    void shouldCreateUserWithRequiredFields() {
        UUID id = UUID.randomUUID();
        User user = new User(id, "João Silva", "joao@email.com", "hashed_password", UserRole.USER);

        assertThat(user.getId()).isEqualTo(id);
        assertThat(user.getName()).isEqualTo("João Silva");
        assertThat(user.getEmail()).isEqualTo("joao@email.com");
        assertThat(user.getRole()).isEqualTo(UserRole.USER);
        assertThat(user.getCreatedAt()).isNotNull();
    }
}
```

- [ ] **Step 2: Rodar teste para confirmar falha**

```bash
cd backend && mvn test -pl . -Dtest=UserTest -q 2>&1 | tail -5
```

Expected: `COMPILATION FAILURE` (classes não existem ainda)

- [ ] **Step 3: Criar migration SQL**

`backend/src/main/resources/db/migration/V1__create_users_table.sql`:

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('USER', 'ADMIN');

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          VARCHAR(255)        NOT NULL,
    email         VARCHAR(255)        NOT NULL UNIQUE,
    password_hash VARCHAR(255)        NOT NULL,
    role          user_role           NOT NULL DEFAULT 'USER',
    created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
```

- [ ] **Step 4: Criar enum UserRole**

`backend/src/main/java/com/controle/financeiro/modules/users/domain/UserRole.java`:

```java
package com.controle.financeiro.modules.users.domain;

public enum UserRole {
    USER,
    ADMIN
}
```

- [ ] **Step 5: Criar entidade de domínio User**

`backend/src/main/java/com/controle/financeiro/modules/users/domain/User.java`:

```java
package com.controle.financeiro.modules.users.domain;

import java.time.Instant;
import java.util.UUID;

public class User {

    private final UUID id;
    private String name;
    private final String email;
    private String passwordHash;
    private final UserRole role;
    private final Instant createdAt;

    public User(UUID id, String name, String email, String passwordHash, UserRole role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.createdAt = Instant.now();
    }

    // Construtor completo (para reconstrução do banco)
    public User(UUID id, String name, String email, String passwordHash, UserRole role, Instant createdAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public UserRole getRole() { return role; }
    public Instant getCreatedAt() { return createdAt; }

    public void updateName(String newName) {
        this.name = newName;
    }

    public void updatePassword(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
    }
}
```

- [ ] **Step 6: Criar interface UserRepository (port)**

`backend/src/main/java/com/controle/financeiro/modules/users/domain/UserRepository.java`:

```java
package com.controle.financeiro.modules.users.domain;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository {
    User save(User user);
    Optional<User> findById(UUID id);
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
}
```

- [ ] **Step 7: Rodar teste do domínio**

```bash
cd backend && mvn test -Dtest=UserTest -q
```

Expected: `Tests run: 1, Failures: 0, Errors: 0`

- [ ] **Step 8: Commit**

```bash
git add backend/
git commit -m "feat: add User domain entity, UserRole enum and UserRepository port"
```

---

## Task 3: Camada de Aplicação (Use Cases de Usuário)

**Files:**
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/application/dto/RegisterRequest.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/application/dto/LoginRequest.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/application/dto/AuthResponse.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/application/dto/UserProfileResponse.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/application/UserService.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/application/UserServiceImpl.java`
- Create: `backend/src/main/java/com/controle/financeiro/shared/exception/BusinessException.java`
- Test: `backend/src/test/java/com/controle/financeiro/modules/users/application/UserServiceImplTest.java`

- [ ] **Step 1: Criar exceção de negócio**

`backend/src/main/java/com/controle/financeiro/shared/exception/BusinessException.java`:

```java
package com.controle.financeiro.shared.exception;

public class BusinessException extends RuntimeException {
    private final String code;

    public BusinessException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() { return code; }
}
```

- [ ] **Step 2: Criar DTOs**

`backend/src/main/java/com/controle/financeiro/modules/users/application/dto/RegisterRequest.java`:

```java
package com.controle.financeiro.modules.users.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
    @NotBlank String name,
    @Email @NotBlank String email,
    @NotBlank @Size(min = 8) String password
) {}
```

`backend/src/main/java/com/controle/financeiro/modules/users/application/dto/LoginRequest.java`:

```java
package com.controle.financeiro.modules.users.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
    @Email @NotBlank String email,
    @NotBlank String password
) {}
```

`backend/src/main/java/com/controle/financeiro/modules/users/application/dto/AuthResponse.java`:

```java
package com.controle.financeiro.modules.users.application.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;

public record AuthResponse(
    String accessToken,
    String tokenType,
    @JsonIgnore String refreshToken,   // usado pelo controller para setar cookie, não vai no JSON
    UserProfileResponse user
) {
    public static AuthResponse of(String accessToken, String refreshToken, UserProfileResponse user) {
        return new AuthResponse(accessToken, "Bearer", refreshToken, user);
    }
}
```

`backend/src/main/java/com/controle/financeiro/modules/users/application/dto/UserProfileResponse.java`:

```java
package com.controle.financeiro.modules.users.application.dto;

import com.controle.financeiro.modules.users.domain.User;
import java.util.UUID;

public record UserProfileResponse(
    UUID id,
    String name,
    String email,
    String role
) {
    public static UserProfileResponse from(User user) {
        return new UserProfileResponse(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getRole().name()
        );
    }
}
```

- [ ] **Step 3: Criar interface UserService**

`backend/src/main/java/com/controle/financeiro/modules/users/application/UserService.java`:

```java
package com.controle.financeiro.modules.users.application;

import com.controle.financeiro.modules.users.application.dto.*;
import com.controle.financeiro.modules.users.domain.User;
import java.util.UUID;

public interface UserService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    AuthResponse refresh(String refreshToken);
    UserProfileResponse getProfile(UUID userId);
    UserProfileResponse updateName(UUID userId, String newName);
    void updatePassword(UUID userId, String currentPassword, String newPassword);
}
```

- [ ] **Step 4: Escrever testes do UserServiceImpl**

`backend/src/test/java/com/controle/financeiro/modules/users/application/UserServiceImplTest.java`:

```java
package com.controle.financeiro.modules.users.application;

import com.controle.financeiro.modules.users.application.dto.*;
import com.controle.financeiro.modules.users.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock UserRepository userRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock JwtTokenProvider jwtTokenProvider;

    @InjectMocks UserServiceImpl userService;

    private User existingUser;

    @BeforeEach
    void setUp() {
        existingUser = new User(
            UUID.randomUUID(), "Maria", "maria@email.com", "hashed_pw", UserRole.USER
        );
    }

    @Test
    void register_shouldCreateUserAndReturnToken() {
        RegisterRequest request = new RegisterRequest("João", "joao@email.com", "senha123");
        when(userRepository.existsByEmail("joao@email.com")).thenReturn(false);
        when(passwordEncoder.encode("senha123")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(jwtTokenProvider.generateAccessToken(any())).thenReturn("jwt-token");
        when(jwtTokenProvider.generateRefreshToken(any())).thenReturn("refresh-token");

        AuthResponse response = userService.register(request);

        assertThat(response.accessToken()).isEqualTo("jwt-token");
        assertThat(response.refreshToken()).isEqualTo("refresh-token");
        assertThat(response.user().email()).isEqualTo("joao@email.com");
        verify(userRepository).save(any(User.class));
    }

    @Test
    void register_shouldThrowWhenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest("João", "maria@email.com", "senha123");
        when(userRepository.existsByEmail("maria@email.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.register(request))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("já cadastrado");
    }

    @Test
    void login_shouldReturnTokenOnValidCredentials() {
        LoginRequest request = new LoginRequest("maria@email.com", "senha123");
        when(userRepository.findByEmail("maria@email.com")).thenReturn(Optional.of(existingUser));
        when(passwordEncoder.matches("senha123", "hashed_pw")).thenReturn(true);
        when(jwtTokenProvider.generateAccessToken(any())).thenReturn("jwt-token");
        when(jwtTokenProvider.generateRefreshToken(any())).thenReturn("refresh-token");

        AuthResponse response = userService.login(request);

        assertThat(response.accessToken()).isEqualTo("jwt-token");
    }

    @Test
    void login_shouldThrowOnInvalidPassword() {
        LoginRequest request = new LoginRequest("maria@email.com", "wrong");
        when(userRepository.findByEmail("maria@email.com")).thenReturn(Optional.of(existingUser));
        when(passwordEncoder.matches("wrong", "hashed_pw")).thenReturn(false);

        assertThatThrownBy(() -> userService.login(request))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("inválidos");
    }

    @Test
    void getProfile_shouldReturnUserProfile() {
        when(userRepository.findById(existingUser.getId())).thenReturn(Optional.of(existingUser));

        UserProfileResponse profile = userService.getProfile(existingUser.getId());

        assertThat(profile.name()).isEqualTo("Maria");
        assertThat(profile.email()).isEqualTo("maria@email.com");
    }
}
```

- [ ] **Step 5: Rodar testes para confirmar falha**

```bash
cd backend && mvn test -Dtest=UserServiceImplTest -q 2>&1 | tail -5
```

Expected: `COMPILATION FAILURE` (UserServiceImpl não existe ainda)

- [ ] **Step 6: Implementar UserServiceImpl**

`backend/src/main/java/com/controle/financeiro/modules/users/application/UserServiceImpl.java`:

```java
package com.controle.financeiro.modules.users.application;

import com.controle.financeiro.modules.users.application.dto.*;
import com.controle.financeiro.modules.users.domain.*;
import com.controle.financeiro.shared.exception.BusinessException;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public UserServiceImpl(UserRepository userRepository,
                           PasswordEncoder passwordEncoder,
                           JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException("EMAIL_TAKEN", "E-mail já cadastrado");
        }
        User user = new User(
            UUID.randomUUID(),
            request.name(),
            request.email(),
            passwordEncoder.encode(request.password()),
            UserRole.USER
        );
        userRepository.save(user);
        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user);
        return AuthResponse.of(accessToken, refreshToken, UserProfileResponse.from(user));
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
            .orElseThrow(() -> new BusinessException("INVALID_CREDENTIALS", "Credenciais inválidos"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessException("INVALID_CREDENTIALS", "Credenciais inválidos");
        }
        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user);
        return AuthResponse.of(accessToken, refreshToken, UserProfileResponse.from(user));
    }

    @Override
    public UserProfileResponse getProfile(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "Usuário não encontrado"));
        return UserProfileResponse.from(user);
    }

    @Override
    public UserProfileResponse updateName(UUID userId, String newName) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "Usuário não encontrado"));
        user.updateName(newName);
        userRepository.save(user);
        return UserProfileResponse.from(user);
    }

    @Override
    public AuthResponse refresh(String refreshToken) {
        if (!jwtTokenProvider.isTokenValid(refreshToken)) {
            throw new BusinessException("INVALID_TOKEN", "Refresh token inválido ou expirado");
        }
        UUID userId = jwtTokenProvider.extractUserId(refreshToken);
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "Usuário não encontrado"));
        String newAccessToken = jwtTokenProvider.generateAccessToken(user);
        return AuthResponse.of(newAccessToken, UserProfileResponse.from(user));
    }

    @Override
    public void updatePassword(UUID userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new BusinessException("USER_NOT_FOUND", "Usuário não encontrado"));
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BusinessException("INVALID_PASSWORD", "Senha atual incorreta");
        }
        user.updatePassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}
```

- [ ] **Step 7: Rodar testes**

```bash
cd backend && mvn test -Dtest=UserServiceImplTest -q
```

Expected: `Tests run: 5, Failures: 0, Errors: 0`

- [ ] **Step 8: Commit**

```bash
git add backend/
git commit -m "feat: add UserService use cases with tests"
```

---

## Task 4: JWT e Spring Security

**Files:**
- Create: `backend/src/main/java/com/controle/financeiro/shared/security/JwtTokenProvider.java`
- Create: `backend/src/main/java/com/controle/financeiro/shared/security/JwtAuthenticationFilter.java`
- Create: `backend/src/main/java/com/controle/financeiro/shared/security/UserDetailsServiceImpl.java`
- Create: `backend/src/main/java/com/controle/financeiro/shared/config/JwtConfig.java`
- Create: `backend/src/main/java/com/controle/financeiro/shared/config/SecurityConfig.java`
- Test: `backend/src/test/java/com/controle/financeiro/shared/security/JwtTokenProviderTest.java`

- [ ] **Step 1: Escrever testes do JwtTokenProvider**

`backend/src/test/java/com/controle/financeiro/shared/security/JwtTokenProviderTest.java`:

```java
package com.controle.financeiro.shared.security;

import com.controle.financeiro.modules.users.domain.User;
import com.controle.financeiro.modules.users.domain.UserRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider provider;
    private User user;

    @BeforeEach
    void setUp() {
        // secret com 64+ chars para HMAC-SHA256
        String secret = "test-secret-key-for-unit-tests-that-is-long-enough-256-bits-ok";
        provider = new JwtTokenProvider(secret, 900_000L, 604_800_000L);
        user = new User(UUID.randomUUID(), "João", "joao@email.com", "hash", UserRole.USER);
    }

    @Test
    void shouldGenerateAndValidateAccessToken() {
        String token = provider.generateAccessToken(user);
        assertThat(token).isNotBlank();
        assertThat(provider.isTokenValid(token)).isTrue();
    }

    @Test
    void shouldExtractUserIdFromToken() {
        String token = provider.generateAccessToken(user);
        UUID extractedId = provider.extractUserId(token);
        assertThat(extractedId).isEqualTo(user.getId());
    }

    @Test
    void shouldReturnFalseForTamperedToken() {
        String token = provider.generateAccessToken(user) + "tampered";
        assertThat(provider.isTokenValid(token)).isFalse();
    }
}
```

- [ ] **Step 2: Rodar testes para confirmar falha**

```bash
cd backend && mvn test -Dtest=JwtTokenProviderTest -q 2>&1 | tail -5
```

Expected: `COMPILATION FAILURE`

- [ ] **Step 3: Criar JwtConfig**

`backend/src/main/java/com/controle/financeiro/shared/config/JwtConfig.java`:

```java
package com.controle.financeiro.shared.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "jwt")
public record JwtConfig(
    String secret,
    long accessTokenExpiration,
    long refreshTokenExpiration
) {}
```

- [ ] **Step 4: Criar JwtTokenProvider**

`backend/src/main/java/com/controle/financeiro/shared/security/JwtTokenProvider.java`:

```java
package com.controle.financeiro.shared.security;

import com.controle.financeiro.modules.users.domain.User;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtTokenProvider {

    private final SecretKey key;
    private final long accessTokenExpiration;
    private final long refreshTokenExpiration;

    public JwtTokenProvider(
            @org.springframework.beans.factory.annotation.Value("${jwt.secret}") String secret,
            @org.springframework.beans.factory.annotation.Value("${jwt.access-token-expiration}") long accessTokenExpiration,
            @org.springframework.beans.factory.annotation.Value("${jwt.refresh-token-expiration}") long refreshTokenExpiration) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessTokenExpiration = accessTokenExpiration;
        this.refreshTokenExpiration = refreshTokenExpiration;
    }

    public String generateAccessToken(User user) {
        return buildToken(user, accessTokenExpiration);
    }

    public String generateRefreshToken(User user) {
        return buildToken(user, refreshTokenExpiration);
    }

    private String buildToken(User user, long expirationMs) {
        Date now = new Date();
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    public boolean isTokenValid(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    public UUID extractUserId(String token) {
        return UUID.fromString(parseClaims(token).getSubject());
    }

    public String extractEmail(String token) {
        return parseClaims(token).get("email", String.class);
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
```

- [ ] **Step 5: Rodar testes JWT**

```bash
cd backend && mvn test -Dtest=JwtTokenProviderTest -q
```

Expected: `Tests run: 3, Failures: 0, Errors: 0`

- [ ] **Step 6: Criar UserDetailsServiceImpl**

`backend/src/main/java/com/controle/financeiro/shared/security/UserDetailsServiceImpl.java`:

```java
package com.controle.financeiro.shared.security;

import com.controle.financeiro.modules.users.domain.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    public UserDetailsServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return userRepository.findByEmail(email)
            .map(user -> new org.springframework.security.core.userdetails.User(
                user.getId().toString(),
                user.getPasswordHash(),
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
            ))
            .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
    }
}
```

- [ ] **Step 7: Criar JwtAuthenticationFilter**

`backend/src/main/java/com/controle/financeiro/shared/security/JwtAuthenticationFilter.java`:

```java
package com.controle.financeiro.shared.security;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;

    public JwtAuthenticationFilter(JwtTokenProvider jwtTokenProvider) {
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String token = extractToken(request);
        if (StringUtils.hasText(token) && jwtTokenProvider.isTokenValid(token)) {
            String userId = jwtTokenProvider.extractUserId(token).toString();
            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                userId, null, List.of(new SimpleGrantedAuthority("ROLE_USER"))
            );
            SecurityContextHolder.getContext().setAuthentication(auth);
        }
        filterChain.doFilter(request, response);
    }

    private String extractToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
```

- [ ] **Step 8: Criar SecurityConfig**

`backend/src/main/java/com/controle/financeiro/shared/config/SecurityConfig.java`:

```java
package com.controle.financeiro.shared.config;

import com.controle.financeiro.shared.security.JwtAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/refresh").permitAll()
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:4200"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
```

- [ ] **Step 9: Habilitar ConfigurationProperties no main**

Adicionar a anotação na `ControleFinanceiroApplication.java`:

```java
@SpringBootApplication
@EnableScheduling
@org.springframework.boot.context.properties.ConfigurationPropertiesScan
public class ControleFinanceiroApplication { ... }
```

- [ ] **Step 10: Commit**

```bash
git add backend/
git commit -m "feat: add JWT provider, security filter and Spring Security config"
```

---

## Task 5: Infraestrutura JPA e Controller de Usuários

**Files:**
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/infrastructure/UserJpaEntity.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/infrastructure/UserJpaRepository.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/infrastructure/UserRepositoryAdapter.java`
- Create: `backend/src/main/java/com/controle/financeiro/modules/users/infrastructure/UserController.java`
- Create: `backend/src/main/java/com/controle/financeiro/shared/exception/GlobalExceptionHandler.java`
- Create: `backend/src/main/java/com/controle/financeiro/shared/exception/ApiError.java`
- Test: `backend/src/test/java/com/controle/financeiro/modules/users/infrastructure/UserControllerTest.java`

- [ ] **Step 1: Criar UserJpaEntity**

`backend/src/main/java/com/controle/financeiro/modules/users/infrastructure/UserJpaEntity.java`:

```java
package com.controle.financeiro.modules.users.infrastructure;

import com.controle.financeiro.modules.users.domain.User;
import com.controle.financeiro.modules.users.domain.UserRole;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
public class UserJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "user_role")
    private UserRole role;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    protected UserJpaEntity() {}

    public static UserJpaEntity from(User user) {
        UserJpaEntity entity = new UserJpaEntity();
        entity.id = user.getId();
        entity.name = user.getName();
        entity.email = user.getEmail();
        entity.passwordHash = user.getPasswordHash();
        entity.role = user.getRole();
        entity.createdAt = user.getCreatedAt();
        return entity;
    }

    public User toDomain() {
        return new User(id, name, email, passwordHash, role, createdAt);
    }

    public UUID getId() { return id; }
}
```

- [ ] **Step 2: Criar UserJpaRepository**

`backend/src/main/java/com/controle/financeiro/modules/users/infrastructure/UserJpaRepository.java`:

```java
package com.controle.financeiro.modules.users.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

interface UserJpaRepository extends JpaRepository<UserJpaEntity, UUID> {
    Optional<UserJpaEntity> findByEmail(String email);
    boolean existsByEmail(String email);
}
```

- [ ] **Step 3: Criar UserRepositoryAdapter**

`backend/src/main/java/com/controle/financeiro/modules/users/infrastructure/UserRepositoryAdapter.java`:

```java
package com.controle.financeiro.modules.users.infrastructure;

import com.controle.financeiro.modules.users.domain.User;
import com.controle.financeiro.modules.users.domain.UserRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public class UserRepositoryAdapter implements UserRepository {

    private final UserJpaRepository jpaRepository;

    public UserRepositoryAdapter(UserJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public User save(User user) {
        UserJpaEntity saved = jpaRepository.save(UserJpaEntity.from(user));
        return saved.toDomain();
    }

    @Override
    public Optional<User> findById(UUID id) {
        return jpaRepository.findById(id).map(UserJpaEntity::toDomain);
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return jpaRepository.findByEmail(email).map(UserJpaEntity::toDomain);
    }

    @Override
    public boolean existsByEmail(String email) {
        return jpaRepository.existsByEmail(email);
    }
}
```

- [ ] **Step 4: Criar ApiError e GlobalExceptionHandler**

`backend/src/main/java/com/controle/financeiro/shared/exception/ApiError.java`:

```java
package com.controle.financeiro.shared.exception;

import java.time.Instant;

public record ApiError(
    String code,
    String message,
    Instant timestamp
) {
    public static ApiError of(String code, String message) {
        return new ApiError(code, message, Instant.now());
    }
}
```

`backend/src/main/java/com/controle/financeiro/shared/exception/GlobalExceptionHandler.java`:

```java
package com.controle.financeiro.shared.exception;

import org.springframework.http.*;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiError> handleBusiness(BusinessException ex) {
        HttpStatus status = ex.getCode().equals("EMAIL_TAKEN") ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(ApiError.of(ex.getCode(), ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
            .map(FieldError::getDefaultMessage)
            .collect(Collectors.joining(", "));
        return ResponseEntity.badRequest().body(ApiError.of("VALIDATION_ERROR", message));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleGeneric(Exception ex) {
        return ResponseEntity.internalServerError()
            .body(ApiError.of("INTERNAL_ERROR", "Erro interno do servidor"));
    }
}
```

- [ ] **Step 5: Criar UserController**

`backend/src/main/java/com/controle/financeiro/modules/users/infrastructure/UserController.java`:

```java
package com.controle.financeiro.modules.users.infrastructure;

import com.controle.financeiro.modules.users.application.UserService;
import com.controle.financeiro.modules.users.application.dto.*;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/auth/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request,
                                                  HttpServletResponse response) {
        AuthResponse auth = userService.register(request);
        setRefreshCookie(response, auth.refreshToken());
        return ResponseEntity.status(201).body(auth);
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request,
                                               HttpServletResponse response) {
        AuthResponse auth = userService.login(request);
        setRefreshCookie(response, auth.refreshToken());
        return ResponseEntity.ok(auth);
    }

    private void setRefreshCookie(HttpServletResponse response, String refreshToken) {
        Cookie cookie = new Cookie("refreshToken", refreshToken);
        cookie.setHttpOnly(true);
        cookie.setSecure(false); // true em produção com HTTPS
        cookie.setPath("/api/auth/refresh");
        cookie.setMaxAge(7 * 24 * 60 * 60); // 7 dias
        response.addCookie(cookie);
    }

    @GetMapping("/users/me")
    public ResponseEntity<UserProfileResponse> getProfile(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(userService.getProfile(UUID.fromString(userId)));
    }

    @PutMapping("/users/me/name")
    public ResponseEntity<UserProfileResponse> updateName(
            @AuthenticationPrincipal String userId,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(userService.updateName(UUID.fromString(userId), body.get("name")));
    }

    @PostMapping("/auth/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = "refreshToken", required = false) String refreshToken) {
        if (refreshToken == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(userService.refresh(refreshToken));
    }

    @PutMapping("/users/me/password")
    public ResponseEntity<Void> updatePassword(
            @AuthenticationPrincipal String userId,
            @RequestBody Map<String, String> body) {
        userService.updatePassword(
            UUID.fromString(userId),
            body.get("currentPassword"),
            body.get("newPassword")
        );
        return ResponseEntity.noContent().build();
    }
}
```

- [ ] **Step 6: Escrever teste de integração do controller**

`backend/src/test/java/com/controle/financeiro/modules/users/infrastructure/UserControllerTest.java`:

```java
package com.controle.financeiro.modules.users.infrastructure;

import com.controle.financeiro.modules.users.application.UserService;
import com.controle.financeiro.modules.users.application.dto.*;
import com.controle.financeiro.shared.security.JwtTokenProvider;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(UserController.class)
@Import(com.controle.financeiro.shared.config.SecurityConfig.class)
class UserControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean UserService userService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean com.controle.financeiro.shared.security.UserDetailsServiceImpl userDetailsService;

    @Test
    void register_shouldReturn201OnSuccess() throws Exception {
        RegisterRequest request = new RegisterRequest("João", "joao@email.com", "senha123");
        UserProfileResponse profile = new UserProfileResponse(UUID.randomUUID(), "João", "joao@email.com", "USER");
        AuthResponse response = AuthResponse.of("jwt-token", "refresh-token", profile);
        when(userService.register(any())).thenReturn(response);

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.accessToken").value("jwt-token"))
            .andExpect(jsonPath("$.user.email").value("joao@email.com"))
            .andExpect(jsonPath("$.refreshToken").doesNotExist()); // @JsonIgnore
    }

    @Test
    void register_shouldReturn400WhenEmailIsInvalid() throws Exception {
        RegisterRequest request = new RegisterRequest("João", "not-an-email", "senha123");

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isBadRequest());
    }

    @Test
    void login_shouldReturn200OnSuccess() throws Exception {
        LoginRequest request = new LoginRequest("joao@email.com", "senha123");
        UserProfileResponse profile = new UserProfileResponse(UUID.randomUUID(), "João", "joao@email.com", "USER");
        AuthResponse response = AuthResponse.of("jwt-token", "refresh-token", profile);
        when(userService.login(any())).thenReturn(response);

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").value("jwt-token"));
    }
}
```

- [ ] **Step 7: Rodar todos os testes do backend**

```bash
cd backend && mvn test -q
```

Expected: `Tests run: X, Failures: 0, Errors: 0` (todos passando)

- [ ] **Step 8: Commit**

```bash
git add backend/
git commit -m "feat: add JPA infrastructure, UserController and GlobalExceptionHandler"
```

---

## Task 6: Scaffolding do Frontend Angular

**Files:**
- Create: `frontend/` (projeto Angular via CLI)
- Create: `frontend/tailwind.config.js`
- Create: `frontend/src/styles.css`

- [ ] **Step 1: Criar projeto Angular**

```bash
cd /home/lucas/ProjetosPessoais/ControleFinanceiro
npx @angular/cli@21 new frontend \
  --routing=true \
  --style=css \
  --standalone=true \
  --skip-git=true \
  --skip-tests=false
```

- [ ] **Step 2: Instalar dependências**

```bash
cd frontend
npm install -D tailwindcss @tailwindcss/vite
npm install @angular/material@21 apexcharts ng-apexcharts
```

- [ ] **Step 3: Configurar TailwindCSS**

`frontend/tailwind.config.js`:

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#f0f4ff',
          100: '#e0eaff',
          500: '#4f6ef7',
          600: '#3b5bdb',
          700: '#2f4ac7',
          900: '#1e3494',
        },
        surface: {
          50:  '#f8fafc',
          100: '#f1f5f9',
          800: '#1e293b',
          900: '#0f172a',
        },
      },
    },
  },
  plugins: [],
};
```

`frontend/src/styles.css`:

```css
@import "tailwindcss";
@import "@angular/material/prebuilt-themes/azure-blue.css";

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: 'Inter', 'Roboto', sans-serif;
  background-color: #f8fafc;
  color: #1e293b;
}
```

- [ ] **Step 4: Verificar que o app compila**

```bash
cd frontend && npx ng build --configuration=development 2>&1 | tail -5
```

Expected: `Application bundle generation complete`

- [ ] **Step 5: Commit**

```bash
cd ..
git add frontend/
git commit -m "feat: scaffold Angular frontend with TailwindCSS and Angular Material"
```

---

## Task 7: Core Auth — Models, Service e Interceptor

**Files:**
- Create: `frontend/src/app/core/auth/models/auth-response.model.ts`
- Create: `frontend/src/app/core/auth/models/user.model.ts`
- Create: `frontend/src/app/core/auth/auth.service.ts`
- Create: `frontend/src/app/core/auth/jwt.interceptor.ts`
- Create: `frontend/src/app/core/auth/auth.guard.ts`

- [ ] **Step 1: Criar modelos**

`frontend/src/app/core/auth/models/user.model.ts`:

```typescript
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}
```

`frontend/src/app/core/auth/models/auth-response.model.ts`:

```typescript
import { UserProfile } from './user.model';

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  user: UserProfile;
}
```

- [ ] **Step 2: Criar AuthService**

`frontend/src/app/core/auth/auth.service.ts`:

```typescript
import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { AuthResponse } from './models/auth-response.model';
import { UserProfile } from './models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:8080/api';
  private readonly tokenKey = 'access_token';

  private _currentUser = signal<UserProfile | null>(null);
  private _accessToken = signal<string | null>(null);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._accessToken() !== null);

  constructor(private http: HttpClient, private router: Router) {
    const token = sessionStorage.getItem(this.tokenKey);
    if (token) {
      this._accessToken.set(token);
    }
  }

  register(name: string, email: string, password: string) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, { name, email, password })
      .pipe(tap(response => this.handleAuth(response)));
  }

  login(email: string, password: string) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, { email, password })
      .pipe(tap(response => this.handleAuth(response)));
  }

  logout() {
    sessionStorage.removeItem(this.tokenKey);
    this._accessToken.set(null);
    this._currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this._accessToken();
  }

  private handleAuth(response: AuthResponse) {
    sessionStorage.setItem(this.tokenKey, response.accessToken);
    this._accessToken.set(response.accessToken);
    this._currentUser.set(response.user);
  }
}
```

- [ ] **Step 3: Criar JWT Interceptor**

`frontend/src/app/core/auth/jwt.interceptor.ts`:

```typescript
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  if (token) {
    const authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`)
    });
    return next(authReq);
  }

  return next(req);
};
```

- [ ] **Step 4: Criar Auth Guard**

`frontend/src/app/core/auth/auth.guard.ts`:

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/auth/login']);
};
```

- [ ] **Step 5: Commit**

```bash
cd /home/lucas/ProjetosPessoais/ControleFinanceiro
git add frontend/
git commit -m "feat: add AuthService, JWT interceptor and auth guard"
```

---

## Task 8: Telas de Login e Registro

**Files:**
- Create: `frontend/src/app/features/auth/login/login.component.ts`
- Create: `frontend/src/app/features/auth/register/register.component.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/src/app/app.config.ts`

- [ ] **Step 1: Configurar app.config.ts**

`frontend/src/app/app.config.ts`:

```typescript
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { routes } from './app.routes';
import { jwtInterceptor } from './core/auth/jwt.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor])),
    provideAnimationsAsync(),
  ],
};
```

- [ ] **Step 2: Configurar rotas**

`frontend/src/app/app.routes.ts`:

```typescript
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
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: '/auth/login' },
];
```

- [ ] **Step 3: Criar LoginComponent**

`frontend/src/app/features/auth/login/login.component.ts`:

```typescript
import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      <div class="w-full max-w-md">
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-white">Controle Financeiro</h1>
          <p class="text-slate-400 mt-2">Acesse sua conta</p>
        </div>

        <div class="bg-surface-800 rounded-2xl p-8 shadow-2xl">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-6">
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>E-mail</mat-label>
              <input matInput formControlName="email" type="email" autocomplete="email" />
              <mat-error *ngIf="form.get('email')?.hasError('required')">E-mail obrigatório</mat-error>
              <mat-error *ngIf="form.get('email')?.hasError('email')">E-mail inválido</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Senha</mat-label>
              <input matInput formControlName="password"
                     [type]="showPassword() ? 'text' : 'password'"
                     autocomplete="current-password" />
              <button mat-icon-button matSuffix type="button" (click)="showPassword.set(!showPassword())">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error *ngIf="form.get('password')?.hasError('required')">Senha obrigatória</mat-error>
            </mat-form-field>

            @if (errorMessage()) {
              <div class="bg-red-900/30 border border-red-700 rounded-lg p-3 text-red-300 text-sm">
                {{ errorMessage() }}
              </div>
            }

            <button mat-flat-button color="primary" type="submit"
                    class="w-full h-12 text-base"
                    [disabled]="form.invalid || loading()">
              @if (loading()) {
                <mat-spinner diameter="24" class="inline-block" />
              } @else {
                Entrar
              }
            </button>
          </form>

          <p class="text-center text-slate-400 mt-6 text-sm">
            Não tem conta?
            <a routerLink="/auth/register" class="text-primary-500 hover:text-primary-400 font-medium">
              Cadastre-se
            </a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  loading = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {}

  onSubmit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set('');

    const { email, password } = this.form.value;
    this.authService.login(email!, password!).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Erro ao fazer login');
        this.loading.set(false);
      },
    });
  }
}
```

- [ ] **Step 4: Criar RegisterComponent**

`frontend/src/app/features/auth/register/register.component.ts`:

```typescript
import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      <div class="w-full max-w-md">
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-white">Controle Financeiro</h1>
          <p class="text-slate-400 mt-2">Crie sua conta</p>
        </div>

        <div class="bg-surface-800 rounded-2xl p-8 shadow-2xl">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-6">
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Nome completo</mat-label>
              <input matInput formControlName="name" autocomplete="name" />
              <mat-error *ngIf="form.get('name')?.hasError('required')">Nome obrigatório</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="w-full">
              <mat-label>E-mail</mat-label>
              <input matInput formControlName="email" type="email" autocomplete="email" />
              <mat-error *ngIf="form.get('email')?.hasError('email')">E-mail inválido</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Senha</mat-label>
              <input matInput formControlName="password"
                     [type]="showPassword() ? 'text' : 'password'"
                     autocomplete="new-password" />
              <button mat-icon-button matSuffix type="button" (click)="showPassword.set(!showPassword())">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error *ngIf="form.get('password')?.hasError('minlength')">Mínimo 8 caracteres</mat-error>
            </mat-form-field>

            @if (errorMessage()) {
              <div class="bg-red-900/30 border border-red-700 rounded-lg p-3 text-red-300 text-sm">
                {{ errorMessage() }}
              </div>
            }

            <button mat-flat-button color="primary" type="submit"
                    class="w-full h-12 text-base"
                    [disabled]="form.invalid || loading()">
              @if (loading()) {
                <mat-spinner diameter="24" class="inline-block" />
              } @else {
                Criar conta
              }
            </button>
          </form>

          <p class="text-center text-slate-400 mt-6 text-sm">
            Já tem conta?
            <a routerLink="/auth/login" class="text-primary-500 hover:text-primary-400 font-medium">
              Entrar
            </a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  loading = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {}

  onSubmit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set('');

    const { name, email, password } = this.form.value;
    this.authService.register(name!, email!, password!).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Erro ao criar conta');
        this.loading.set(false);
      },
    });
  }
}
```

- [ ] **Step 5: Verificar que o frontend compila**

```bash
cd frontend && npx ng build --configuration=development 2>&1 | tail -5
```

Expected: `Application bundle generation complete`

- [ ] **Step 6: Commit**

```bash
cd ..
git add frontend/
git commit -m "feat: add login and register screens with Angular Material"
```

---

## Task 9: Layout Principal (Shell + Sidebar)

**Files:**
- Create: `frontend/src/app/core/layout/sidebar/sidebar.component.ts`
- Create: `frontend/src/app/core/layout/shell/shell.component.ts`
- Create: `frontend/src/app/features/dashboard/dashboard.component.ts`

- [ ] **Step 1: Criar SidebarComponent**

`frontend/src/app/core/layout/sidebar/sidebar.component.ts`:

```typescript
import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, MatTooltipModule],
  template: `
    <aside class="flex flex-col h-full bg-surface-800 text-white w-64 py-6">
      <!-- Logo -->
      <div class="px-6 mb-8">
        <h2 class="text-xl font-bold text-primary-500">FinanceApp</h2>
        <p class="text-xs text-slate-400 mt-1">Controle Financeiro</p>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 px-3 space-y-1">
        @for (item of navItems; track item.route) {
          <a [routerLink]="item.route"
             routerLinkActive="bg-primary-600 text-white"
             [routerLinkActiveOptions]="{ exact: item.route === '/' }"
             class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-300 hover:bg-surface-700 hover:text-white transition-colors">
            <mat-icon class="text-xl">{{ item.icon }}</mat-icon>
            <span class="text-sm font-medium">{{ item.label }}</span>
          </a>
        }
      </nav>

      <!-- Logout -->
      <div class="px-3 pt-4 border-t border-slate-700">
        <button (click)="logout.emit()"
                class="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-slate-400 hover:bg-red-900/30 hover:text-red-400 transition-colors">
          <mat-icon>logout</mat-icon>
          <span class="text-sm font-medium">Sair</span>
        </button>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  logout = output<void>();

  navItems: NavItem[] = [
    { label: 'Dashboard',     icon: 'dashboard',        route: '/dashboard' },
    { label: 'Transações',    icon: 'receipt_long',     route: '/transactions' },
    { label: 'Cartões',       icon: 'credit_card',      route: '/cards' },
    { label: 'Financiamentos',icon: 'account_balance',  route: '/financing' },
    { label: 'Previsões',     icon: 'trending_up',      route: '/forecasts' },
    { label: 'Dicas IA',      icon: 'auto_awesome',     route: '/ai-tips' },
    { label: 'Configurações', icon: 'settings',         route: '/settings' },
  ];
}
```

- [ ] **Step 2: Criar ShellComponent**

`frontend/src/app/core/layout/shell/shell.component.ts`:

```typescript
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { AuthService } from '../../auth/auth.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, MatIconModule],
  template: `
    <div class="flex h-screen overflow-hidden bg-surface-50">
      <!-- Sidebar -->
      <app-sidebar (logout)="onLogout()" />

      <!-- Main content -->
      <main class="flex-1 flex flex-col overflow-hidden">
        <!-- Top bar -->
        <header class="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
          <div></div>
          <div class="flex items-center gap-3">
            @if (authService.currentUser(); as user) {
              <span class="text-sm text-slate-600">{{ user.name }}</span>
              <div class="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white text-sm font-bold">
                {{ user.name.charAt(0).toUpperCase() }}
              </div>
            }
          </div>
        </header>

        <!-- Page content -->
        <div class="flex-1 overflow-y-auto p-6">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
})
export class ShellComponent {
  constructor(public authService: AuthService) {}

  onLogout() {
    this.authService.logout();
  }
}
```

- [ ] **Step 3: Criar DashboardComponent placeholder**

`frontend/src/app/features/dashboard/dashboard.component.ts`:

```typescript
import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    <div>
      <h1 class="text-2xl font-bold text-slate-800 mb-6">Dashboard</h1>
      <p class="text-slate-500">Em construção — próxima fase.</p>
    </div>
  `,
})
export class DashboardComponent {}
```

- [ ] **Step 4: Verificar que compila**

```bash
cd frontend && npx ng build --configuration=development 2>&1 | tail -5
```

Expected: `Application bundle generation complete`

- [ ] **Step 5: Commit**

```bash
cd ..
git add frontend/
git commit -m "feat: add Shell layout with sidebar navigation"
```

---

## Task 10: Teste de Integração End-to-End

- [ ] **Step 1: Subir PostgreSQL local (Docker)**

```bash
docker run -d \
  --name controle-financeiro-db \
  -e POSTGRES_DB=controle_financeiro \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  postgres:16
```

Expected: container ID printed, sem erros

- [ ] **Step 2: Subir o backend**

```bash
cd backend && mvn spring-boot:run -q &
sleep 10
```

Expected: `Started ControleFinanceiroApplication` no log

- [ ] **Step 3: Testar registro via curl**

```bash
curl -s -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Teste","email":"teste@email.com","password":"senha123"}' | python3 -m json.tool
```

Expected:
```json
{
  "accessToken": "eyJ...",
  "tokenType": "Bearer",
  "user": {
    "id": "...",
    "name": "Teste",
    "email": "teste@email.com",
    "role": "USER"
  }
}
```

- [ ] **Step 4: Testar login via curl**

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"teste@email.com","password":"senha123"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['accessToken'])")

curl -s http://localhost:8080/api/users/me \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

Expected:
```json
{
  "id": "...",
  "name": "Teste",
  "email": "teste@email.com",
  "role": "USER"
}
```

- [ ] **Step 5: Subir o frontend**

```bash
cd frontend && npx ng serve &
sleep 5
```

- [ ] **Step 6: Verificar no browser**

Abrir `http://localhost:4200` — deve redirecionar para `/auth/login`. Fazer login com as credenciais criadas no Step 3 — deve redirecionar para o Dashboard.

- [ ] **Step 7: Rodar todos os testes do backend**

```bash
cd backend && mvn test -q
```

Expected: `BUILD SUCCESS`, todos os testes passando

- [ ] **Step 8: Commit final da fase**

```bash
git add .
git commit -m "feat: fase 1 completa — fundação e autenticação funcionando"
```

---

## Verificação Final

- [ ] Backend: `mvn test` passa sem erros
- [ ] Frontend: `ng build` compila sem erros
- [ ] `POST /api/auth/register` retorna 201 com token JWT
- [ ] `POST /api/auth/login` retorna 200 com token JWT
- [ ] `GET /api/users/me` retorna perfil com token válido
- [ ] `GET /api/users/me` retorna 403 sem token
- [ ] Frontend: rota `/auth/login` acessível sem autenticação
- [ ] Frontend: rota `/dashboard` redireciona para login quando não autenticado
- [ ] Login funciona no browser e redireciona para o dashboard
