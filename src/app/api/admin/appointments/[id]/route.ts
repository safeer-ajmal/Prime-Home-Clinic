import { NextResponse } from "next/server";
import { AppointmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { appointmentAdminUpdateSchema } from "@/lib/validators";
import { toUtcDateOnly } from "@/lib/utils";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json();
    const parsed = appointmentAdminUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid appointment update" },
        { status: 400 }
      );
    }

    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    const { status, appointmentDate, timeSlotId, clinicNotes, cancelReason } = parsed.data;
    const nextDate = appointmentDate ? toUtcDateOnly(appointmentDate) : existing.appointmentDate;
    const nextSlotId = timeSlotId || existing.timeSlotId;

    const updated = await prisma.$transaction(async (tx) => {
      if (status !== AppointmentStatus.CANCELLED && (appointmentDate || timeSlotId)) {
        const conflict = await tx.appointment.findFirst({
          where: {
            id: { not: id },
            appointmentDate: nextDate,
            timeSlotId: nextSlotId,
            status: { not: AppointmentStatus.CANCELLED },
          },
        });
        if (conflict) {
          throw new Error("SLOT_TAKEN");
        }
      }

      return tx.appointment.update({
        where: { id },
        data: {
          status: status as AppointmentStatus,
          appointmentDate: nextDate,
          timeSlotId: nextSlotId,
          clinicNotes: clinicNotes !== undefined ? clinicNotes : existing.clinicNotes,
          cancelReason:
            status === AppointmentStatus.CANCELLED
              ? cancelReason || "Cancelled by clinic staff"
              : existing.cancelReason,
          cancelledAt:
            status === AppointmentStatus.CANCELLED ? new Date() : existing.cancelledAt,
        },
        include: {
          patient: { select: { id: true, name: true, email: true, phone: true } },
          timeSlot: true,
        },
      });
    });

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "SLOT_TAKEN") {
      return NextResponse.json(
        { error: "Selected date & slot is already booked by another patient." },
        { status: 409 }
      );
    }
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("PATCH /api/admin/appointments/[id] error:", error);
    return NextResponse.json({ error: "Failed to update appointment" }, { status: 500 });
  }
}
