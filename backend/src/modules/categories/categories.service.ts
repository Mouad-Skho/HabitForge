import { prisma } from "../../config/prisma.js";

export async function listCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    select: { id: true, name: true, description: true, isActive: true },
    orderBy: { name: "asc" },
  });
}
