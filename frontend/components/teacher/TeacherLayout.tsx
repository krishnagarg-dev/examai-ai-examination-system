
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Plus,
  BookOpen,
  Users,
  BarChart3,
  UserCircle,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import LiveClock from "../LiveClock";

type TeacherLayoutProps = {
  children: React.ReactNode;
  userName?: string;
  title?: string;
  subtitle?: string;
};

const navigation = [
  {
    label: "Dashboard",
    href: "/teacher/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "My Exams",
    href: "/teacher/exams",
    icon: ClipboardList,
  },
  {
    label: "Create Exam",
    href: "/teacher/create-exam",
    icon: Plus,
  },
  {
    label: "Questions",
    href: "/teacher/questions",
    icon: BookOpen,
  },
  {
    label: "Students",
    href: "/teacher/students",
    icon: Users,
  },
  {
    label: "Results",
    href: "/teacher/results",
    icon: BarChart3,
  },
];

export default function TeacherLayout({
  children,
  userName = "Teacher",
  title = "Teacher Portal",
  subtitle,
}: TeacherLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const initials = userName
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await fetch("/api/auth/student-me", {
        method: "DELETE",
        credentials: "same-origin",
      });
    } finally {
      localStorage.removeItem("user");
      localStorage.removeItem("rememberMe");
      localStorage.removeItem("examai-auth");
      router.replace("/teacher/login");
    }
  };

  const closeMobileMenu = () => setMobileOpen(false);

  const sidebarContent = (
    <>
      <Link
        href="/teacher/dashboard"
        onClick={closeMobileMenu}
        className="flex h-[76px] shrink-0 items-center gap-3 border-b border-slate-100 px-6"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#716bb0] text-xl text-white">
          ✦
        </div>

        <div>
          <h1 className="text-lg font-bold leading-6 text-slate-800">
            ExamAI
          </h1>
          <p className="text-xs text-slate-400">
            Teacher Portal
          </p>
        </div>
      </Link>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <p className="mb-3 px-3 text-[11px] font-semibold tracking-wider text-slate-400">
          MAIN MENU
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/teacher/dashboard" &&
                pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMobileMenu}
                className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#716bb0] text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <p className="mb-3 mt-8 px-3 text-[11px] font-semibold tracking-wider text-slate-400">
          OTHER
        </p>

        <nav className="space-y-1">
          <Link
            href="/teacher/profile"
            onClick={closeMobileMenu}
            className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium ${
              pathname === "/teacher/profile"
                ? "bg-[#716bb0] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <UserCircle size={18} />
            Profile
          </Link>

          <Link
            href="/teacher/settings"
            onClick={closeMobileMenu}
            className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium ${
              pathname === "/teacher/settings"
                ? "bg-[#716bb0] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Settings size={18} />
            Settings
          </Link>

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-red-500 transition-colors hover:bg-red-50 disabled:opacity-50"
          >
            <LogOut size={18} />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </nav>
      </div>

      <div className="shrink-0 border-t border-slate-100 p-4">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-400">Teacher Portal</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            Manage your examinations
          </p>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden"
          onClick={closeMobileMenu}
        >
          <aside
            className="flex h-full w-[280px] max-w-[85vw] flex-col bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-end border-b border-slate-100 px-4 py-3">
              <button
                onClick={closeMobileMenu}
                aria-label="Close navigation"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-500">
                {title}
              </p>
              {subtitle && (
                <p className="truncate text-xs text-slate-400">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="hidden text-sm text-[#716bb0] md:block">
            <LiveClock />
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#716bb0]/10 text-sm font-semibold text-[#716bb0]">
              {initials || "T"}
            </div>

            <div className="hidden sm:block">
              <p className="max-w-[160px] truncate text-sm font-semibold text-slate-700">
                {userName}
              </p>
              <p className="text-xs text-slate-400">Teacher</p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
