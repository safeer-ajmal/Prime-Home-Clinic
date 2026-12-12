import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePatient } from "@/lib/auth";
import { patientProfileSchema } from "@/lib/validators";

export async function GET() {
  try {
    const user = await requirePatient();
    const record = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        patientProfile: true,
      },
    });

    if (!record) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    return NextResponse.json(record);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("GET /api/patient/profile error:", error);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requirePatient();
    const body = await request.json();
    const parsed = patientProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
        { status: 400 }
      );
    }

    const {
      name,
      phone,
      age,
      gender,
      heightCm,
      currentWeightKg,
      targetWeightKg,
      medicalHistory,
      goals,
    } = parsed.data;

    const normalizedPhone = phone && phone.length > 0 ? phone : null;

    if (normalizedPhone) {
      const conflict = await prisma.user.findFirst({
        where: {
          phone: normalizedPhone,
          id: { not: user.id },
        },
      });
      if (conflict) {
        return NextResponse.json(
          { error: "This phone number is already linked to another account." },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        phone: normalizedPhone,
        patientProfile: {
          upsert: {
            create: {
              age: age ?? null,
              gender: gender ?? null,
              heightCm: heightCm ?? null,
              currentWeightKg: currentWeightKg ?? null,
              targetWeightKg: targetWeightKg ?? null,
              medicalHistory: medicalHistory ?? null,
              goals: goals ?? null,
            },
            update: {
              age: age ?? null,
              gender: gender ?? null,
              heightCm: heightCm ?? null,
              currentWeightKg: currentWeightKg ?? null,
              targetWeightKg: targetWeightKg ?? null,
              medicalHistory: medicalHistory ?? null,
              goals: goals ?? null,
            },
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        patientProfile: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("PUT /api/patient/profile error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
