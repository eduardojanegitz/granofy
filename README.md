# Granofy

Controle financeiro pessoal, para uso próprio e de amigos convidados. Etapa 2: fundação.

| Comando | O que faz |
|---|---|
| `npm run db:local` | Sobe um Postgres local, já migrado, e preenche o `.env`. Deixe aberto. |
| `npm run secrets` | Gera os segredos que faltam no `.env` |
| `npm run dev` | Abre em `http://localhost:3210`. Exige também as chaves do Google e `ADMIN_EMAIL` no `.env` |
| `npm test` | Regras, isolamento e convites, com Postgres descartável |
| `npm run build` e `npm run e2e` | Fluxos no navegador, contra a build de produção |

- **Dados da pessoa** passam só por `withUser` (`src/server/db.ts`). Toda tabela nova com `userId` precisa de RLS e política na migração: os testes cobram.
- **Idioma:** pastas, arquivos, código, rotas e banco em inglês. Textos do app, comentários e nomes de testes em português.
- **Exemplo público**, com dados fictícios, em `/demo`.
- **Nome e domínio** em `src/config/brand.ts`. **Aviso do convite** em `src/config/privacy-notice.ts`.
- Publicação: [docs/deploy.md](docs/deploy.md).
- O TypeScript está na versão 5: o 7 falhou no caminho longo desta pasta no Windows. O Prisma está na 7: o Better Auth ainda não aceita o 8.
