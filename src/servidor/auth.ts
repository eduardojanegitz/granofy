import "server-only";
import { passkey } from "@better-auth/passkey";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { marca } from "@/config/marca";
import { ambiente } from "./ambiente";
import { bancoDeLogin } from "./banco";
import { marcarConviteUsado, podeCriarConta } from "./convites";

const DIA = 60 * 60 * 24;

function criar() {
  const env = ambiente();
  const base = new URL(env.BETTER_AUTH_URL);
  return betterAuth({
    appName: marca.nome,
    baseURL: base.origin,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [base.origin],
    telemetry: { enabled: false },
    logger: { level: "error" },
    database: prismaAdapter(bancoDeLogin(), { provider: "postgresql", transaction: true }),
    socialProviders: { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, prompt: "select_account" } },
    account: { accountLinking: { enabled: false } },
    session: { expiresIn: 30 * DIA, updateAge: DIA, freshAge: DIA },
    // Memória não serve em funções serverless: cada instância teria a própria contagem.
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60, customRules: { "/sign-in/social": { window: 60, max: 10 }, "/passkey/verify-authentication": { window: 60, max: 10 } } },
    advanced: { disableOriginCheck: false, disableCSRFCheck: false, ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] } },
    onAPIError: { errorURL: "/entrar" },
    databaseHooks: {
      user: {
        create: {
          before: async (u) => {
            if (!(await podeCriarConta(u.email, u.emailVerified))) throw new APIError("FORBIDDEN", { message: "sem_convite", code: "SEM_CONVITE" });
            return { data: { ...u, email: u.email.toLowerCase(), image: null } };
          },
          after: async (u) => marcarConviteUsado(u.email),
        },
      },
      // O app não chama nenhuma API do Google: guardar os tokens só criaria risco.
      account: {
        create: { before: async (a) => ({ data: { ...a, accessToken: null, refreshToken: null, idToken: null } }) },
        update: { before: async (a) => ({ data: { ...a, accessToken: null, refreshToken: null, idToken: null } }) },
      },
      session: { create: { before: async (s) => ({ data: { ...s, ipAddress: null } }) } },
    },
    plugins: [passkey({ rpID: base.hostname, rpName: marca.nome, origin: base.origin })],
  });
}
let cache: ReturnType<typeof criar> | undefined;
export const auth = () => (cache ??= criar());
