"use client";

import { useEffect, useRef, useState } from "react";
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

export default function NotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        setNotifications(data);
      }
    } catch {
      // ข้ามเมื่อเครือข่ายขัดข้องชั่วคราว
    }
  };

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [user]);

  // ปิดกล่องเมื่อคลิกพื้นที่ด้านนอก
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!user) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAsRead = async (id?: number) => {
    setNotifications((prev) =>
      prev.map((n) => (!id || n.id === id ? { ...n, isRead: true } : n))
    );
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : {}),
    });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* ปุ่มไอคอนกระดิ่ง + จุด/ตัวเลขแจ้งเตือนสีแดง */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="การแจ้งเตือน"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1e2638] border border-slate-700 text-slate-200 hover:text-[#f59e0b] hover:border-[#f59e0b] transition cursor-pointer"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
          />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold text-white shadow">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* กล่อง Dropdown รายการแจ้งเตือน (มือถือเต็มจอพอดีขอบ / เดสท็อปชิดขวาใต้กระดิ่ง) */}
      {isOpen && (
        <div className="fixed inset-x-3 top-16 sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2.5 sm:w-96 rounded-2xl border border-[#2a3447] bg-[#151c2c] shadow-2xl overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a3447] bg-[#1e2638]">
            <span className="text-sm font-extrabold text-[#f59e0b]">
              การแจ้งเตือน {unreadCount > 0 && `(${unreadCount} ใหม่)`}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAsRead()}
                className="text-xs text-slate-300 hover:text-[#f59e0b] underline cursor-pointer"
              >
                อ่านทั้งหมด
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#2a3447]">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                ยังไม่มีรายการแจ้งเตือน
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-3.5 transition ${
                    notif.isRead ? "bg-transparent opacity-70" : "bg-[#1e2638]/80"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {!notif.isRead && (
                      <span className="mt-1.5 h-2 w-2 rounded-full bg-red-500 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-[#f59e0b]">
                        {notif.title}
                      </p>
                      <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">
                        {notif.message}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] text-slate-400">
                          {new Date(notif.createdAt).toLocaleString("th-TH", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>

                        {notif.link ? (
                          <Link
                            href={notif.link}
                            onClick={() => {
                              markAsRead(notif.id);
                              setIsOpen(false);
                            }}
                            className="text-[11px] font-bold text-sky-400 hover:underline cursor-pointer"
                          >
                            เปิดดูรายการ
                          </Link>
                        ) : (
                          !notif.isRead && (
                            <button
                              type="button"
                              onClick={() => markAsRead(notif.id)}
                              className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                            >
                              ทำเครื่องหมายว่าอ่านแล้ว
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}