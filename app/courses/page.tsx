"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";

type CourseItem = {
  id: number;
  name: string;
  description: string | null;
  creator: { id: number; name: string };
  _count: { members: number };
};

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);

  // State สำหรับ Modal แก้ไขห้องเรียน (ข้อ 4)
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const loadCourses = () => {
    fetch("/api/courses")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setCourses(data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const openEditModal = (course: CourseItem) => {
    setEditingCourse(course);
    setEditName(course.name);
    setEditDesc(course.description || "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse || !editName.trim()) return;
    setSavingEdit(true);

    const res = await fetch(`/api/courses/${editingCourse.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName,
        description: editDesc,
      }),
    });

    setSavingEdit(false);
    if (res.ok) {
      setEditingCourse(null);
      loadCourses();
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#f59e0b]">ห้องเรียนของฉัน</h1>
          <p className="text-sm text-slate-400 mt-1">
            {user?.role === "TEACHER"
              ? "ห้องเรียนที่คุณสร้าง"
              : "ห้องเรียนที่คุณได้รับเชิญเข้าร่วม"}
          </p>
        </div>

        {user?.role === "TEACHER" && (
          <Link
            href="/courses/create"
            className="px-4 py-2 bg-[#f59e0b] hover:opacity-90 text-[#0f172a] rounded-xl font-extrabold transition shadow-xs"
          >
            + สร้างห้องเรียนใหม่
          </Link>
        )}
      </div>

      {loading ? (
        <p className="text-[#f59e0b] font-bold animate-pulse">กำลังโหลดข้อมูลห้องเรียน...</p>
      ) : courses.length === 0 ? (
        <div className="border border-dashed border-[#3a465c] bg-[#151c2c] rounded-2xl p-10 text-center text-slate-400">
          {user?.role === "TEACHER"
            ? "คุณยังไม่ได้สร้างห้องเรียน กดปุ่ม '+ สร้างห้องเรียนใหม่' เพื่อเริ่มต้น"
            : "คุณยังไม่ได้อยู่ในห้องเรียนใดๆ"}
        </div>
      ) : (
        /* ข้อ 4: ขยายการ์ดแต่ละห้องเรียนให้ยาวเต็มความกว้าง 100% (flex-col w-full) */
        <div className="flex flex-col gap-4 w-full">
          {courses.map((item) => (
            <div
              key={item.id}
              className="w-full flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-[#151c2c] border border-[#2a3447] hover:border-[#f59e0b] transition shadow-md"
            >
              {/* ฝั่งซ้าย: รายละเอียดวิชา (คลิกเพื่อเข้าห้อง) */}
              <Link href={`/courses/${item.id}`} className="flex-1 min-w-[240px]">
                <h2 className="text-lg font-extrabold text-[#f59e0b] hover:underline">
                  {item.name}
                </h2>
                {item.description && (
                  <p className="text-sm text-slate-300 line-clamp-2 mt-1">
                    {item.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-3 pt-3 border-t border-[#2a3447]">
                  <span>ผู้ดูแล: {item.creator.name}</span>
                  <span className="font-bold text-[#f59e0b]">
                    สมาชิก {item._count.members} คน
                  </span>
                </div>
              </Link>

              {/* ฝั่งขวา: ปุ่มแก้ไขห้องเรียน (ตามจุดสีฟ้า) */}
              {user?.role === "TEACHER" && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="px-4 py-2 rounded-xl bg-[#263042] hover:bg-[#f59e0b] text-slate-200 hover:text-[#0f172a] border border-[#3a465c] hover:border-[#f59e0b] text-xs font-extrabold transition cursor-pointer"
                  >
                    แก้ไข
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal แก้ไขข้อมูลห้องเรียน */}
      {editingCourse && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveEdit}
            className="bg-[#151c2c] border border-[#2a3447] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-extrabold text-lg text-[#f59e0b]">แก้ไขข้อมูลห้องเรียน</h3>

            <div>
              <label className="block text-xs font-bold text-white mb-1">
                ชื่อรายวิชา / รหัสวิชา *
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-white outline-none focus:ring-2 focus:ring-[#f59e0b]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white mb-1">
                คำอธิบายรายวิชา (ไม่บังคับ)
              </label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-white outline-none focus:ring-2 focus:ring-[#f59e0b]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="px-4 py-2 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-slate-200 hover:bg-[#334155] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 text-sm bg-[#f59e0b] text-[#0f172a] rounded-xl font-extrabold cursor-pointer disabled:opacity-50"
              >
                {savingEdit ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}