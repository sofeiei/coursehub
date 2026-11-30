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
    // ตรวจสอบการแจ้งเตือนใหม่ทุก 5 วินาที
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
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {unreadList.slice(0, 3).map((notif) => (
        <div
          key={notif.id}
          className="pointer-events-auto rounded-2xl border border-[#f59e0b]/60 bg-[#151c2c] p-4 text-white shadow-2xl space-y-2.5 animate-fade-in"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-[#f59e0b] shrink-0 animate-ping" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-extrabold text-[#f59e0b]">{notif.title}</p>
              <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">{notif.message}</p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            {notif.link && (
              <Link
                href={notif.link}
                onClick={() => markAsRead(notif.id)}
                className="px-3 py-1.5 rounded-xl bg-[#f59e0b] text-[#0f172a] text-xs font-extrabold hover:opacity-90 transition"
              >
                เปิดดูทันที
              </Link>
            )}
            <button
              type="button"
              onClick={() => markAsRead(notif.id)}
              className="px-3 py-1.5 rounded-xl border border-[#3a465c] bg-[#263042] text-xs text-slate-300 hover:text-white transition cursor-pointer"
            >
              รับทราบ
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}