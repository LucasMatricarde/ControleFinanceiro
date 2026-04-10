-- Alterar coluna role de tipo ENUM PostgreSQL para VARCHAR para compatibilidade com Hibernate
ALTER TABLE users ALTER COLUMN role DROP DEFAULT;
ALTER TABLE users ALTER COLUMN role TYPE VARCHAR(10) USING role::VARCHAR;
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'USER';
DROP TYPE IF EXISTS user_role;
