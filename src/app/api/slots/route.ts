import { NextResponse } from "next/server";
import { AppointmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { toUtcDateOnly } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");

    const slots = await prisma.timeSlot.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    if (!dateParam || !/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      return NextResponse.json({
        slots: slots.map((slot) => ({ ...slot, isBooked: false })),
      });
    }

    const targetDate = toUtcDateOnly(dateParam);
    const bookedAppointments = await prisma.appointment.findMany({
      where: {
        appointmentDate: targetDate,
        status: { not: AppointmentStatus.CANCELLED },
      },
      select: { timeSlotId: true },
    });

    const bookedIds = new Set(bookedAppointments.map((a) => a.timeSlotId));

    return NextResponse.json({
      slots: slots.map((slot) => ({
        ...slot,
        isBooked: bookedIds.has(slot.id),
      })),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("GET /api/slots error:", error);
    return NextResponse.json({ error: "Failed to load time slots" }, { status: 500 });
  }
}
