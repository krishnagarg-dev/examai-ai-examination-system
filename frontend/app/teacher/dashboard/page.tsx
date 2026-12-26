
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  Clock3,
  FileText,
  Plus,
  Users,
  BarChart3,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import TeacherLayout from "../../../components/teacher/TeacherLayout";

type Exam = {
  _id: string;
  title: string;
  code: string;
  subject?: string;
  startTime: string;
  endTime: string;
  duration?: number;
  totalMarks?: number;
  totalQuestions?: number;
  questions?: unknown[];
  status: string;
};

type Question = {
  _id: string;
};

type DashboardStats = {
  exams: number;
  scheduled: number;
  drafts: number;
  questions: number;
};

function getArray<T>(data: any, key: string): T[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getExamStatus(exam: Exam) {
  const now = Date.now();
  const start = new Date(exam.startTime).getTime();
  const end = new Date(exam.endTime).getTime();

  if (exam.status === "draft") return "Draft";
  if (exam.status === "completed" || end <= now) return "Completed";
  if (start <= now && end > now) return "Live";
  if (exam.status === "scheduled") return "Scheduled";

  return exam.status || "Unknown";
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TeacherDashboardPage() {
  const router = useRouter();

  const [userName, setUserName] = useState("Teacher");
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [exams, setExams] = useState<Exam[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    exams: 0,
    scheduled: 0,
    drafts: 0,
    questions: 0,
  });

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const [examResponse, questionResponse] = await Promise.all([
        fetch("/api/exams", {
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/questions", {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      if (!examResponse.ok || !questionResponse.ok) {
        throw new Error("Unable to load dashboard data.");
      }

      const [examData, questionData] = await Promise.all([
        examResponse.json(),
        questionResponse.json(),
      ]);

      const examList = getArray<Exam>(examData, "exams");
      const questionList = getArray<Question>(
        questionData,
        "questions",
      );

      const normalizedExams = examList.filter(
        (exam) => exam && exam._id,
      );

      const now = Date.now();

      const scheduled = normalizedExams.filter((exam) => {
        const start = new Date(exam.startTime).getTime();
        const end = new Date(exam.endTime).getTime();

        return (
          exam.status === "scheduled" &&
          start > now &&
          end > now
        );
      }).length;

      const drafts = normalizedExams.filter(
        (exam) => exam.status === "draft",
      ).length;

      setExams(normalizedExams);

      setStats({
        exams: normalizedExams.length,
        scheduled,
        drafts,
        questions: questionList.length,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard data.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        const response = await fetch("/api/auth/teacher-me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          router.replace("/teacher/login");
          return;
        }

        const data = await response.json();

        if (data.user?.role !== "teacher") {
          router.replace("/teacher/login");
          return;
        }

        if (!active) return;

        setUserName(data.user.name || "Teacher");
        setIsCheckingAuth(false);

        await loadDashboard();
      } catch {
        router.replace("/teacher/login");
      }
    };

    initialize();

    return () => {
      active = false;
    };
  }, [router, loadDashboard]);

  const upcomingExams = useMemo(() => {
    return exams
      .filter((exam) => getExamStatus(exam) === "Scheduled")
      .sort(
        (a, b) =>
          new Date(a.startTime).getTime() -
          new Date(b.startTime).getTime(),
      )
      .slice(0, 5);
  }, [exams]);

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#716bb0]/20 border-t-[#716bb0]" />
          <p className="mt-3 text-sm text-slate-500">
            Loading teacher portal...
          </p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "My Exams",
      value: stats.exams,
      note: `${stats.scheduled} scheduled · ${stats.drafts} drafts`,
      icon: ClipboardList,
    },
    {
      label: "Questions",
      value: stats.questions,
      note: "In your question bank",
      icon: BookOpen,
    },
    {
      label: "Students",
      value: "—",
      note: "Student statistics not connected",
      icon: Users,
    },
    {
      label: "Average Score",
      value: "—",
      note: "Published result data not connected",
      icon: BarChart3,
    },
  ];

  const quickActions = [
    {
      title: "Create Examination",
      description: "Create and schedule a new exam",
      href: "/teacher/create-exam",
      icon: Plus,
    },
    {
      title: "Question Bank",
      description: "Manage your examination questions",
      href: "/teacher/questions",
      icon: BookOpen,
    },
    {
      title: "View Results",
      description: "Review student examination results",
      href: "/teacher/results",
      icon: BarChart3,
    },
    {
      title: "Manage Students",
      description: "View and monitor assigned students",
      href: "/teacher/students",
      icon: Users,
    },
  ];

  return (
    <TeacherLayout
      title="Teacher Dashboard"
      subtitle="Overview of your examination activities"
      userName={userName}
    >
      {/* Welcome section */}
      <div className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#716bb0]">
            TEACHER DASHBOARD
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-800 sm:text-3xl">
            Welcome back, {userName}! 👋
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage examinations, questions, students and results.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/teacher/create-exam")}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#716bb0] px-5 text-sm font-semibold text-white transition hover:bg-[#625c9f]"
        >
          <Plus size={17} />
          Create New Exam
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 sm:flex-row sm:items-center">
          <span>{error}</span>

          <button
            type="button"
            onClick={loadDashboard}
            className="flex items-center gap-2 font-semibold"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  {item.label}
                </span>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-[#716bb0]">
                  <Icon size={19} />
                </div>
              </div>

              <h2 className="mt-4 text-3xl font-bold text-slate-800">
                {isLoading ? "..." : item.value}
              </h2>

              <p className="mt-2 text-xs text-slate-400">
                {item.note}
              </p>
            </div>
          );
        })}
      </div>

      {/* Main dashboard sections */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Upcoming examinations */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Upcoming Examinations
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Your scheduled examinations
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push("/teacher/exams")}
              className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[#716bb0] hover:underline"
            >
              View All
              <ArrowRight size={14} />
            </button>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-400">
              Loading examinations...
            </div>
          ) : upcomingExams.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-[#716bb0]">
                <CalendarDays size={22} />
              </div>

              <p className="mt-4 text-sm font-semibold text-slate-700">
                No upcoming examinations
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Scheduled future examinations will appear here.
              </p>

              <button
                type="button"
                onClick={() => router.push("/teacher/create-exam")}
                className="mt-4 text-sm font-semibold text-[#716bb0] hover:underline"
              >
                Create an examination
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingExams.map((exam) => (
                <div
                  key={exam._id}
                  className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50 sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[#716bb0]">
                      <FileText size={19} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-700">
                        {exam.title}
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        {exam.code} · {formatDate(exam.startTime)}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {formatTime(exam.startTime)}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-600">
                    Scheduled
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick actions */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-5">
            <h2 className="text-base font-bold text-slate-800">
              Quick Actions
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Common teacher actions
            </p>
          </div>

          <div className="space-y-3 p-4">
            {quickActions.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => router.push(item.href)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#716bb0]/40 hover:bg-violet-50/50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-[#716bb0] transition group-hover:bg-white">
                    <Icon size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-700">
                      {item.title}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {item.description}
                    </p>
                  </div>

                  <ArrowRight
                    size={15}
                    className="shrink-0 text-slate-300 transition group-hover:text-[#716bb0]"
                  />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent results */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              Recent Results
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Latest student performance
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/teacher/results")}
            className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[#716bb0] hover:underline"
          >
            View All
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="px-5 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
            <BarChart3 size={22} />
          </div>

          <p className="mt-4 text-sm font-semibold text-slate-600">
            No verified result data available
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Results will appear here once submissions are evaluated
            and published.
          </p>
        </div>
      </section>

      <div className="mt-8 pb-2 text-center text-xs text-slate-400">
        ExamAI · AI-Powered Examination System
      </div>
    </TeacherLayout>
  );
}
