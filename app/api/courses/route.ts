import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeApi } from "@/lib/session";

export async function GET() {
  const auth = await authorizeApi("ANY");
  if ("response" in auth) return auth.response;

  const user = auth.user;

  try {
    if (user.role === "TEACHER") {
      const groups = await prisma.studentGroup.findMany({
        where: { creatorId: user.id },
        include: {
          creator: { select: { id: true, name: true } },
          _count: { select: { members: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(groups);
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { username: true, studentId: true, name: true },
    });

    const studentIdentifiers = [dbUser?.studentId, dbUser?.username, user.username].filter(
      (v): v is string => Boolean(v)
    );
    const studentName = dbUser?.name || user.name;

    const groups = await prisma.studentGroup.findMany({
      where: {
        members: {
          some: {
            student: {
              OR: [
                { studentId: { in: studentIdentifiers } },
                { name: { equals: studentName, mode: "insensitive" } },
              ],
            },
          },
        },
      },
      include: {
        creator: { select: { id: true, name: true } },
        _count: { select: { members: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(groups);
  } catch {
    return NextResponse.json({ error: "ไม่สามารถดึงข้อมูลรายวิชาได้" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await authorizeApi("TEACHER");
  if ("response" in auth) return auth.response;

  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const faculty = typeof body.faculty === "string" ? body.faculty.trim() : "";
    const major = typeof body.major === "string" ? body.major.trim() : "";
    const studentIds: number[] = Array.isArray(body.studentIds)
      ? body.studentIds.map(Number).filter((id: number) => Number.isInteger(id) && id > 0)
      : [];

    if (!name || name.length > 100) {
      return NextResponse.json(
        { error: "กรุณากรอกชื่อรายวิชาไม่เกิน 100 ตัวอักษร" },
        { status: 400 }
      );
    }

    const group = await prisma.studentGroup.create({
      data: {
        name,
        description: description || null,
        faculty: faculty || null,
        major: major || null,
        creatorId: auth.user.id,
        members: {
          create: studentIds.map((studentId) => ({ studentId })),
        },
      },
      include: {
        _count: { select: { members: true } },
      },
    });

    if (studentIds.length > 0) {
      const selectedStudents = await prisma.student.findMany({
        where: { id: { in: studentIds } },
        select: { studentId: true, name: true },
      });

      const targetUsers = await prisma.user.findMany({
        where: {
          role: "STUDENT",
          OR: [
            { studentId: { in: selectedStudents.map((s) => s.studentId) } },
            { username: { in: selectedStudents.map((s) => s.studentId.toLowerCase()) } },
          ],
        },
        select: { id: true },
      });

      if (targetUsers.length > 0) {
        await prisma.notification.createMany({
          data: targetUsers.map((u) => ({
            userId: u.id,
            title: "คุณถูกเพิ่มเข้าสู่รายวิชาใหม่",
            message: `อาจารย์ ${auth.user.name} ได้เพิ่มคุณเข้าสู่รายวิชา "${name}" เรียบร้อยแล้ว`,
            link: `/courses/${group.id}`,
          })),
        });
      }
    }

    return NextResponse.json(group, { status: 201 });
  } catch {
    return NextResponse.json({ error: "สร้างรายวิชาไม่สำเร็จ" }, { status: 500 });
  }
}