import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();

    const programs = await prisma.weightLossProgram.findMany({
      where: {
        isActive: true,
        deletedAt: null,
      },
      orderBy: { priceInr: "asc" },
    });

    let enrollments: Array<{
      id: string;
      programId: string;
      status: string;
      startDate: Date | null;
      endDate: Date | null;
    }> = [];

    if (user && user.role === "PATIENT") {
      enrollments = await prisma.programEnrollment.findMany({
        where: { patientId: user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          programId: true,
          status: true,
          startDate: true,
          endDate: true,
        },
      });
    }

    return NextResponse.json({ programs, enrollments });
  } catch (error) {
    console.error("GET /api/programs error:", error);
    return NextResponse.json({ error: "Failed to load programs" }, { status: 500 });
  }
}
