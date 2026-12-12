import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { messageCreateSchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get("patientId");

    const patients = await prisma.user.findMany({
      where: { role: Role.PATIENT },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        patientThreadMsgs: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            content: true,
            createdAt: true,
            senderRole: true,
          },
        },
        _count: {
          select: {
            patientThreadMsgs: {
              where: {
                senderRole: Role.PATIENT,
                isRead: false,
              },
            },
          },
        },
      },
    });

    const threads = patients
      .map((p) => ({
        patientId: p.id,
        name: p.name,
        email: p.email,
        phone: p.phone,
        lastMessage: p.patientThreadMsgs[0] ?? null,
        unreadCount: p._count.patientThreadMsgs,
      }))
      .sort((a, b) => {
        const aTime = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
        const bTime = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
        return bTime - aTime;
      });

    let messages: Array<{
      id: string;
      content: string;
      senderRole: Role;
      createdAt: Date;
      sender: { id: string; name: string; role: Role };
    }> = [];

    if (patientId) {
      await prisma.message.updateMany({
        where: {
          patientId,
          senderRole: Role.PATIENT,
          isRead: false,
        },
        data: { isRead: true },
      });

      messages = await prisma.message.findMany({
        where: { patientId },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
        orderBy: { createdAt: "asc" },
      });
    }

    return NextResponse.json({ threads, messages });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("GET /api/admin/messages error:", error);
    return NextResponse.json({ error: "Failed to load clinic inbox" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = messageCreateSchema.safeParse(body);

    if (!parsed.success || !parsed.data.patientId) {
      return NextResponse.json(
        { error: parsed.success ? "Patient ID is required" : parsed.error.issues[0]?.message },
        { status: 400 }
      );
    }

    const patient = await prisma.user.findFirst({
      where: { id: parsed.data.patientId, role: Role.PATIENT },
      select: { id: true },
    });
    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    const message = await prisma.message.create({
      data: {
        patientId: patient.id,
        senderId: admin.id,
        senderRole: Role.ADMIN,
        content: parsed.data.content,
        isRead: false,
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("POST /api/admin/messages error:", error);
    return NextResponse.json({ error: "Failed to send reply" }, { status: 500 });
  }
}
