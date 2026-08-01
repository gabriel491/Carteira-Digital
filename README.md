# Carteira Digital

Sistema simples para anotação de gastos e controle de finanças pessoais.

O projeto permite cadastrar usuário, fazer login e gerenciar despesas, com opções para listar, adicionar, marcar como paga e excluir gastos.

## Tecnologias

### Backend

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- JWT
- bcryptjs
- dotenv
- cors

### Frontend

- React
- Vite
- React Router DOM
- Axios
- CSS

## Estrutura do projeto

```text
Carteira-Digital/
|-- app_finance/          # Backend
|   |-- index.js
|   |-- modules/
|   `-- src/
|       |-- controller/
|       |-- database/
|       `-- models/
|
`-- app_finance_front/    # Frontend
    |-- index.html
    `-- src/
        |-- pages/
        `-- services/
```

## Configuração do backend

Crie um arquivo `.env` dentro da pasta `app_finance`:

```env
MONGODB_USERNAME=seu_usuario
MONGODB_PASSWORD=sua_senha
JWT_SECRET=sua_chave_secreta
```

O arquivo `.env` já está no `.gitignore`, então não deve ser enviado para o GitHub.

Também é necessário liberar o IP atual no MongoDB Atlas em `Network Access`, senão a API sobe, mas não consegue acessar o banco.

## Como executar

Abra dois terminais: um para o backend e outro para o frontend.

### 1. Backend

```bash
cd app_finance
npm install
node index.js
```

O backend roda em:

```text
http://localhost:3000
```

Rota de teste:

```text
http://localhost:3000/home
```

### 2. Frontend

```bash
cd app_finance_front
npm install
npm run dev
```

O frontend roda em:

```text
http://localhost:5173
```

## Funcionalidades

- Cadastro de usuário
- Login de usuário
- Criptografia de senha
- Geração de token JWT
- Cadastro de despesas
- Listagem de despesas por usuário
- Marcar despesa como paga ou pendente
- Exclusão de despesas
- Logout

## Comandos úteis

No frontend:

```bash
npm run build
npm run lint
```

No backend:

```bash
node --check index.js
node --check modules/express.js
```

## Observações

- O frontend espera que o backend esteja rodando em `http://localhost:3000`.
- O backend precisa do MongoDB Atlas configurado corretamente.
- Para desenvolvimento com recarregamento automático, instale ou use `nodemon`; para rodar sem dependência extra, use `node index.js`.
