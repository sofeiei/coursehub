import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Context) {
  const auth = await authorizeApi("TEACHER");
  if ("response" in auth) return auth.response;

  const { id } = await params;
  const groupId = Number(id);

  try {
    const group = await prisma.studentGroup.findFirst({
      where: { id: groupId, creatorId: auth.user.id },
    });
    if (!group) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์จัดการกลุ่มนี้" }, { status: 404 });
    }

    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";

    if (!title || title.length > 150) {
      return NextResponse.json({ error: "กรุณากรอกชื่อหัวข้อไม่เกิน 150 ตัวอักษร" }, { status: 400 });
    }

    const section = await prisma.groupSection.create({
      data: {
        title,
        groupId,
      },
    });

    return NextResponse.json(section, { status: 201 });
  } catch {
    return NextResponse.json({ error: "สร้างหัวข้อไม่สำเร็จ" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/session";

type Context = { params: Promise<{ id: string; sectionId: string }> };

export async function PATCH(req: Request, { params }: Context) {
  const auth = await authorizeApi("TEACHER");
  if ("response" in auth) return auth.response;

  const { id, sectionId } = await params;
  const groupId = Number(id);
  const secId = Number(sectionId);

  try {
    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";

    if (!title || title.length > 200) {
      return NextResponse.json({ error: "กรุณากรอกชื่อหัวข้อ" }, { status: 400 });
    }

    const updated = await prisma.groupSection.updateMany({
      where: {
        id: secId,
        group: { id: groupId, creatorId: auth.user.id },
      },
      data: { title },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: "ไม่พบหัวข้อหรือไม่มีสิทธิ์แก้ไข" }, { status: 404 });
    }

    return NextResponse.json({ message: "แก้ไขหัวข้อสำเร็จ" });
  } catch {
    return NextResponse.json({ error: "แก้ไขหัวข้อไม่สำเร็จ" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  const auth = await authorizeApi("TEACHER");
  if ("response" in auth) return auth.response;

  const { id, sectionId } = await params;
  const groupId = Number(id);
  const secId = Number(sectionId);

  try {
    const deleted = await prisma.groupSection.deleteMany({
      where: {
        id: secId,
        group: { id: groupId, creatorId: auth.user.id },
      },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "ไม่พบหัวข้อหรือไม่มีสิทธิ์ลบ" }, { status: 404 });
    }

    return NextResponse.json({ message: "ลบหัวข้อสำเร็จ" });
  } catch {
    return NextResponse.json({ error: "ลบหัวข้อไม่สำเร็จ" }, { status: 500 });
  }
}