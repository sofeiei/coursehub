"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";

const FACULTY_MAJORS: Record<string, string[]> = {
  "Faculty of Hospitality and Tourism": [
    "International Hotel, Event, and Restaurant Management",
    "Tourism and Aviation Business Management",
    "Entrepreneurship and Business Innovation",
  ],
  "Faculty of International Studies": [
    "International Business",
    "English for International Business",
    "Language and Culture (Majors: Chinese, Korean, Thai, European)",
  ],
  "Faculty of Technology and Environment": [
    "Environmental Science and Technology",
    "Marine Science and Coastal Management",
    "Geoinformatics",
  ],
  "College of Computing": [
    "Computing",
    "Digital Engineering",
    "Digital Business",
    "Artificial Intelligence and System Engineering (AISE)",
  ],
};

const FACULTIES = Object.keys(FACULTY_MAJORS);

type CourseItem = {
  id: number;
  name: string;
  description: string | null;
  faculty?: string | null;
  major?: string | null;
  creator: { id: number; name: string };
  _count: { members: number };
};

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editFaculty, setEditFaculty] = useState("");
  const [editMajor, setEditMajor] = useState("");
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
    setEditFaculty(course.faculty || "");
    setEditMajor(course.major || "");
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
        faculty: editFaculty,
        major: editMajor,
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
          <h1 className="text-2xl font-extrabold text-[#f59e0b]">Courses Overview</h1>
          <p className="text-sm text-slate-400 mt-1">
            {user?.role === "TEACHER"
              ? "นี่คือรายวิชาที่คุณสร้างขึ้น"
              : "นี่คือรายวิชาที่คุณเข้าร่วม"}
          </p>
        </div>

        {user?.role === "TEACHER" && (
          <Link
            href="/courses/create"
            className="px-3 py-2 bg-[#f59e0b] hover:opacity-90 text-[#0f172a] rounded-3xl font-extrabold transition shadow-xs"
          >
            สร้างห้องใหม่
          </Link>
        )}
      </div>

      {loading ? (
        <p className="text-[#f59e0b] font-bold animate-pulse">กำลังโหลดข้อมูลห้องเรียน...</p>
      ) : courses.length === 0 ? (
        <div className="border border-dashed border-[#3a465c] bg-[#151c2c] rounded-2xl p-10 text-center text-slate-400">
          {user?.role === "TEACHER"
            ? "คุณยังไม่ได้สร้างห้องเรียน กดปุ่ม 'สร้างห้องใหม่' เพื่อเริ่มต้น"
            : "คุณยังไม่ได้อยู่ในห้องเรียนใดๆ"}
        </div>
      ) : (
        <div className="flex flex-col gap-4 w-full">
          {courses.map((item) => (
            <div
              key={item.id}
              className="w-full p-5 rounded-2xl bg-[#151c2c] border border-[#2a3447] hover:bg-[#1e2638] transition shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <Link href={`/courses/${item.id}`} className="flex-1 min-w-0 no-underline">
                  <h2 className="text-lg font-extrabold text-[#f59e0b] break-words">
                    {item.name}
                  </h2>
                </Link>

                {user?.role === "TEACHER" && (
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="shrink-0 px-3 py-2 text-red-500 hover:text-[#f59e0b] text-xs font-extrabold transition cursor-pointer"
                  >
                    แก้ไข
                  </button>
                )}
              </div>

              <Link href={`/courses/${item.id}`} className="block no-underline">
                {item.description && (
                  <p className="text-sm text-slate-300 line-clamp-2 mt-1.5">
                    {item.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mt-3 pt-3 border-t border-[#2a3447]">
                  <span>
                    คณะ: <strong className="text-slate-200">{item.faculty || "-"}</strong>
                  </span>
                  <span>
                    สาขา: <strong className="text-slate-200">{item.major || "-"}</strong>
                  </span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}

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
              <label className="block text-xs font-bold text-white mb-1">คณะ</label>
              <select
                value={editFaculty}
                onChange={(e) => {
                  setEditFaculty(e.target.value);
                  setEditMajor("");
                }}
                className="w-full px-3.5 py-2.5 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-[#f59e0b] font-bold outline-none focus:ring-2 focus:ring-[#f59e0b] cursor-pointer"
              >
                <option value="">เลือกคณะ</option>
                {FACULTIES.map((fac) => (
                  <option key={fac} value={fac}>
                    {fac}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-white mb-1">สาขา</label>
              <select
                value={editMajor}
                onChange={(e) => setEditMajor(e.target.value)}
                disabled={!editFaculty}
                className="w-full px-3.5 py-2.5 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-[#f59e0b] font-bold outline-none focus:ring-2 focus:ring-[#f59e0b] cursor-pointer disabled:opacity-50"
              >
                <option value="">{editFaculty ? "เลือกสาขา" : "กรุณาเลือกคณะก่อน"}</option>
                {(FACULTY_MAJORS[editFaculty] || []).map((maj) => (
                  <option key={maj} value={maj}>
                    {maj}
                  </option>
                ))}
              </select>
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
                className="px-3 py-2 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-slate-200 hover:bg-[#334155] cursor-pointer"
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