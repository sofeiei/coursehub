import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/session";

type Context = { params: Promise<{ id: string; sectionId: string }> };

export async function POST(req: Request, { params }: Context) {
  const auth = await authorizeApi("TEACHER");
  if ("response" in auth) return auth.response;

  const { id, sectionId } = await params;
  const groupId = Number(id);
  const secId = Number(sectionId);

  try {
    const section = await prisma.groupSection.findFirst({
      where: {
        id: secId,
        group: { id: groupId, creatorId: auth.user.id },
      },
    });
    if (!section) {
      return NextResponse.json({ error: "ไม่พบหัวข้อหรือไม่มีสิทธิ์จัดการ" }, { status: 404 });
    }

    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const type = body.type === "MATERIAL" ? "MATERIAL" : "ASSIGNMENT";
    const openedAt = body.openedAt ? new Date(body.openedAt) : null;
    const dueDate = body.dueDate ? new Date(body.dueDate) : null;

    if (type === "ASSIGNMENT" && !title) {
      return NextResponse.json({ error: "กรุณากรอกชื่องาน/รายการ" }, { status: 400 });
    }
    if (title.length > 200) {
      return NextResponse.json({ error: "ชื่อรายการยาวเกิน 200 ตัวอักษร" }, { status: 400 });
    }

    const item = await prisma.groupItem.create({
      data: {
        title,
        description: description || null,
        type,
        openedAt: openedAt && !isNaN(openedAt.getTime()) ? openedAt : null,
        dueDate: dueDate && !isNaN(dueDate.getTime()) ? dueDate : null,
        sectionId: secId,
      },
    });

    // สร้างการแจ้งเตือนเฉพาะนักศึกษาที่เป็นสมาชิกในห้องเรียนนี้ (groupId) เท่านั้น
    if (type === "ASSIGNMENT") {
      const members = await prisma.studentGroupMember.findMany({
        where: { groupId },
        include: { student: { select: { studentId: true } } },
      });

      const studentCodes = members
        .map((m) => m.student.studentId)
        .filter((code): code is string => Boolean(code));

      if (studentCodes.length > 0) {
        const usersToNotify = await prisma.user.findMany({
          where: {
            role: "STUDENT",
            studentId: { in: studentCodes },
            id: { not: auth.user.id },
          },
          select: { id: true },
        });

        if (usersToNotify.length > 0) {
          await prisma.notification.createMany({
            data: usersToNotify.map((u) => ({
              userId: u.id,
              title: "มีงานใหม่ที่ได้รับมอบหมาย",
              message: `อาจารย์สั่งงาน "${title}" ในหัวข้อ ${section.title}`,
              link: `/courses/${groupId}`,
            })),
          });
        }
      }
    }

    return NextResponse.json(item, { status: 201 });
  } catch {
    return NextResponse.json({ error: "เพิ่มรายการไม่สำเร็จ" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: Context) {
  const auth = await authorizeApi("TEACHER");
  if ("response" in auth) return auth.response;

  const { id, sectionId } = await params;
  const groupId = Number(id);
  const secId = Number(sectionId);

  try {
    const section = await prisma.groupSection.findFirst({
      where: {
        id: secId,
        group: { id: groupId, creatorId: auth.user.id },
      },
    });
    if (!section) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์แก้ไขรายการนี้" }, { status: 404 });
    }

    const body = await req.json();
    const itemId = Number(body.itemId);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const type = body.type === "MATERIAL" ? "MATERIAL" : "ASSIGNMENT";
    const openedAt = body.openedAt ? new Date(body.openedAt) : null;
    const dueDate = body.dueDate ? new Date(body.dueDate) : null;

    if (!itemId) {
      return NextResponse.json({ error: "ไม่พบรหัสรายการ" }, { status: 400 });
    }
    if (type === "ASSIGNMENT" && !title) {
      return NextResponse.json({ error: "กรุณากรอกชื่องาน/รายการ" }, { status: 400 });
    }

    await prisma.groupItem.updateMany({
      where: { id: itemId, sectionId: secId },
      data: {
        title,
        description: description || null,
        type,
        openedAt: openedAt && !isNaN(openedAt.getTime()) ? openedAt : null,
        dueDate: dueDate && !isNaN(dueDate.getTime()) ? dueDate : null,
      },
    });

    return NextResponse.json({ message: "แก้ไขรายการสำเร็จ" });
  } catch {
    return NextResponse.json({ error: "แก้ไขรายการไม่สำเร็จ" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: Context) {
  const auth = await authorizeApi("TEACHER");
  if ("response" in auth) return auth.response;

  const { id, sectionId } = await params;
  const groupId = Number(id);
  const secId = Number(sectionId);
  const { searchParams } = new URL(req.url);
  const itemId = Number(searchParams.get("itemId"));

  try {
    const section = await prisma.groupSection.findFirst({
      where: {
        id: secId,
        group: { id: groupId, creatorId: auth.user.id },
      },
    });
    if (!section) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์จัดการ" }, { status: 404 });
    }

    await prisma.groupItem.deleteMany({
      where: { id: itemId, sectionId: secId },
    });

    return NextResponse.json({ message: "ลบรายการสำเร็จ" });
  } catch {
    return NextResponse.json({ error: "ลบรายการไม่สำเร็จ" }, { status: 500 });
  }
}