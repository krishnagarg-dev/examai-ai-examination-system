"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Exam = {
  _id: string;
  title: string;
  code: string;
  subject?: string;
  duration: number;
  totalMarks: number;
  startTime: string;
  endTime: string;
  status: string;
};

type ExamStatus = "draft" | "upcoming" | "live" | "completed" | "unknown";

const navItems = [
  { icon: "⌂", label: "Dashboard", href: "/student/dashboard" },
  { icon: "▣", label: "My Exams", href: "/student/exams" },
  { icon: "▥", label: "Results", href: "/student/results" },
];

export default function StudentExams() {
  const pathname = usePathname();
  const router = useRouter();

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let cancelled = false;

    const fetchExams = async () => {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetch("/api/exams", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to fetch examinations");
        }

        const records = Array.isArray(data)
          ? data
          : Array.isArray(data?.exams)
            ? data.exams
            : [];

        if (!cancelled) setExams(records);
      } catch (error) {
        console.error("Failed to fetch student exams:", error);
        if (!cancelled) {
          setExams([]);
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load examinations. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchExams();

    return () => {
      cancelled = true;
    };
  }, []);

  // Re-evaluate time-based exam status while the page remains open.
  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const getCurrentStatus = (exam: Exam): ExamStatus => {
    const rawStatus = String(exam.status || "").toLowerCase();

    if (rawStatus === "draft") return "draft";
    if (rawStatus === "completed" || rawStatus === "expired") return "completed";

    const start = new Date(exam.startTime).getTime();
    const end = new Date(exam.endTime).getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      return "unknown";
    }

    const currentTime = now.getTime();

    // Treat the end time as exclusive: at/after end, the exam is over.
    if (currentTime >= end) return "completed";
    if (currentTime >= start) return "live";
    return "upcoming";
  };

  const categorizedExams = useMemo(() => {
    const visible = exams.filter((exam) => getCurrentStatus(exam) !== "draft");

    return {
      upcoming: visible.filter((exam) => getCurrentStatus(exam) === "upcoming"),
      live: visible.filter((exam) => getCurrentStatus(exam) === "live"),
      completed: visible.filter((exam) => getCurrentStatus(exam) === "completed"),
      unknown: visible.filter((exam) => getCurrentStatus(exam) === "unknown"),
    };
  }, [exams, now]);

  const availableCount =
    categorizedExams.upcoming.length + categorizedExams.live.length;

  const handleLogout = () => {
    localStorage.removeItem("examai-auth");
    router.push("/student/login");
  };

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "N/A";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "N/A";

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusLabel = (status: ExamStatus) => {
    switch (status) {
      case "live": return "Live";
      case "upcoming": return "Upcoming";
      case "completed": return "Completed";
      case "draft": return "Draft";
      default: return "Date unavailable";
    }
  };

  const getStatusClass = (status: ExamStatus) => {
    switch (status) {
      case "live": return "bg-[#fff4e5] text-[#b7791f]";
      case "completed": return "bg-[#edf8f2] text-[#4e9b6b]";
      case "upcoming": return "bg-[#eef8fa] text-[#39899c]";
      default: return "bg-[#f1f3f6] text-[#687384]";
    }
  };

  const renderExamList = (list: Exam[], emptyMessage: string) => {
    if (list.length === 0) {
      return (
        <div className="py-[34px] text-center">
          <p className="text-[14px] font-semibold text-[#667386]">{emptyMessage}</p>
        </div>
      );
    }

    return (
      <div className="space-y-[16px]">
        {list.map((exam) => {
          const currentStatus = getCurrentStatus(exam);

          return (
            <div
              key={exam._id}
              className="flex flex-col justify-between gap-[20px] rounded-[18px] border border-[#e9ecf1] p-[22px] lg:flex-row lg:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-[12px]">
                  <h3 className="text-[17px] font-semibold">{exam.title}</h3>
                  <span className={`rounded-full px-[10px] py-[5px] text-[10px] font-semibold ${getStatusClass(currentStatus)}`}>
                    {getStatusLabel(currentStatus)}
                  </span>
                </div>

                <p className="mt-[8px] text-[13px] text-[#8b94a3]">
                  {exam.code}{exam.subject ? ` • ${exam.subject}` : ""}
                </p>

                <div className="mt-[15px] flex flex-wrap gap-[20px] text-[13px] text-[#667386]">
                  <span>📅 {formatDate(exam.startTime)}</span>
                  <span>🕐 {formatTime(exam.startTime)}</span>
                  <span>⏱ {exam.duration} Minutes</span>
                  <span>▣ {exam.totalMarks} Marks</span>
                </div>
              </div>

              <Link
                href={`/student/exams/${exam._id}`}
                className="rounded-[13px] border border-[#63a8b9] px-[22px] py-[12px] text-center text-[13px] font-semibold text-[#39899c] transition hover:bg-[#eef8fa]"
              >
                View Details
              </Link>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 flex h-screen w-[280px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-[17px] py-[30px]">
          <div className="flex items-center gap-[14px] border-b border-[#eef0f4] pb-[30px]">
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[15px] bg-[#63a8b9] text-[22px] text-white shadow-[0_8px_20px_rgba(99,168,185,0.25)]">
              ✦
            </div>
            <div>
              <h2 className="text-[20px] font-bold">ExamAI</h2>
              <span className="mt-[2px] block text-[10px] text-[#8b94a3]">Student Portal</span>
            </div>
          </div>

          <div className="mt-[30px] px-[12px] text-[11px] font-bold tracking-[1.3px] text-[#8c95a4]">
            MAIN MENU
          </div>

          <nav className="mt-[14px] space-y-[8px]">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-[17px] rounded-[14px] px-[18px] py-[16px] text-[14px] font-medium transition-all ${
                  pathname === item.href
                    ? "bg-[#63a8b9] text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)]"
                    : "text-[#687384] hover:bg-[#f4f6f9]"
                }`}
              >
                <span className="text-[18px]">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-auto">
            <div className="mb-[14px] px-[12px] text-[11px] font-bold tracking-[1.3px] text-[#8c95a4]">
              OTHER
            </div>
            <div className="space-y-[8px]">
              <Link
                href="/student/profile"
                className="flex items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#667386] hover:bg-[#f6f8fb]"
              >
                <span>◌</span>Profile
              </Link>
              <Link
                href="/student/settings"
                className="flex items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#667386] hover:bg-[#f6f8fb]"
              >
                <span>⚙</span>Settings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-left text-[14px] font-medium text-[#d66b75] hover:bg-[#fff4f5]"
              >
                <span>↪</span>Logout
              </button>
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1 p-[38px]">
          <div className="mb-[34px]">
            <p className="mb-[7px] text-[12px] font-semibold tracking-[1px] text-[#63a8b9]">
              STUDENT EXAMINATIONS
            </p>
            <h1 className="text-[30px] font-bold">My Exams</h1>
            <p className="mt-[8px] text-[14px] text-[#7d8796]">
              Track upcoming, live and completed examinations.
            </p>
          </div>

          <div className="mb-[28px] grid grid-cols-1 gap-[20px] sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Upcoming Exams", count: categorizedExams.upcoming.length },
              { label: "Live Exams", count: categorizedExams.live.length },
              { label: "Completed Exams", count: categorizedExams.completed.length },
              { label: "Available to Attempt", count: availableCount },
            ].map((item) => (
              <div key={item.label} className="rounded-[20px] border border-[#e8eaf0] bg-white p-[22px]">
                <p className="text-[12px] text-[#8b94a3]">{item.label}</p>
                <h2 className="mt-[10px] text-[30px] font-bold">{loading ? "—" : item.count}</h2>
              </div>
            ))}
          </div>

          <div className="rounded-[22px] border border-[#e8eaf0] bg-white p-[26px]">
            {loading ? (
              <div className="py-[50px] text-center text-[13px] text-[#8b94a3]">
                Loading examinations...
              </div>
            ) : loadError ? (
              <div className="py-[40px] text-center">
                <h3 className="text-[15px] font-semibold text-[#b4535b]">Unable to load examinations</h3>
                <p className="mt-[6px] text-[12px] text-[#8b94a3]">{loadError}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-[16px] rounded-[12px] bg-[#63a8b9] px-[18px] py-[10px] text-[13px] font-semibold text-white"
                >
                  Try again
                </button>
              </div>
            ) : exams.length === 0 ? (
              <div className="py-[50px] text-center">
                <h3 className="text-[15px] font-semibold">No examinations found</h3>
                <p className="mt-[5px] text-[12px] text-[#8b94a3]">
                  Your examinations will appear here when they are published.
                </p>
              </div>
            ) : (
              <div className="space-y-[30px]">
                <section>
                  <div className="mb-[18px]">
                    <h2 className="text-[19px] font-bold">Upcoming Examinations</h2>
                    <p className="mt-[5px] text-[12px] text-[#8b94a3]">Scheduled to begin later.</p>
                  </div>
                  {renderExamList(categorizedExams.upcoming, "No upcoming examinations.")}
                </section>

                <section className="border-t border-[#eef0f4] pt-[26px]">
                  <div className="mb-[18px]">
                    <h2 className="text-[19px] font-bold">Live Examinations</h2>
                    <p className="mt-[5px] text-[12px] text-[#8b94a3]">Currently within their scheduled exam window.</p>
                  </div>
                  {renderExamList(categorizedExams.live, "No examinations are live right now.")}
                </section>

                <section className="border-t border-[#eef0f4] pt-[26px]">
                  <div className="mb-[18px]">
                    <h2 className="text-[19px] font-bold">Completed / Expired Examinations</h2>
                    <p className="mt-[5px] text-[12px] text-[#8b94a3]">Past scheduled exams and exams marked completed.</p>
                  </div>
                  {renderExamList(categorizedExams.completed, "No completed examinations yet.")}
                </section>

                {categorizedExams.unknown.length > 0 && (
                  <section className="border-t border-[#eef0f4] pt-[26px]">
                    <h2 className="mb-[18px] text-[19px] font-bold">Examinations with unavailable dates</h2>
                    {renderExamList(categorizedExams.unknown, "No examinations with unavailable dates.")}
                  </section>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
