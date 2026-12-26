"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type ExamStatus = "Active" | "Scheduled" | "Completed" | "Draft";

type Exam = {
  _id?: string;
  id?: string | number;
  title?: string;
  name?: string;
  code?: string;
  subject?: string;
  startTime?: string;
  endTime?: string;
  date?: string;
  time?: string;
  duration?: number | string;
  status?: string;
  totalStudents?: number;
  registeredStudents?: number;
  students?: number;
  enrolledStudents?: number;
  description?: string;
  totalMarks?: number;
  passingMarks?: number;
};

const statusStyles: Record<ExamStatus, string> = {
  Active: "bg-emerald-50 text-emerald-600",
  Scheduled: "bg-cyan-50 text-cyan-600",
  Completed: "bg-violet-50 text-violet-600",
  Draft: "bg-slate-100 text-slate-500",
};

const examIconStyles = [
  "bg-cyan-50 text-cyan-700 border-cyan-200",
  "bg-emerald-50 text-emerald-700 border-emerald-200",
  "bg-violet-50 text-violet-700 border-violet-200",
  "bg-amber-50 text-amber-700 border-amber-200",
];

function getExamTitle(exam: Exam) {
  return exam.title || exam.name || exam.subject || "Untitled Examination";
}

function getExamCode(exam: Exam) {
  return exam.code || exam.subject || "EXAM";
}

function getExamStart(exam: Exam): Date | null {
  const value = exam.startTime || exam.date;
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getExamStatus(exam: Exam): ExamStatus {
  const rawStatus = String(exam.status || "").toLowerCase();

  if (["draft", "unpublished"].includes(rawStatus)) return "Draft";
  if (["completed", "finished", "ended", "submitted"].includes(rawStatus)) {
    return "Completed";
  }
  if (["live", "active", "ongoing", "in_progress"].includes(rawStatus)) {
    return "Active";
  }

  const now = new Date();
  const start = getExamStart(exam);
  const end = exam.endTime ? new Date(exam.endTime) : null;

  if (end && !Number.isNaN(end.getTime()) && now > end) return "Completed";
  if (start && now >= start && (!end || Number.isNaN(end.getTime()) || now <= end)) {
    return "Active";
  }

  return "Scheduled";
}

function formatDate(exam: Exam) {
  const date = getExamStart(exam);
  if (!date) return "Schedule unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(exam: Exam) {
  if (exam.time) return exam.time;
  const date = getExamStart(exam);
  if (!date) return "Time unavailable";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDuration(exam: Exam) {
  if (typeof exam.duration === "string" && exam.duration.trim()) {
    return exam.duration;
  }
  if (typeof exam.duration === "number" && exam.duration > 0) {
    return `${exam.duration} minutes`;
  }
  if (exam.startTime && exam.endTime) {
    const start = new Date(exam.startTime).getTime();
    const end = new Date(exam.endTime).getTime();
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
      const minutes = Math.round((end - start) / 60000);
      const hours = Math.floor(minutes / 60);
      const remainder = minutes % 60;
      return [hours ? `${hours} Hour${hours === 1 ? "" : "s"}` : "", remainder ? `${remainder} Min` : ""]
        .filter(Boolean)
        .join(" ") || "—";
    }
  }
  return "—";
}

function getStudentCount(exam: Exam) {
  return exam.totalStudents ?? exam.registeredStudents ?? exam.enrolledStudents ?? exam.students ?? null;
}

export default function ExamsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All Exams");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("rememberMe");
    router.push("/admin/login");
  };

  useEffect(() => {
    let cancelled = false;

    const fetchExams = async () => {
      try {
        setIsLoading(true);
        setError("");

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
          throw new Error("Unable to load examinations.");
        }

        const data = await response.json();
        const list: Exam[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data?.exams)
              ? data.exams
              : Array.isArray(data?.items)
                ? data.items
                : [];

        if (!cancelled) setExams(list);
      } catch (err) {
        console.error("Admin exams fetch error:", err);
        if (!cancelled) setError("Unable to load examinations. Please try again.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchExams();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const examStats = useMemo(() => {
    const statuses = exams.map(getExamStatus);
    const now = new Date();
    const nextThirtyDays = new Date(now);
    nextThirtyDays.setDate(now.getDate() + 30);

    const upcomingNext30Days = exams.filter((exam) => {
      if (getExamStatus(exam) !== "Scheduled") return false;
      const start = getExamStart(exam);
      return !!start && start >= now && start <= nextThirtyDays;
    }).length;

    return {
      total: exams.length,
      upcoming: upcomingNext30Days,
      active: statuses.filter((status) => status === "Active").length,
      completed: statuses.filter((status) => status === "Completed").length,
    };
  }, [exams]);

  const filteredExams = useMemo(() => {
    const query = search.trim().toLowerCase();

    return exams.filter((exam) => {
      const title = getExamTitle(exam).toLowerCase();
      const code = getExamCode(exam).toLowerCase();
      const matchesSearch = !query || title.includes(query) || code.includes(query);
      const status = getExamStatus(exam);
      const matchesFilter =
        filter === "All Exams" ||
        (filter === "Scheduled" && status === "Scheduled") ||
        status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [exams, search, filter]);



  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">
        {/* SAME ADMIN SIDEBAR AS DASHBOARD */}
        <aside className="sticky top-0 flex h-screen w-[280px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-[17px] py-[30px]">
          <div className="flex items-center gap-[14px] border-b border-[#eef0f4] pb-[30px]">
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[15px] bg-[#63a8b9] text-[22px] text-white shadow-[0_8px_20px_rgba(99,168,185,0.25)]">
              ✦
            </div>
            <div>
              <h2 className="text-[20px] font-bold tracking-[0.2px] text-[#263446]">ExamAI</h2>
              <span className="mt-[2px] block text-[10px] text-[#8b94a3]">AI Examination System</span>
            </div>
          </div>

          <div className="mt-[30px] px-[12px] text-[11px] font-bold tracking-[1.3px] text-[#8c95a4]">MAIN MENU</div>
          <nav className="mt-[14px] space-y-[8px]">
            {[
              { icon: "⌂", label: "Dashboard", href: "/admin/dashboard" },
              { icon: "▣", label: "Exams", href: "/admin/exams" },
              { icon: "◉", label: "Students", href: "/admin/students" },
              { icon: "♧", label: "Teachers", href: "/admin/teachers" },
              { icon: "◉", label: "Live Proctoring", href: "/admin/live-proctoring" },
              { icon: "▥", label: "Results", href: "/admin/results" },
              { icon: "◇", label: "Analytics", href: "/admin/analytics" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`relative flex w-full items-center gap-[17px] rounded-[14px] px-[18px] py-[16px] text-left text-[14px] font-medium transition-all duration-200 ${
                  item.label === "Exams"
                    ? "bg-[#63a8b9] text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)]"
                    : "text-[#687384] hover:bg-[#f4f6f9]"
                }`}
              >
                <span className="text-[18px]">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="mt-auto">
            <div className="mb-[14px] px-[12px] text-[11px] font-bold tracking-[1.3px] text-[#8c95a4]">OTHER</div>
            <div className="space-y-[8px]">
              <Link href="/admin/profile" className="flex w-full items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#667386] transition hover:bg-[#f6f8fb]">
                <span className="w-[14px] text-center">◌</span>Profile
              </Link>
              <Link href="/admin/settings" className="flex w-full items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#667386] transition hover:bg-[#f6f8fb]">
                <span className="w-[14px] text-center">⚙</span>Settings
              </Link>
              <button type="button" onClick={handleLogout} className="flex w-full items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#d66b75] transition hover:bg-[#fff4f5]">
                <span className="w-[14px] text-center">↪</span>Logout
              </button>
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-7 pb-10 pt-7 lg:px-9">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#568090]">
            Examination Management
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#24354a] md:text-4xl">
            Exams
          </h1>
          <p className="mt-2 text-sm text-[#718096]">
            Create, manage and monitor all examinations from one place.
          </p>
        </div>


      </div>

      {/* Stats */}
      <section className="mb-7 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[24px] border border-[#d7d5ec] bg-[#dfe0f2] p-6 shadow-sm">
          <div className="mb-5 flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 text-lg text-[#5f71a7]">▣</div>
            <span className="rounded-full bg-white/50 px-3 py-1 text-xs font-semibold text-[#5f71a7]">Total</span>
          </div>
          <h2 className="text-3xl font-bold text-[#24354a]">{isLoading ? "—" : examStats.total}</h2>
          <p className="mt-1 text-sm text-[#607084]">Total Exams</p>
          <p className="mt-4 text-xs text-[#7a8798]">Across all semesters</p>
        </div>

        <div className="rounded-[24px] border border-[#f1dfaa] bg-[#fff3cb] p-6 shadow-sm">
          <div className="mb-5 flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 text-lg text-[#d89a27]">◉</div>
            <span className="rounded-full bg-white/50 px-3 py-1 text-xs font-semibold text-[#c58b20]">Upcoming</span>
          </div>
          <h2 className="text-3xl font-bold text-[#24354a]">{isLoading ? "—" : examStats.upcoming}</h2>
          <p className="mt-1 text-sm text-[#607084]">Scheduled Exams</p>
          <p className="mt-4 text-xs text-[#7a8798]">Next 30 days</p>
        </div>

        <div className="rounded-[24px] border border-[#bcdde3] bg-[#d8eef2] p-6 shadow-sm">
          <div className="mb-5 flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 text-lg text-[#4b8fa0]">◉</div>
            <span className="rounded-full bg-white/50 px-3 py-1 text-xs font-semibold text-[#4b8fa0]">● Live</span>
          </div>
          <h2 className="text-3xl font-bold text-[#24354a]">{isLoading ? "—" : examStats.active}</h2>
          <p className="mt-1 text-sm text-[#607084]">Active Exams</p>
          <p className="mt-4 text-xs text-[#7a8798]">Currently running</p>
        </div>

        <div className="rounded-[24px] border border-[#e5e7eb] bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f2f4f7] text-lg text-[#8a6dba]">✓</div>
            <span className="rounded-full bg-[#f3f0fa] px-3 py-1 text-xs font-semibold text-[#8a6dba]">Finished</span>
          </div>
          <h2 className="text-3xl font-bold text-[#24354a]">{isLoading ? "—" : examStats.completed}</h2>
          <p className="mt-1 text-sm text-[#607084]">Completed Exams</p>
          <p className="mt-4 text-xs text-[#7a8798]">Results available</p>
        </div>
      </section>

      {/* Exam Management */}
      <section className="rounded-[28px] border border-[#e2e7ee] bg-white p-5 shadow-[0_8px_30px_rgba(50,70,90,0.04)] md:p-7">
        <div className="mb-7 flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#24354a]">All Examinations</h2>
            <p className="mt-1 text-sm text-[#8491a1]">
              Manage your examination schedule and activities.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex min-w-[230px] items-center rounded-xl border border-[#dfe5ec] bg-[#fafbfc] px-4 py-3">
              <span className="mr-2 text-[#8c99a8]">⌕</span>
              <input
                type="text"
                placeholder="Search examinations..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full bg-transparent text-sm text-[#24354a] outline-none placeholder:text-[#9ba6b4]"
              />
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-xl border border-[#dfe5ec] bg-white px-4 py-3 text-sm text-[#59697a] outline-none"
            >
              <option>All Exams</option>
              <option>Active</option>
              <option>Scheduled</option>
              <option>Completed</option>
              <option>Draft</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-sm text-[#8491a1]">Loading examinations...</div>
        ) : error ? (
          <div className="py-16 text-center">
            <p className="text-sm font-semibold text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-[#58a4b7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#478fa2]"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-separate border-spacing-0">
                <thead>
                  <tr className="bg-[#f8fafc] text-left">
                    <th className="rounded-l-xl px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">Examination</th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">Schedule</th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">Duration</th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">Students</th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">Status</th>
                    <th className="rounded-r-xl px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-[#7b8998]">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExams.map((exam, index) => {
                    const status = getExamStatus(exam);
                    const students = getStudentCount(exam);
                    const id = exam._id || exam.id || `${getExamCode(exam)}-${index}`;

                    return (
                      <tr key={id} className="border-b border-[#edf0f4] transition hover:bg-[#fafcff]">
                        <td className="border-b border-[#edf0f4] px-5 py-5">
                          <div className="flex items-center gap-4">
                            <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${examIconStyles[index % examIconStyles.length]}`}>▣</div>
                            <div>
                              <p className="font-semibold text-[#2d3d50]">{getExamTitle(exam)}</p>
                              <p className="mt-1 text-xs text-[#8a96a5]">{getExamCode(exam)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="border-b border-[#edf0f4] px-5 py-5">
                          <p className="text-sm font-medium text-[#536273]">{formatDate(exam)}</p>
                          <p className="mt-1 text-xs text-[#8a96a5]">{formatTime(exam)}</p>
                        </td>
                        <td className="border-b border-[#edf0f4] px-5 py-5 text-sm text-[#5f6e7d]">{formatDuration(exam)}</td>
                        <td className="border-b border-[#edf0f4] px-5 py-5">
                          <span className="font-semibold text-[#39495b]">{students ?? "—"}</span>
                          <span className="text-sm text-[#8a96a5]"> students</span>
                        </td>
                        <td className="border-b border-[#edf0f4] px-5 py-5">
                          <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[status]}`}>{status}</span>
                        </td>
                        <td className="border-b border-[#edf0f4] px-5 py-5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedExam(exam)}
                            className="rounded-lg px-3 py-2 text-sm font-medium text-[#4b8fa0] transition hover:bg-[#eef8fa]"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Cards */}
            <div className="space-y-4 lg:hidden">
              {filteredExams.map((exam, index) => {
                const status = getExamStatus(exam);
                const students = getStudentCount(exam);
                const id = exam._id || exam.id || `${getExamCode(exam)}-${index}`;

                return (
                  <div key={id} className="rounded-2xl border border-[#e6ebf0] p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex gap-3">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${examIconStyles[index % examIconStyles.length]}`}>▣</div>
                        <div>
                          <h3 className="font-semibold text-[#2d3d50]">{getExamTitle(exam)}</h3>
                          <p className="mt-1 text-xs text-[#8a96a5]">{getExamCode(exam)}</p>
                        </div>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}>{status}</span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#edf0f4] pt-4 text-sm">
                      <div>
                        <p className="text-xs text-[#9aa4b1]">Schedule</p>
                        <p className="mt-1 font-medium text-[#4e5e70]">{formatDate(exam)}</p>
                        <p className="text-xs text-[#8a96a5]">{formatTime(exam)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#9aa4b1]">Students</p>
                        <p className="mt-1 font-semibold text-[#4e5e70]">{students ?? "—"}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex justify-end gap-2 border-t border-[#edf0f4] pt-3">
                      <button type="button" onClick={() => setSelectedExam(exam)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#4b8fa0] hover:bg-[#eef8fa]">View</button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredExams.length === 0 && (
              <div className="py-16 text-center">
                <p className="text-lg font-semibold text-[#4c5c6c]">No examinations found</p>
                <p className="mt-2 text-sm text-[#8b97a5]">Try changing your search or filter.</p>
              </div>
            )}
          </>
        )}
      </section>

      {/* Exam details modal */}
      {selectedExam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedExam(null);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#568090]">Examination Details</p>
                <h2 className="mt-2 text-xl font-bold text-[#24354a]">{getExamTitle(selectedExam)}</h2>
                <p className="mt-1 text-sm text-[#8491a1]">{getExamCode(selectedExam)}</p>
              </div>
              <button type="button" onClick={() => setSelectedExam(null)} className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100" aria-label="Close details">×</button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-xs text-slate-400">Date</p><p className="mt-1 font-medium text-slate-700">{formatDate(selectedExam)}</p></div>
              <div><p className="text-xs text-slate-400">Time</p><p className="mt-1 font-medium text-slate-700">{formatTime(selectedExam)}</p></div>
              <div><p className="text-xs text-slate-400">Duration</p><p className="mt-1 font-medium text-slate-700">{formatDuration(selectedExam)}</p></div>
              <div><p className="text-xs text-slate-400">Students</p><p className="mt-1 font-medium text-slate-700">{getStudentCount(selectedExam) ?? "Not available"}</p></div>
              <div><p className="text-xs text-slate-400">Status</p><p className="mt-1 font-medium text-slate-700">{getExamStatus(selectedExam)}</p></div>
              <div><p className="text-xs text-slate-400">Total Marks</p><p className="mt-1 font-medium text-slate-700">{selectedExam.totalMarks ?? "Not available"}</p></div>
            </div>
            {selectedExam.description && <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{selectedExam.description}</p>}
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setSelectedExam(null)} className="rounded-xl bg-[#58a4b7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#478fa2]">Close</button>
            </div>
          </div>
        </div>
      )}
        </section>
      </div>
    </main>
  );
}
