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
        // TODO: N+1 — existsById (SELECT) + save (INSERT/UPDATE). Aceitável na Fase 1;
        //  para alta carga, considerar separar UserRepository em create()/update() para
        //  eliminar o SELECT desnecessário em inserts.
        boolean exists = jpaRepository.existsById(user.getId());
        UserJpaEntity entity = exists ? UserJpaEntity.from(user) : UserJpaEntity.newEntity(user);
        UserJpaEntity saved = jpaRepository.save(entity);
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
