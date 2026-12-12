import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();

    const patients = await prisma.user.findMany({
      where: {
        role: Role.PATIENT,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { email: { contains: q, mode: "insensitive" } },
                { phone: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        patientProfile: true,
        enrollments: {
          where: { status: "ACTIVE" },
          include: { program: { select: { title: true } } },
          take: 1,
        },
        weightLogs: {
          orderBy: { recordedAt: "desc" },
          take: 1,
        },
        _count: {
          select: { appointments: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ patients });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("GET /api/admin/patients error:", error);
    return NextResponse.json({ error: "Failed to load patients" }, { status: 500 });
  }
}
