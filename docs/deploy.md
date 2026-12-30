# Colocar o Granofy no ar

Não cole nenhuma chave em chat. Se algum serviço pedir cartão, pare.

1. **Neon** (neon.com): crie um projeto na região **AWS South America (São Paulo)**. A região não muda depois. Em *Connect*, desligue *Connection pooling* e copie a conexão.
2. Copie `.env.example` como `.env.deploy`. Preencha `DIRECT_DATABASE_URL` e `ADMIN_EMAIL` e troque `BETTER_AUTH_URL` por `https://granofy.vercel.app`.
3. Rode `npm run deploy:prepare`. Ele cria as tabelas e preenche `DATABASE_URL`, `BETTER_AUTH_SECRET` e `FIELD_ENCRYPTION_KEY`.
4. **Guarde `FIELD_ENCRYPTION_KEY` no seu gerenciador de senhas.** Sem ela, as descrições criptografadas não abrem mais.
5. **GitHub**: envie esta pasta para um repositório privado. O `.gitignore` já exclui os arquivos `.env`.
6. **Vercel**: importe o repositório com o nome de projeto `granofy` e confira se o endereço ficou `granofy.vercel.app`. Se não estiver livre, escolha outro agora e troque em `BETTER_AUTH_URL` e em `src/config/brand.ts`.
7. **Google Cloud**: crie um projeto, configure a tela de consentimento como *Externo* e crie um *ID do cliente OAuth* do tipo *Aplicativo da Web*. URI de redirecionamento: `https://granofy.vercel.app/api/auth/callback/google`. Use só os escopos básicos (nome, e-mail e perfil). Copie o ID e a chave secreta para `.env.deploy`.
8. No Vercel, em *Environment Variables*, só no ambiente *Production*, cadastre tudo do `.env.deploy`, **menos `DIRECT_DATABASE_URL`**. Publique de novo.
9. Abra o endereço, entre com o Google do `ADMIN_EMAIL`, crie a passkey e convide um amigo.

A cada mudança de banco, rode `npm run deploy:prepare` antes de publicar.
