import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const patient = await prisma.user.findFirst({
      where: { id, role: Role.PATIENT },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        patientProfile: true,
        weightLogs: {
          orderBy: { recordedAt: "asc" },
        },
        enrollments: {
          include: { program: true },
          orderBy: { createdAt: "desc" },
        },
        appointments: {
          include: { timeSlot: true },
          orderBy: { appointmentDate: "desc" },
        },
      },
    });

    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    return NextResponse.json({ patient });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("GET /api/admin/patients/[id] error:", error);
    return NextResponse.json({ error: "Failed to load patient details" }, { status: 500 });
  }
}
