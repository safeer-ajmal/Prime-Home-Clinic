import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePatient } from "@/lib/auth";
import { weightLogCreateSchema } from "@/lib/validators";

export async function GET() {
  try {
    const user = await requirePatient();

    const [logs, profile] = await Promise.all([
      prisma.weightLog.findMany({
        where: { patientId: user.id },
        orderBy: { recordedAt: "asc" },
      }),
      prisma.patientProfile.findUnique({
        where: { userId: user.id },
      }),
    ]);

    return NextResponse.json({ logs, profile });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("GET /api/progress error:", error);
    return NextResponse.json({ error: "Failed to load weight progress" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requirePatient();
    const body = await request.json();
    const parsed = weightLogCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid weight entry" },
        { status: 400 }
      );
    }

    const { weightKg, recordedAt, note } = parsed.data;
    const entryDate = recordedAt ? new Date(recordedAt) : new Date();

    if (Number.isNaN(entryDate.getTime())) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400 });
    }

    const log = await prisma.$transaction(async (tx) => {
      const created = await tx.weightLog.create({
        data: {
          patientId: user.id,
          weightKg,
          recordedAt: entryDate,
          note: note || null,
        },
      });

      const latest = await tx.weightLog.findFirst({
        where: { patientId: user.id },
        orderBy: { recordedAt: "desc" },
      });

      if (latest && latest.id === created.id) {
        await tx.patientProfile.upsert({
          where: { userId: user.id },
          create: { userId: user.id, currentWeightKg: weightKg },
          update: { currentWeightKg: weightKg },
        });
      }

      return created;
    });

    return NextResponse.json({ log }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("POST /api/progress error:", error);
    return NextResponse.json({ error: "Failed to add weight entry" }, { status: 500 });
  }
}
