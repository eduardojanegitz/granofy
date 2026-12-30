-- Nomes em inglês. Só renomeia: nenhum dado é apagado, e as permissões do papel do app acompanham as tabelas.
ALTER TABLE "convite" RENAME TO "invite";
ALTER TABLE "invite" RENAME COLUMN "expiraEm" TO "expiresAt";
ALTER TABLE "invite" RENAME COLUMN "aceitoEm" TO "acceptedAt";
ALTER TABLE "invite" RENAME COLUMN "versaoAviso" TO "noticeVersion";
ALTER TABLE "invite" RENAME COLUMN "usadoEm" TO "usedAt";
ALTER TABLE "invite" RENAME COLUMN "criadoEm" TO "createdAt";
ALTER TABLE "invite" RENAME CONSTRAINT "convite_pkey" TO "invite_pkey";
ALTER INDEX "convite_email_key" RENAME TO "invite_email_key";
ALTER INDEX "convite_tokenHash_key" RENAME TO "invite_tokenHash_key";

ALTER TABLE "preferencia" RENAME TO "preference";
ALTER TABLE "preference" RENAME COLUMN "valoresOcultos" TO "hideAmounts";
ALTER TABLE "preference" RENAME COLUMN "atualizadoEm" TO "updatedAt";
ALTER TABLE "preference" RENAME CONSTRAINT "preferencia_pkey" TO "preference_pkey";
ALTER TABLE "preference" RENAME CONSTRAINT "preferencia_userId_fkey" TO "preference_userId_fkey";

-- O RLS continua ligado. A política nova lê a configuração com o nome novo.
ALTER POLICY "so_da_propria_pessoa" ON "preference" RENAME TO "own_rows_only";
ALTER POLICY "own_rows_only" ON "preference"
  USING ("userId" = current_setting('app.user_id', true))
  WITH CHECK ("userId" = current_setting('app.user_id', true));
