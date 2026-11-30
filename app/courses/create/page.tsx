"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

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

type Student = {
  id: number;
  studentId: string;
  name: string;
  gpa: number;
};

export default function CreateCoursePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [faculty, setFaculty] = useState("");
  const [major, setMajor] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/students?all=true")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setStudents(data);
      });
  }, []);

  const toggleStudent = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          faculty,
          major,
          studentIds: selectedIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "สร้างรายวิชาไม่สำเร็จ");
        setSubmitting(false);
        return;
      }

      router.push(`/courses/${data.id}`);
      router.refresh();
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="mb-6">
        <Link href="/courses" className="text-sm text-[#f59e0b] font-bold hover:underline">
          ← กลับหน้ารายวิชาทั้งหมด
        </Link>
        <h1 className="text-2xl font-extrabold text-[#f59e0b] mt-2">สร้างรายวิชาใหม่</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 bg-[#151c2c] p-6 rounded-3xl border border-[#2a3447] shadow-xl"
      >
        {error && (
          <div className="p-3.5 rounded-2xl bg-red-500/15 text-red-300 text-sm font-bold border border-red-500/30">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-bold text-white mb-1.5">
            ชื่อรายวิชา / ห้องเรียน *
          </label>
          <input
            type="text"
            required
            placeholder="เช่น COM-101 RES TEC 1/2026"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-white placeholder-[#7f8999] outline-none focus:ring-2 focus:ring-[#f59e0b]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-white mb-1.5">คณะ</label>
            <select
              value={faculty}
              onChange={(e) => {
                setFaculty(e.target.value);
                setMajor("");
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
            <label className="block text-sm font-bold text-white mb-1.5">สาขา</label>
            <select
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              disabled={!faculty}
              className="w-full px-3.5 py-2.5 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-[#f59e0b] font-bold outline-none focus:ring-2 focus:ring-[#f59e0b] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{faculty ? "เลือกสาขา" : "กรุณาเลือกคณะก่อน"}</option>
              {(FACULTY_MAJORS[faculty] || []).map((maj) => (
                <option key={maj} value={maj}>
                  {maj}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-white mb-1.5">
            รายละเอียดรายวิชา (ไม่บังคับ)
          </label>
          <textarea
            rows={2}
            placeholder="คำอธิบายรายวิชาหรือกลุ่มเรียน"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#3a465c] rounded-xl bg-[#263042] text-white placeholder-[#7f8999] outline-none focus:ring-2 focus:ring-[#f59e0b]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-bold text-white">
              เลือกนักศึกษาเข้าเรียน (เลือกแล้ว {selectedIds.length} คน)
            </label>
          </div>

          <input
            type="text"
            placeholder="ค้นหาด้วยรหัสนักศึกษา หรือชื่อ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3.5 py-2.5 mb-3 border border-[#3a465c] rounded-xl text-sm bg-[#263042] text-white placeholder-[#7f8999] outline-none focus:ring-2 focus:ring-[#f59e0b]"
          />

          <div className="max-h-72 overflow-y-auto border border-[#3a465c] rounded-xl divide-y divide-[#2a3447] bg-[#1e2638]">
            {filteredStudents.length === 0 ? (
              <p className="p-4 text-sm text-slate-400 text-center">ไม่พบรายชื่อนักศึกษา</p>
            ) : (
              filteredStudents.map((student) => (
                <label
                  key={student.id}
                  className="flex items-center justify-between p-3 hover:bg-[#263042] cursor-pointer transition"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(student.id)}
                      onChange={() => toggleStudent(student.id)}
                      className="w-4 h-4 accent-[#f59e0b] rounded"
                    />
                    <div>
                      <p className="font-bold text-sm text-white">{student.name}</p>
                      <p className="text-xs text-[#f59e0b]">
                        รหัสนักศึกษา : {student.studentId}
                      </p>
                    </div>
                  </div>
                </label>
              ))
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-[#f59e0b] hover:opacity-90 text-[#0f172a] rounded-2xl font-extrabold disabled:opacity-50 cursor-pointer transition"
        >
          {submitting ? "กำลังสร้างรายวิชา..." : "บันทึกและสร้างรายวิชา"}
        </button>
      </form>
    </div>
  );
}