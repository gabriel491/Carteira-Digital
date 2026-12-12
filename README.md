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

Crie um arquivo `.env` dentro de `app_finance` (use `app_finance/.env.example` como base):

```env
MONGODB_URI=mongodb+srv://<usuario>:<senha>@<cluster>.mongodb.net/carteira_digital?retryWrites=true&w=majority
JWT_SECRET=uma-chave-aleatoria-forte
```

Não envie o `.env` nem credenciais ao GitHub. A URI completa do Atlas é recomendada; a configuração antiga com `MONGODB_USERNAME`, `MONGODB_PASSWORD` e o sufixo de `MONGODB_URI` continua aceita.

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

## Deploy na Vercel

O repositório contém dois aplicativos independentes. Crie **dois projetos Vercel** conectados ao mesmo repositório, cada um com seu diretório raiz:

### 1. API

- Root Directory: `app_finance`
- Framework Preset: Express (detecção automática)
- Build Command: padrão
- Environment Variables em Production, Preview e Development:
  - `MONGODB_URI`: URI completa do MongoDB Atlas
  - `JWT_SECRET`: chave aleatória forte e privada

O backend exporta o app Express para a função serverless. Para validar o deploy, acesse `/home` na URL da API.

### 2. Frontend

- Root Directory: `app_finance_front`
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variable em Production, Preview e Development:
  - `VITE_API_URL`: URL pública do projeto da API, por exemplo `https://sua-api.vercel.app`

Faça primeiro o deploy da API, configure `VITE_API_URL` com o domínio gerado, e então faça o deploy do frontend. O `vercel.json` do frontend encaminha rotas como `/dashboard` ao React Router.

No MongoDB Atlas, permita conexões de saída da Vercel pela configuração de rede do cluster. Para produção, prefira uma política de rede restrita compatível com os IPs de saída do seu plano; liberar `0.0.0.0/0` amplia o acesso e deve ser apenas uma decisão consciente.

Cada projeto Vercel recebe um domínio próprio; o frontend chama a API diretamente. O backend atualmente permite CORS para qualquer origem, então a autenticação JWT continua sendo a proteção das rotas privadas.
