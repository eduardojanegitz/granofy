import "server-only";
import { passkey } from "@better-auth/passkey";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { brand } from "@/config/brand";
import { getEnv } from "./env";
import { getAuthDb } from "./db";
import { markInviteUsed, canCreateAccount } from "./invites";

const DAY = 60 * 60 * 24;

function create() {
  const env = getEnv();
  const base = new URL(env.BETTER_AUTH_URL);
  return betterAuth({
    appName: brand.name,
    baseURL: base.origin,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [base.origin],
    telemetry: { enabled: false },
    logger: { level: "error" },
    database: prismaAdapter(getAuthDb(), { provider: "postgresql", transaction: true }),
    socialProviders: { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, prompt: "select_account" } },
    account: { accountLinking: { enabled: false } },
    session: { expiresIn: 30 * DAY, updateAge: DAY, freshAge: DAY },
    // Memória não serve em funções serverless: cada instância teria a própria contagem.
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60, customRules: { "/sign-in/social": { window: 60, max: 10 }, "/passkey/verify-authentication": { window: 60, max: 10 } } },
    advanced: { disableOriginCheck: false, disableCSRFCheck: false, ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] } },
    onAPIError: { errorURL: "/login" },
    databaseHooks: {
      user: {
        create: {
          before: async (u) => {
            if (!(await canCreateAccount(u.email, u.emailVerified))) throw new APIError("FORBIDDEN", { message: "no_invite", code: "NO_INVITE" });
            return { data: { ...u, email: u.email.toLowerCase(), image: null } };
          },
          after: async (u) => markInviteUsed(u.email),
        },
      },
      // O app não chama nenhuma API do Google: guardar os tokens só criaria risco.
      account: {
        create: { before: async (a) => ({ data: { ...a, accessToken: null, refreshToken: null, idToken: null } }) },
        update: { before: async (a) => ({ data: { ...a, accessToken: null, refreshToken: null, idToken: null } }) },
      },
      session: { create: { before: async (s) => ({ data: { ...s, ipAddress: null } }) } },
    },
    plugins: [passkey({ rpID: base.hostname, rpName: brand.name, origin: base.origin })],
  });
}
let cache: ReturnType<typeof create> | undefined;
export const auth = () => (cache ??= create());
