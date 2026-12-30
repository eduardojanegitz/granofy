import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { getEnv } from "./env";

const global = globalThis as unknown as { granofyDb?: PrismaClient };

/** Só para login e convites. Dados da pessoa passam por `withUser`. */
export function getAuthDb(): PrismaClient {
  return (global.granofyDb ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: getEnv().DATABASE_URL, max: 5 }) }));
}

/**
 * Único caminho para dados da pessoa. O usuário vale só dentro da transação,
 * então não vaza para outra requisição que reaproveite a conexão do pool.
 */
export function withUser<T>(userId: string, run: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  if (!userId) throw new Error("Usuário ausente");
  return getAuthDb().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.user_id', ${userId}, true)`;
    return run(tx);
  });
}
