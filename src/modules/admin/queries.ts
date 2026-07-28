import "server-only";

import { prisma } from "@/lib/db";
import type { AccessRequestStatus } from "@/generated/prisma/client";

export async function getAccessRequests(status?: AccessRequestStatus) {
  return prisma.accessRequest.findMany({
    where: status ? { status } : undefined,
    include: { reviewedBy: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAccessRequestCounts() {
  const rows = await prisma.accessRequest.groupBy({
    by: ["status"],
    _count: true,
  });
  const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
  for (const row of rows) counts[row.status] = row._count;
  return counts;
}

export async function getAllCompanies() {
  const companies = await prisma.company.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      createdAt: true,
      subscription: { select: { plan: true, status: true } },
      _count: { select: { memberships: true, units: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return companies;
}
