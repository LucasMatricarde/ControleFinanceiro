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
