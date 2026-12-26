
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LiveClock from "../../../components/LiveClock";

type Exam = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  code?: string;
  subject?: string;
  startTime?: string;
  endTime?: string;
  date?: string;
  time?: string;
  duration?: number;
  status?: string;
  totalStudents?: number;
  registeredStudents?: number;
};

type DashboardData = {
  stats: {
    totalStudents: number;
    totalExams: number;
    activeAttempts: number;
    completedAttempts: number;
    totalViolations: number;
  };
  recentExams: Exam[];
  securityAlerts: {
    _id?: string;
    violationType?: string;
    description?: string;
    severity?: string;
    occurredAt?: string;
    studentId?: { name?: string; email?: string; rollNo?: string } | string;
    examId?: { title?: string; code?: string } | string;
  }[];
  weeklyActivity: {
    date: string;
    day: string;
    attempts: number;
  }[];
};

function formatRelativeTime(value?: string) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";

  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function getViolationTitle(value?: string) {
  if (!value) return "Proctoring Alert";
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getAlertColor(severity?: string): "red" | "yellow" | "purple" {
  const value = String(severity || "").toLowerCase();
  if (["high", "critical", "severe"].includes(value)) return "red";
  if (["medium", "moderate"].includes(value)) return "yellow";
  return "purple";
}

const navItems = [
  { icon: "⌂", label: "Dashboard", href: "/admin/dashboard" },
  { icon: "▣", label: "Exams", href: "/admin/exams" },
  { icon: "◉", label: "Students", href: "/admin/students" },
  { icon: "♧", label: "Teachers", href: "/admin/teachers" },
  { icon: "◉", label: "Live Proctoring", href: "/admin/live-proctoring" },
  { icon: "▥", label: "Results", href: "/admin/results" },
  { icon: "◇", label: "Analytics", href: "/admin/analytics" },
];

function getExamStatus(exam: Exam) {
  const status = String(exam.status || "").toLowerCase();

  if (["draft", "unpublished"].includes(status)) return "Draft";
  if (["completed", "finished", "ended", "submitted"].includes(status)) {
    return "Completed";
  }
  if (["live", "active", "ongoing", "in_progress"].includes(status)) {
    return "Live";
  }

  const startValue = exam.startTime || exam.date;
  const start = startValue ? new Date(startValue) : null;
  const end = exam.endTime
    ? new Date(exam.endTime)
    : start && !Number.isNaN(start.getTime()) && exam.duration
      ? new Date(start.getTime() + exam.duration * 60000)
      : null;
  const now = new Date();

  if (end && !Number.isNaN(end.getTime()) && now > end) return "Completed";
  if (
    start &&
    !Number.isNaN(start.getTime()) &&
    now >= start &&
    (!end || Number.isNaN(end.getTime()) || now <= end)
  ) {
    return "Live";
  }

  return "Upcoming";
}

function formatExamDate(value?: string) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatExamTime(value?: string) {
  if (!value) return "Time unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default function Dashboard() {
  const router = useRouter();

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [activeItem, setActiveItem] = useState("Dashboard");
  const [exams, setExams] = useState<Exam[]>([]);
  const [isLoadingExams, setIsLoadingExams] = useState(true);
  const [examError, setExamError] = useState("");
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dashboardError, setDashboardError] = useState("");

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("rememberMe");
    router.push("/admin/login");
  };

  useEffect(() => {
    const verifyAdmin = async () => {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          router.replace("/admin/login");
          return;
        }

        const data = await response.json();

        if (data.user?.role !== "admin") {
          router.replace("/admin/login");
          return;
        }

        setIsCheckingAuth(false);
      } catch {
        router.replace("/admin/login");
      }
    };

    verifyAdmin();
  }, [router]);

  useEffect(() => {
    if (isCheckingAuth) return;

    const fetchExams = async () => {
      try {
        setIsLoadingExams(true);
        setExamError("");

        const response = await fetch("/api/exams", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (response.status === 401 || response.status === 403) {
          router.replace("/admin/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load examinations");
        }

        const data = await response.json();

        const examList = Array.isArray(data)
          ? data
          : Array.isArray(data.data)
            ? data.data
            : Array.isArray(data.exams)
              ? data.exams
              : [];

        setExams(examList);
      } catch (error) {
        console.error("Dashboard exams fetch error:", error);
        setExamError("Unable to load examinations");
      } finally {
        setIsLoadingExams(false);
      }
    };

    fetchExams();
  }, [isCheckingAuth, router]);

  useEffect(() => {
    if (isCheckingAuth) return;

    const fetchDashboard = async () => {
      try {
        setDashboardError("");

        const response = await fetch("/api/dashboard/overview", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (response.status === 401 || response.status === 403) {
          router.replace("/admin/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load dashboard overview");
        }

        const data = await response.json();
        setDashboardData(data);
      } catch (error) {
        console.error("Dashboard overview fetch error:", error);
        setDashboardError("Dashboard metrics unavailable");
      }
    };

    fetchDashboard();
  }, [isCheckingAuth, router]);

  if (isCheckingAuth) {
    return null;
  }

  const recentExams = [...exams]
    .sort((a, b) => {
      const dateA = new Date(a.startTime || a.date || 0).getTime();
      const dateB = new Date(b.startTime || b.date || 0).getTime();

      return dateB - dateA;
    })
    .slice(0, 3);

  return (
    <main className="min-h-screen bg-[#f7f8fb] text-[#34465a]" style={{ fontFamily: "Arial, sans-serif" }}>
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="sticky top-0 flex h-screen w-[250px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-[12px] py-[24px]">
          {/* BRAND */}
          <div className="flex items-center gap-[14px] border-b border-[#eef0f4] pb-[30px]">
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[12px] bg-[#5f97a8] text-[22px] text-white shadow-[0_8px_20px_rgba(99,168,185,0.25)]">
              ✦
            </div>

            <div>
              <h2 className="text-[20px] font-bold tracking-[0.2px] text-[#34465a]">
                ExamAI
              </h2>

              <span className="mt-[2px] block text-[10px] text-[#8a98a8]">
                AI Examination System
              </span>
            </div>
          </div>

          {/* MAIN MENU */}
          <div className="mt-[30px] px-[12px] text-[11px] font-bold tracking-[1.3px] text-[#8c95a4]">
            MAIN MENU
          </div>

          <nav className="mt-[14px] space-y-[8px]">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`relative flex w-full items-center gap-[17px] rounded-[10px] px-[18px] py-[16px] text-left text-[14px] font-medium transition-all duration-200 ${
                  activeItem === item.label
                    ? "bg-[#eaf2f4] text-[#456d7b]"
                    : "text-[#718093] hover:bg-[#f4f6f9]"
                }`}
                onClick={() => setActiveItem(item.label)}
              >
                <span className="text-[18px]">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          {/* OTHER */}
          <div className="mt-auto">
            <div className="mb-[14px] px-[12px] text-[11px] font-bold tracking-[1.3px] text-[#8c95a4]">
              OTHER
            </div>

            <div className="space-y-[8px]">
              <Link
                href="/admin/profile"
                className="flex w-full items-center gap-[17px] rounded-[10px] px-[18px] py-[15px] text-[14px] font-medium text-[#667386] transition hover:bg-[#f6f8fb]"
              >
                <span className="w-[14px] text-center">◌</span>
                Profile
              </Link>

              <Link
                href="/admin/settings"
                className="flex w-full items-center gap-[17px] rounded-[10px] px-[18px] py-[15px] text-[14px] font-medium text-[#667386] transition hover:bg-[#f6f8fb]"
              >
                <span className="w-[14px] text-center">⚙</span>
                Settings
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-[17px] rounded-[10px] px-[18px] py-[15px] text-[14px] font-medium text-[#d66b75] transition hover:bg-[#fff4f5]"
              >
                <span className="w-[14px] text-center">↪</span>
                Logout
              </button>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1 px-[38px] pb-[40px] xl:px-[42px]">
          {/* TOPBAR */}
          <header className="flex h-[96px] items-center justify-between">
            <div className="flex items-center">
              <div className="flex h-[48px] w-[330px] items-center gap-[11px] rounded-[12px] border border-[#dfe3ea] bg-white px-[17px] text-[#8b95a4] shadow-[0_5px_18px_rgba(35,46,70,0.03)]">
                <span className="text-[20px]">⌕</span>

                <input
                  placeholder="Search exams, students..."
                  className="w-full border-none bg-transparent text-[13px] outline-none placeholder:text-[#9ca5b1]"
                />
              </div>
            </div>

            <div className="mr-4 hidden text-right text-xs text-[#7772b6] lg:block">
              <LiveClock />
            </div>

            <div className="flex items-center gap-[12px]">
              <button
                type="button"
                className="flex h-[48px] w-[48px] items-center justify-center rounded-[10px] border border-[#dfe3ea] bg-white text-[#657285] shadow-[0_5px_18px_rgba(35,46,70,0.03)]"
              >
                ◌
              </button>

              <button
                type="button"
                className="relative flex h-[48px] w-[48px] items-center justify-center rounded-[10px] border border-[#dfe3ea] bg-white text-[#657285] shadow-[0_5px_18px_rgba(35,46,70,0.03)]"
              >
                ♟

                <span className="absolute right-[13px] top-[12px] h-[5px] w-[5px] rounded-full bg-[#ef6f7d]" />
              </button>

              <div className="ml-[5px] flex items-center gap-[12px] border-l border-[#e3e6eb] pl-[20px]">
                <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[10px] bg-[#7772b6] text-[12px] font-bold text-white">
                  KG
                </div>

                <div>
                  <strong className="block text-[13px] font-semibold text-[#334154]">
                    Krishna Garg
                  </strong>

                  <span className="mt-[2px] block text-[11px] text-[#8e97a5]">
                    Administrator
                  </span>
                </div>

                <span className="ml-[4px] text-[14px] text-[#87909d]">
                  ⌄
                </span>
              </div>
            </div>
          </header>

          {/* PAGE HEADING */}
          <div className="mb-[28px] flex items-center justify-between">
            <div>
              <p className="mb-[10px] text-[11px] font-bold tracking-[1.4px] text-[#4d8fa2]">
                EXAMINATION OVERVIEW
              </p>

              <h1 className="text-[32px] font-medium text-[#34465a]" style={{ fontFamily: "Georgia, serif" }}>
                Welcome back, Krishna! 👋
              </h1>

              <p className="mt-[8px] text-[14px] text-[#6c7b8c]">
                Monitor examinations, students and AI proctoring activity from
                one place.
              </p>
            </div>

            <Link
              href="/admin/exams"
              className="flex items-center gap-[10px] rounded-[16px] bg-[#5f97a8] px-[24px] py-[16px] text-[14px] font-semibold text-white shadow-[0_10px_25px_rgba(99,168,185,0.22)] transition hover:-translate-y-[2px] hover:bg-[#4f8292]"
            >
              <span className="text-[19px]">＋</span>
              Manage Exams
            </Link>
          </div>

          {/* STATS */}
          <div className="mb-[26px] grid grid-cols-1 gap-[18px] sm:grid-cols-2 xl:grid-cols-4">
            <div className="min-h-[170px] rounded-[20px] border border-[#d9dcf0] bg-[#dcdcf0] p-[22px] shadow-[0_8px_25px_rgba(35,46,70,0.04)]">
              <div className="flex items-center justify-between">
                <span className="flex h-[48px] w-[48px] items-center justify-center rounded-[10px] bg-white/60 text-[20px] text-[#5f93a4]">
                  ▣
                </span>

                <span className="rounded-full bg-[#d4eadf] px-[10px] py-[6px] text-[11px] font-bold text-[#5b9b7b]">
                  Live
                </span>
              </div>

              <h2 className="mt-[14px] text-[34px] font-medium text-[#34465a]">
                {exams.length}
              </h2>

              <p className="mt-[1px] text-[13px] text-[#5f6c7c]">
                Total Exams
              </p>

              <span className="mt-[11px] block text-[11px] text-[#788493]">
                {exams.filter((exam) => getExamStatus(exam) === "Upcoming").length} upcoming
              </span>
            </div>

            <div className="min-h-[170px] rounded-[20px] border border-[#f2e5b2] bg-[#fff0bd] p-[22px] shadow-[0_8px_25px_rgba(35,46,70,0.04)]">
              <div className="flex items-center justify-between">
                <span className="flex h-[48px] w-[48px] items-center justify-center rounded-[10px] bg-white/60 text-[20px] text-[#5f93a4]">
                  ◉
                </span>

                <span className="rounded-full bg-[#e7edcf] px-[10px] py-[6px] text-[11px] font-bold text-[#6b9a6f]">
                  Database
                </span>
              </div>

              <h2 className="mt-[14px] text-[34px] font-medium text-[#34465a]">
                {dashboardData?.stats.totalStudents ?? "—"}
              </h2>

              <p className="mt-[1px] text-[13px] text-[#5f6c7c]">
                Registered Students
              </p>

              <span className="mt-[11px] block text-[11px] text-[#788493]">
                {dashboardError || "Registered student accounts"}
              </span>
            </div>

            <div className="min-h-[170px] rounded-[20px] border border-[#c9e0e6] bg-[#d6edf2] p-[22px] shadow-[0_8px_25px_rgba(35,46,70,0.04)]">
              <div className="flex items-center justify-between">
                <span className="flex h-[48px] w-[48px] items-center justify-center rounded-[10px] bg-white/60 text-[20px] text-[#5f93a4]">
                  ◉
                </span>

                <span className="rounded-full bg-[#c8e4e4] px-[10px] py-[6px] text-[11px] font-bold text-[#438494]">
                  ● Live
                </span>
              </div>

              <h2 className="mt-[14px] text-[34px] font-medium text-[#34465a]">
                {dashboardData?.stats.activeAttempts ?? "—"}
              </h2>

              <p className="mt-[1px] text-[13px] text-[#5f6c7c]">
                Students Monitored
              </p>

              <span className="mt-[11px] block text-[11px] text-[#788493]">
                AI proctoring active
              </span>
            </div>

            <div className="min-h-[170px] rounded-[20px] border border-[#e3e4e8] bg-white p-[22px] shadow-[0_8px_25px_rgba(35,46,70,0.04)]">
              <div className="flex items-center justify-between">
                <span className="flex h-[48px] w-[48px] items-center justify-center rounded-[10px] bg-[#fff8e9] text-[19px] text-[#e2a526]">
                  ⚠
                </span>

                <span className="rounded-full bg-[#fff0f2] px-[10px] py-[6px] text-[11px] font-bold text-[#e36d78]">
                  Live
                </span>
              </div>

              <h2 className="mt-[14px] text-[34px] font-medium text-[#34465a]">
                {dashboardData?.stats.totalViolations ?? "—"}
              </h2>

              <p className="mt-[1px] text-[13px] text-[#5f6c7c]">
                Suspicious Activities
              </p>

              <span className="mt-[11px] block text-[11px] text-[#788493]">
                Recorded proctoring events
              </span>
            </div>
          </div>

          {/* MAIN GRID */}
          <div className="mb-[22px] grid grid-cols-1 gap-[22px] xl:grid-cols-[1.35fr_1fr]">
            {/* EXAMINATION ACTIVITY */}
            <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-[24px] shadow-[0_8px_25px_rgba(35,46,70,0.035)]">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[18px] font-semibold text-[#435466]">
                    Examination Activity
                  </h3>

                  <p className="mt-[5px] text-[11px] text-[#758394]">
                    Weekly examination overview
                  </p>
                </div>

                <select className="rounded-[12px] border border-[#e0e4e9] bg-white px-[14px] py-[10px] text-[12px] text-[#657284] outline-none">
                  <option>Weekly</option>
                  <option>Monthly</option>
                </select>
              </div>

              <div className="mt-[26px] flex h-[245px]">
                <div className="flex w-[38px] flex-col justify-between pb-[25px] text-[10px] text-[#9aa3b0]">
                  <span>80</span>
                  <span>60</span>
                  <span>40</span>
                  <span>20</span>
                  <span>0</span>
                </div>

                <div className="relative flex-1 border-b border-l border-[#edf0f3]">
                  <div className="absolute left-0 right-0 top-1/3 border-t border-dashed border-[#edf0f3]" />
                  <div className="absolute left-0 right-0 top-2/3 border-t border-dashed border-[#edf0f3]" />

                  <div className="relative z-10 flex h-full items-end justify-around px-[12px] pb-[25px]">
                    {(dashboardData?.weeklyActivity || []).map((item, index) => {
                      const maxAttempts = Math.max(
                        1,
                        ...(dashboardData?.weeklyActivity || []).map((day) => day.attempts),
                      );
                      const height = `${Math.max(4, (item.attempts / maxAttempts) * 85)}%`;
                      const colors = ["bg-[#7d79b9]", "bg-[#5aa6b8]", "bg-[#f3c650]"];
                      return (
                        <Bar
                          key={item.date}
                          color={colors[index % colors.length]}
                          height={height}
                          day={item.day}
                        />
                      );
                    })}
                    {(!dashboardData?.weeklyActivity ||
                      dashboardData.weeklyActivity.length === 0) && (
                      <p className="absolute inset-0 flex items-center justify-center text-[11px] text-[#929aa7]">
                        {dashboardError || "No activity data available"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-[16px] flex gap-[22px] text-[11px] text-[#667386]">
                <span className="flex items-center gap-[6px]">
                  <i className="h-[7px] w-[7px] rounded-full bg-[#7d79b9]" />
                  Exam Attempts
                </span>

              </div>
            </div>

            {/* LIVE PROCTORING */}
            <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-[24px] shadow-[0_8px_25px_rgba(35,46,70,0.035)]">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[18px] font-semibold text-[#435466]">
                    Live AI Proctoring
                  </h3>

                  <p className="mt-[5px] text-[11px] text-[#758394]">
                    Real-time monitoring status
                  </p>
                </div>

                <Link
                  href="/admin/live-proctoring"
                  className="rounded-[12px] border border-[#e0e4e9] bg-white px-[14px] py-[9px] text-[11px] font-semibold text-[#4f8ea0]"
                >
                  View All
                </Link>
              </div>

              <div className="mt-[32px] flex items-center gap-[24px]">
                <div className="relative flex h-[120px] w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e6f6f7]">
                  <div className="absolute h-[56px] w-[56px] rounded-full border border-[#9fd0da]" />
                  <div className="absolute h-[92px] w-[92px] rounded-full border border-[#9fd0da]" />
                  <div className="absolute left-1/2 top-1/2 h-[2px] w-[60px] origin-left rotate-[-30deg] bg-[#f1c348]" />
                  <div className="relative z-10 h-[26px] w-[26px] rounded-full bg-[#5aa6b8] shadow-[0_0_0_10px_rgba(90,166,184,0.12)]" />
                </div>

                <div>
                  <span className="flex items-center gap-[7px] text-[11px] font-semibold text-[#5b9b7b]">
                    <i className="h-[6px] w-[6px] rounded-full bg-[#58a878]" />
                    AI Monitoring Active
                  </span>

                  <h2 className="mt-[14px] text-[26px] font-medium text-[#2f4054]">
                    {dashboardData?.stats.activeAttempts ?? "—"} Students
                  </h2>

                  <p className="mt-[5px] text-[11px] text-[#7e8998]">
                    Currently taking exams
                  </p>
                </div>
              </div>

              <div className="mt-[32px] grid grid-cols-3 gap-[10px]">
                <InfoBox title="Face Detection" value="Not tracked" />
                <InfoBox title="Focus Score" value="Not tracked" />
                <InfoBox
                  title="Risk Alerts"
                  value={String(dashboardData?.stats.totalViolations ?? "—")}
                  warning
                />
              </div>
            </div>
          </div>

          {/* BOTTOM GRID */}
          <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-[1.35fr_1fr]">
            {/* RECENT EXAMS */}
            <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-[24px] shadow-[0_8px_25px_rgba(35,46,70,0.035)]">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[18px] font-semibold text-[#435466]">
                    Recent Examinations
                  </h3>

                  <p className="mt-[5px] text-[11px] text-[#758394]">
                    Latest examination activity
                  </p>
                </div>

                <Link
                  href="/admin/exams"
                  className="text-[11px] font-bold text-[#4f8ea0]"
                >
                  View All
                </Link>
              </div>

              <div className="mt-[15px]">
                {isLoadingExams ? (
                  <div className="py-[30px] text-center text-[12px] text-[#929aa7]">
                    Loading examinations...
                  </div>
                ) : examError ? (
                  <div className="py-[30px] text-center text-[12px] text-[#d66b75]">
                    {examError}
                  </div>
                ) : recentExams.length === 0 ? (
                  <div className="py-[30px] text-center text-[12px] text-[#929aa7]">
                    No examinations found.
                  </div>
                ) : (
                  recentExams.map((exam, index) => {
                    const status = getExamStatus(exam);
                    const examDate = exam.startTime || exam.date;
                    const examId = exam._id || exam.id || index;

                    return (
                      <div
                        key={examId}
                        className="grid grid-cols-[40px_1fr_auto_auto] items-center gap-[12px] border-b border-[#f0f0f4] py-[14px] last:border-none"
                      >
                        <div className="flex h-[36px] w-[36px] items-center justify-center rounded-[11px] bg-[#e8f5f7] text-[#5d9fad]">
                          ▣
                        </div>

                        <div className="flex min-w-0 flex-col">
                          <strong className="truncate text-[11px] text-[#435466]">
                            {exam.title || exam.name || "Untitled Exam"}
                          </strong>

                          <span className="mt-[4px] text-[9px] text-[#929aa7]">
                            {exam.code || exam.subject || "Exam"} •{" "}
                            {formatExamDate(examDate)}
                          </span>
                        </div>

                        <div className="flex flex-col text-right">
                          <span className="text-[10px] text-[#687486]">
                            {exam.time ||
                              formatExamTime(exam.startTime)}
                          </span>

                          <small className="mt-[3px] text-[8px] text-[#9ca4af]">
                            {exam.totalStudents ??
                              exam.registeredStudents ??
                              "—"}{" "}
                            Students
                          </small>
                        </div>

                        <span
                          className={`rounded-full px-[10px] py-[6px] text-[9px] font-bold ${
                            status === "Upcoming"
                              ? "bg-[#eaf4ff] text-[#5798c8]"
                              : status === "Live"
                                ? "bg-[#e6f8ef] text-[#50b37f]"
                                : "bg-[#f0f0f4] text-[#868a98]"
                          }`}
                        >
                          {status}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* AI SECURITY ALERTS */}
            <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-[24px] shadow-[0_8px_25px_rgba(35,46,70,0.035)]">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[18px] font-semibold text-[#435466]">
                    AI Security Alerts
                  </h3>

                  <p className="mt-[5px] text-[11px] text-[#758394]">
                    Recent suspicious activities
                  </p>
                </div>

                <span className="rounded-full bg-[#fff0f2] px-[10px] py-[6px] text-[9px] font-bold text-[#e36d78]">
                  {dashboardData?.securityAlerts?.length ?? 0} Recent
                </span>
              </div>

              <div className="mt-[20px] space-y-[16px]">
                {!dashboardData?.securityAlerts?.length ? (
                  <p className="py-[24px] text-center text-[11px] text-[#929aa7]">
                    {dashboardError || "No security alerts recorded."}
                  </p>
                ) : (
                  dashboardData.securityAlerts.slice(0, 4).map((alert, index) => {
                    const student =
                      typeof alert.studentId === "object" && alert.studentId
                        ? alert.studentId.name || alert.studentId.email || "Unknown student"
                        : "Student information unavailable";
                    const exam =
                      typeof alert.examId === "object" && alert.examId
                        ? alert.examId.title || alert.examId.code || "Exam"
                        : "Exam information unavailable";

                    return (
                      <AlertItem
                        key={alert._id || `${alert.violationType}-${index}`}
                        color={getAlertColor(alert.severity)}
                        title={getViolationTitle(alert.violationType)}
                        description={`${student} • ${exam}`}
                        time={formatRelativeTime(alert.occurredAt)}
                      />
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Bar({
  color,
  height,
  day,
}: {
  color: string;
  height: string;
  day: string;
}) {
  return (
    <div className="relative flex h-full w-[38px] flex-col items-center justify-end">
      <div
        className={`w-[28px] rounded-t-[8px] transition hover:scale-y-105 hover:opacity-80 ${color}`}
        style={{ height }}
      />

      <span className="absolute -bottom-[20px] text-[10px] text-[#9ca0ad]">
        {day}
      </span>
    </div>
  );
}

function InfoBox({
  title,
  value,
  warning = false,
}: {
  title: string;
  value: string;
  warning?: boolean;
}) {
  return (
    <div className="rounded-[10px] bg-[#f6f7fa] px-[14px] py-[14px]">
      <span className="block text-[9px] text-[#8e98a6]">{title}</span>

      <strong
        className={`mt-[7px] block text-[14px] ${
          warning ? "text-[#d29335]" : "text-[#435466]"
        }`}
      >
        {value}
      </strong>
    </div>
  );
}

function AlertItem({
  color,
  title,
  description,
  time,
}: {
  color: "red" | "yellow" | "purple";
  title: string;
  description: string;
  time: string;
}) {
  const colorClasses = {
    red: "bg-[#fff0f2] text-[#e36d78]",
    yellow: "bg-[#fff6dc] text-[#d7a22b]",
    purple: "bg-[#f0effa] text-[#8582c8]",
  };

  return (
    <div className="flex gap-[11px]">
      <div
        className={`flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[9px] text-[14px] font-bold ${colorClasses[color]}`}
      >
        !
      </div>

      <div>
        <strong className="block text-[11px] text-[#435466]">
          {title}
        </strong>

        <p className="mt-[3px] text-[9px] text-[#929aa7]">
          {description}
        </p>

        <span className="mt-[3px] block text-[8px] text-[#b4b7c1]">
          {time}
        </span>
      </div>
    </div>
  );
}
