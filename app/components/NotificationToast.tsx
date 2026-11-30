"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";

type NotificationItem = {
  id: number;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationToast() {
  const { user } = useAuth();
  const [unreadList, setUnreadList] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!user) return;

    const checkNotifications = async () => {
      try {
        const res = await fetch("/api/notifications");
        if (!res.ok) return;
        const data: NotificationItem[] = await res.json();
        if (Array.isArray(data)) {
          setUnreadList(data.filter((n) => !n.isRead));
        }
      } catch {
        // ข้ามหากเครือข่ายสะดุดชั่วคราว
      }
    };

    checkNotifications();
    const timer = setInterval(checkNotifications, 5000);
    return () => clearInterval(timer);
  }, [user]);

  const markAsRead = async (id: number) => {
    setUnreadList((prev) => prev.filter((n) => n.id !== id));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  };

  if (!user || unreadList.length === 0) return null;

  return (
    <div className="fixed top-14 sm:top-16 left-0 right-0 z-50 flex flex-col items-center gap-2 px-3 sm:px-4 pointer-events-none">
      {unreadList.slice(0, 2).map((notif) => (
        <div
          key={notif.id}
          className="pointer-events-auto w-full max-w-md animate-slide-down rounded-3xl border border-slate-600/80 bg-[#151c2c]/95 backdrop-blur-xl px-4 py-3.5 text-white shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
        >
          <div className="flex items-start gap-3">
            {/* ไอคอนกระดิ่งวงกลมสไตล์ Banner */}
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#f59e0b]/20 border border-[#f59e0b]/40 text-[#f59e0b]">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                />
              </svg>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#f59e0b] truncate">
                  {notif.title}
                </p>
                <span className="text-[10px] text-slate-400 shrink-0">now</span>
              </div>
              <p className="text-xs text-slate-200 mt-0.5 leading-snug line-clamp-2">
                {notif.message}
              </p>

              <div className="flex items-center justify-end gap-2 mt-2.5">
                {notif.link && (
                  <Link
                    href={notif.link}
                    onClick={() => markAsRead(notif.id)}
                    className="px-3 py-1 rounded-full bg-[#f59e0b] text-[#0f172a] text-[11px] font-extrabold hover:opacity-90 transition"
                  >
                    เปิดดูทันที
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => markAsRead(notif.id)}
                  className="px-3 py-1 rounded-full bg-[#263042] text-slate-300 hover:text-white text-[11px] font-bold transition cursor-pointer"
                >
                  รับทราบ
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}