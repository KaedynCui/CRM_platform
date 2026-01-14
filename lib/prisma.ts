import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

// 关键点：你用了 generator output = "../generated/prisma"
// 所以 PrismaClient 要从你生成目录导入，而不是 @prisma/client
import { PrismaClient } from "../generated/prisma";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: Pool;
};

export const prisma =
  globalForPrisma.prisma ??
  (() => {
    const pool =
      globalForPrisma.pgPool ??
      new Pool({
        connectionString: process.env.DATABASE_URL,
      });

    globalForPrisma.pgPool = pool;

    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
  })();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
