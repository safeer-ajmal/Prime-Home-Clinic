import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { programSchema } from "@/lib/validators";
import { slugify } from "@/lib/utils";

export async function GET() {
  try {
    await requireAdmin();
    const programs = await prisma.weightLossProgram.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: { enrollments: { where: { status: "ACTIVE" } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ programs });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("GET /api/admin/programs error:", error);
    return NextResponse.json({ error: "Failed to load programs" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const parsed = programSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid program details" },
        { status: 400 }
      );
    }

    const baseSlug = slugify(parsed.data.title) || "program";
    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    const program = await prisma.weightLossProgram.create({
      data: {
        ...parsed.data,
        slug,
      },
    });

    return NextResponse.json({ program }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("POST /api/admin/programs error:", error);
    return NextResponse.json({ error: "Failed to create program" }, { status: 500 });
  }
}
