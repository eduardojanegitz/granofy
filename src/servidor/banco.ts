import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/gerado/prisma/client";
import { ambiente } from "./ambiente";

const global = globalThis as unknown as { granofyBanco?: PrismaClient };

/** Só para login e convites. Dados da pessoa passam por `comoUsuario`. */
export function bancoDeLogin(): PrismaClient {
  return (global.granofyBanco ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: ambiente().DATABASE_URL, max: 5 }) }));
}

/**
 * Único caminho para dados da pessoa. O usuário vale só dentro da transação,
 * então não vaza para outra requisição que reaproveite a conexão do pool.
 */
export function comoUsuario<T>(userId: string, fazer: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  if (!userId) throw new Error("Usuário ausente");
  return bancoDeLogin().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.usuario', ${userId}, true)`;
    return fazer(tx);
  });
}
