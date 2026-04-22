# ControleFinanceiro

Aplicação full-stack de controle financeiro pessoal.

- **Backend**: Spring Boot 3.4.4 + Java 21 + PostgreSQL
- **Frontend**: Angular 21 + TailwindCSS + Angular Material
- **Banco**: PostgreSQL 16 via Docker

---

## Pré-requisitos

| Ferramenta | Versão | Verificar |
|-----------|--------|-----------|
| Java | 21+ | `java -version` |
| Node.js | 18+ | `node -v` |
| npm | 9+ | `npm -v` |
| Docker | qualquer | `docker -v` |

> **Maven**: não precisa instalar. O projeto usa o cache local em `~/.m2/wrapper/`.

---

## 1. Banco de Dados (Docker)

### Primeira vez — criar o container

```bash
docker run -d \
  --name controle-financeiro-db \
  -e POSTGRES_DB=controle_financeiro \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5435:5432 \
  postgres:16-alpine
```

### Nas próximas vezes — iniciar o container existente

```bash
docker start controle-financeiro-db
```

### Verificar se está rodando

```bash
docker ps | grep controle-financeiro-db
```

> O banco roda na porta **5435** (para não conflitar com instalações locais de PostgreSQL).

---

## 2. Subir pelo IntelliJ IDEA (recomendado)

### Configuração inicial (apenas uma vez)

#### 2.1 Abrir o projeto

Abra a pasta raiz `ControleFinanceiro/` no IntelliJ IDEA.

#### 2.2 Configurar o Maven

Vá em **File → Settings → Build, Execution, Deployment → Build Tools → Maven**:

- **Maven home path**: clique em `...` e navegue até:
  ```
  ~/.m2/wrapper/dists/apache-maven-3.9.12/6068d197
  ```
  (ou use a lista suspensa — o IntelliJ detecta automaticamente)

#### 2.3 Importar o módulo backend como projeto Maven

1. Clique com o botão direito em `backend/pom.xml`
2. Selecione **"Add as Maven Project"**
3. Aguarde o IntelliJ indexar as dependências

#### 2.4 Confirmar JDK

- Vá em **File → Project Structure → Project**
- SDK deve ser **Java 21**
- Language Level: **21**

---

### Rodar o projeto

As **Run Configurations** já estão criadas no projeto. No dropdown superior direito do IntelliJ você verá:

| Configuração | O que faz |
|-------------|-----------|
| `Backend` | Sobe o Spring Boot na porta 8080 |
| `Frontend` | Sobe o Angular na porta 4200 |
| `Full Stack (Backend + Frontend)` | Sobe os dois ao mesmo tempo |

> **Basta selecionar "Full Stack" e clicar no botão Run (▶).**

A variável `DB_PORT=5435` já está configurada na run config do Backend.

---

## 3. Subir pelo terminal (alternativa)

### Backend

```bash
export MVN=~/.m2/wrapper/dists/apache-maven-3.9.12/6068d197/bin/mvn
cd backend
DB_PORT=5435 $MVN spring-boot:run
```

### Frontend

```bash
cd frontend
npm start
```

---

## URLs de acesso

| Serviço | URL |
|---------|-----|
| Frontend | http://localhost:4200 |
| Backend API | http://localhost:8080/api |
| PostgreSQL | localhost:5435 |

---

## Estrutura do Projeto

```
ControleFinanceiro/
├── backend/                  # Spring Boot (Java 21 + Maven)
│   ├── pom.xml
│   └── src/
│       ├── main/java/        # Código-fonte (módulos: users, transactions)
│       └── main/resources/
│           ├── application.yml          # Configurações (DB, JWT, porta)
│           └── db/migration/            # Migrações Flyway (V1, V2, V3...)
├── frontend/                 # Angular 21
│   ├── package.json
│   └── src/app/
│       ├── core/             # Auth, Layout, Guards, Interceptors
│       └── features/         # Dashboard, Transactions, Auth
├── .idea/
│   └── runConfigurations/    # Run configs do IntelliJ (já configuradas)
└── README.md
```

---

## Migrações do banco

O Flyway roda automaticamente ao iniciar o backend. Nada precisa ser feito manualmente.

---

## Variáveis de ambiente (opcionais)

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `DB_PORT` | `5432` | Porta do PostgreSQL |
| `DB_USERNAME` | `postgres` | Usuário do banco |
| `DB_PASSWORD` | `postgres` | Senha do banco |
| `JWT_SECRET` | valor padrão (dev) | Chave JWT (mudar em produção) |
