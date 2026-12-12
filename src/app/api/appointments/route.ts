import { NextResponse } from "next/server";
import { AppointmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePatient } from "@/lib/auth";
import { appointmentCreateSchema } from "@/lib/validators";
import { toUtcDateOnly } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requirePatient();
    const appointments = await prisma.appointment.findMany({
      where: { patientId: user.id },
      include: { timeSlot: true },
      orderBy: [{ appointmentDate: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ appointments });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("GET /api/appointments error:", error);
    return NextResponse.json({ error: "Failed to load appointments" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requirePatient();
    const body = await request.json();
    const parsed = appointmentCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid appointment request" },
        { status: 400 }
      );
    }

    const { appointmentDate, timeSlotId, consultationType, reason } = parsed.data;
    const utcDate = toUtcDateOnly(appointmentDate);

    const today = new Date();
    const todayUtc = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
    );
    if (utcDate < todayUtc) {
      return NextResponse.json(
        { error: "Please select today or a future date." },
        { status: 400 }
      );
    }

    const slot = await prisma.timeSlot.findFirst({
      where: { id: timeSlotId, isActive: true },
    });
    if (!slot) {
      return NextResponse.json({ error: "Selected time slot is unavailable." }, { status: 404 });
    }

    const created = await prisma.$transaction(async (tx) => {
      const conflict = await tx.appointment.findFirst({
        where: {
          appointmentDate: utcDate,
          timeSlotId,
          status: { not: AppointmentStatus.CANCELLED },
        },
      });

      if (conflict) {
        throw new Error("SLOT_TAKEN");
      }

      return tx.appointment.create({
        data: {
          patientId: user.id,
          timeSlotId,
          appointmentDate: utcDate,
          consultationType,
          reason,
          status: AppointmentStatus.PENDING,
        },
        include: { timeSlot: true },
      });
    });

    return NextResponse.json({ appointment: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "SLOT_TAKEN") {
      return NextResponse.json(
        { error: "That time slot was just booked. Please pick another slot." },
        { status: 409 }
      );
    }
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("POST /api/appointments error:", error);
    return NextResponse.json({ error: "Failed to book appointment" }, { status: 500 });
  }
}
