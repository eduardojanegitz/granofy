import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrações usam a conexão direta do dono do banco. O app usa DATABASE_URL, com papel restrito.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DIRECT_DATABASE_URL ?? "" },
});
