import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type Context = { params: Promise<{ id: string; sectionId: string; itemId: string }> };

// ดึงรายการส่งงาน (อาจารย์เห็นทุกคน / นักศึกษาเห็นของตัวเอง)
export async function GET(_req: Request, { params }: Context) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });

  const { itemId } = await params;
  const gItemId = Number(itemId);

  try {
    if (user.role === "TEACHER") {
      const submissions = await prisma.submission.findMany({
        where: { itemId: gItemId },
        include: {
          student: { select: { id: true, studentId: true, name: true } },
        },
        orderBy: { submittedAt: "desc" },
      });
      return NextResponse.json(submissions);
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { studentId: true },
    });
    if (!dbUser?.studentId) return NextResponse.json([]);

    const student = await prisma.student.findUnique({
      where: { studentId: dbUser.studentId },
    });
    if (!student) return NextResponse.json([]);

    const submission = await prisma.submission.findUnique({
      where: {
        itemId_studentId: { itemId: gItemId, studentId: student.id },
      },
    });
    return NextResponse.json(submission ? [submission] : []);
  } catch {
    return NextResponse.json({ error: "โหลดข้อมูลการส่งงานไม่สำเร็จ" }, { status: 500 });
  }
}

// นักศึกษากดส่งงาน (หรืออัปเดตงานที่เคยส่งแล้ว)
export async function POST(req: Request, { params }: Context) {
  const user = await getSession();
  if (!user || user.role !== "STUDENT") {
    return NextResponse.json({ error: "เฉพาะนักศึกษาเท่านั้นที่ส่งงานได้" }, { status: 403 });
  }

  const { id, itemId } = await params;
  const groupId = Number(id);
  const gItemId = Number(itemId);

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { studentId: true },
    });
    if (!dbUser?.studentId) {
      return NextResponse.json({ error: "ไม่พบรหัสนักศึกษาในบัญชีผู้ใช้" }, { status: 400 });
    }

    const student = await prisma.student.findUnique({
      where: { studentId: dbUser.studentId },
    });
    if (!student) {
      return NextResponse.json({ error: "ไม่พบข้อมูลนักศึกษาในระบบ" }, { status: 404 });
    }

    // ตรวจสอบว่านักศึกษาเป็นสมาชิกในห้องเรียนนี้จริง
    const isMember = await prisma.studentGroupMember.findUnique({
      where: { groupId_studentId: { groupId, studentId: student.id } },
    });
    if (!isMember) {
      return NextResponse.json({ error: "คุณไม่ได้เป็นสมาชิกในรายวิชานี้" }, { status: 403 });
    }

    const body = await req.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const fileUrl = typeof body.fileUrl === "string" ? body.fileUrl.trim() : "";

    if (!content && !fileUrl) {
      return NextResponse.json({ error: "กรุณากรอกคำตอบหรือแนบลิงก์งานก่อนส่ง" }, { status: 400 });
    }

    const submission = await prisma.submission.upsert({
      where: {
        itemId_studentId: { itemId: gItemId, studentId: student.id },
      },
      update: {
        content: content || null,
        fileUrl: fileUrl || null,
        submittedAt: new Date(),
      },
      create: {
        itemId: gItemId,
        studentId: student.id,
        content: content || null,
        fileUrl: fileUrl || null,
      },
    });

    return NextResponse.json(submission, { status: 201 });
  } catch {
    return NextResponse.json({ error: "ส่งงานไม่สำเร็จ" }, { status: 500 });
  }
}