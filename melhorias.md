## Melhorias Prioritárias

* **Proteger rotas do backend com JWT:** Hoje o token é criado, mas as rotas de despesas não validam ele. Qualquer pessoa com um `userId` poderia tentar buscar ou alterar despesas. A melhor correção é criar um middleware simples `authMiddleware` e usar `req.userId` vindo do token.
* **Não confiar no `userId` enviado pelo frontend:** Ao criar despesa, o backend deveria usar o usuário autenticado pelo token, não o `user` vindo no `body`.
* **Remover senha das respostas:** As rotas `register`, `/users` e possivelmente outras podem devolver dados sensíveis. Mesmo o hash de senha não deve voltar para o frontend.
* **Tirar a string do MongoDB do código:** Em [`connect.js`](https://www.google.com/search?q=C:%5CUsers%5Cgm882%5CDocuments%5CCodex%5C2026-06-22%5Cuse-o-github-ou-o-c%5Cwork%5CCarteira-Digital%5Capp_finance%5Csrc%5Cdatabase%5Cconnect.js), o ideal é usar só `process.env.MONGODB_URI`. Menos código, menos risco.
* **Fazer o backend falhar se o Mongo não conectar:** Hoje ele captura o erro e continua. Isso deixa a API “de pé”, mas quebrada nas rotas que usam o banco de dados. Melhor: se não conectar, parar o processo.

---

## Melhorias no Front

* **Criar proteção simples para `/dashboard`:** Se não tiver token ou `userId` no `localStorage`, redireciona para o login.
* **Colocar `baseURL` em `.env`:** Usar `VITE_API_URL=http://localhost:3000` em vez de deixar fixo no código.
* **Trocar `alert()` por mensagem na tela:** O `alert()` funciona, mas é ruim para a experiência do usuário (UX). Um estado simples de `error`/`success` já resolve.
* **Formatar valor em real:** Usar `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`.
* **Corrigir encoding dos textos:** Vários textos aparecem como *UsuÃ¡rio*, *NÃ£o*, ou com emojis quebrados. Padronizar os arquivos como UTF-8.

---

## Melhorias de Estrutura

O projeto ainda é pequeno, então não é o momento de criar uma arquitetura muito grande. O mínimo útil seria:

* **Backend:** Separar as rotas em `routes/auth.routes.js`, `routes/expenses.routes.js` e `routes/users.routes.js`.
* **Backend:** Mover a lógica de despesas para um controller próprio.
* **Frontend:** Criar um arquivo `utils/storage.js` para centralizar as chaves do `localStorage`.
* **Frontend:** Remover o CSS e o template padrão do Vite que não estão sendo usados.
* **README:** Substituir o README padrão do Vite por instruções reais de instalação, configuração do `.env`, backend, frontend e testes.

---

## Eu Não Faria Agora

Não adicionaria Redux, TypeScript, Docker, biblioteca de UI ou uma camada complexa de services ainda. O projeto ganha muito mais corrigindo a autenticação, segurança básica, variáveis de ambiente (`.env`) e organização mínima.