-- Papel usado pelo app: não é dono das tabelas e não ignora RLS.
-- A senha é definida fora da migração, por scripts/papel-do-app.mjs.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'granofy_app') THEN
    CREATE ROLE granofy_app NOLOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO granofy_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  "user", "session", "account", "verification", "passkey", "rateLimit", "convite", "preferencia"
TO granofy_app;

ALTER TABLE "preferencia" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "so_da_propria_pessoa" ON "preferencia"
  USING ("userId" = current_setting('app.usuario', true))
  WITH CHECK ("userId" = current_setting('app.usuario', true));
