
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Clock3,
  Edit3,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import TeacherLayout from "../../../components/teacher/TeacherLayout";

type Exam = {
  id: string;
  title: string;
  code: string;
  subject: string;
  department: string;
  semester: string;
  startTime: string;
  endTime: string;
  duration: number;
  totalMarks: number;
  totalQuestions: number;
  status: string;
  questions: any[];
  resultsPublished: boolean;
};

function getStatus(exam: Exam) {
  if (exam.status === "draft") return "Draft";
  if (exam.status === "completed") return "Completed";

  const now = Date.now();
  const start = new Date(exam.startTime).getTime();
  const end = new Date(exam.endTime).getTime();

  if (Number.isFinite(start) && Number.isFinite(end)) {
    if (now >= start && now <= end) return "Live";
    if (now > end) return "Completed";
  }

  return "Upcoming";
}

const statusClass = (status: string) => {
  switch (status) {
    case "Live":
      return "bg-green-50 text-green-700";
    case "Upcoming":
      return "bg-violet-50 text-violet-700";
    case "Draft":
      return "bg-amber-50 text-amber-700";
    case "Completed":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-gray-100 text-gray-600";
  }
};

export default function TeacherExams() {
  const router = useRouter();

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [deletingId, setDeletingId] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const fetchExams = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/exams", {
        cache: "no-store",
        credentials: "same-origin",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load examinations");
      }

      const list = Array.isArray(data) ? data : data.exams || [];

      setExams(
        list.map((exam: any) => ({
          id: exam._id,
          title: exam.title || "Untitled Exam",
          code: exam.code || "N/A",
          subject: exam.subject || "",
          department: exam.department || "",
          semester: exam.semester || "",
          startTime: exam.startTime || "",
          endTime: exam.endTime || "",
          duration: Number(exam.duration) || 0,
          totalMarks: Number(exam.totalMarks) || 0,
          totalQuestions: Array.isArray(exam.questions)
            ? exam.questions.length
            : Number(exam.totalQuestions) || 0,
          status: exam.status || "draft",
          questions: exam.questions || [],
          resultsPublished: Boolean(exam.resultsPublished),
        })),
      );
    } catch (err: any) {
      setError(err.message || "Unable to load examinations");
      setExams([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const filteredExams = useMemo(() => {
    return exams.filter((exam) => {
      const status = getStatus(exam);
      const term = search.toLowerCase();

      const matchesSearch =
        exam.title.toLowerCase().includes(term) ||
        exam.code.toLowerCase().includes(term) ||
        exam.subject.toLowerCase().includes(term);

      const matchesStatus =
        selectedStatus === "All" || status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [exams, search, selectedStatus]);

  const counts = useMemo(() => {
    const statuses = exams.map(getStatus);

    return {
      total: exams.length,
      drafts: statuses.filter((s) => s === "Draft").length,
      upcoming: statuses.filter((s) => s === "Upcoming").length,
      live: statuses.filter((s) => s === "Live").length,
      completed: statuses.filter((s) => s === "Completed").length,
    };
  }, [exams]);

  const handleDelete = async (exam: Exam) => {
    const confirmed = window.confirm(
      `Delete draft "${exam.title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(exam.id);

    try {
      const response = await fetch(`/api/exams/${exam.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete draft");
      }

      setExams((current) =>
        current.filter((item) => item.id !== exam.id),
      );

      if (selectedExam?.id === exam.id) {
        setSelectedExam(null);
      }
    } catch (err: any) {
      window.alert(err.message || "Unable to delete examination");
    } finally {
      setDeletingId("");
    }
  };

  const formatDate = (value: string) => {
    if (!value) return "Not scheduled";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Invalid date";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (value: string) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const statCards = [
    { label: "Total Exams", value: counts.total, icon: ClipboardList },
    { label: "Drafts", value: counts.drafts, icon: Edit3 },
    { label: "Upcoming", value: counts.upcoming, icon: CalendarDays },
    { label: "Live", value: counts.live, icon: Clock3 },
    { label: "Completed", value: counts.completed, icon: FileText },
  ];

  return (
    <TeacherLayout
      title="My Examinations"
      subtitle="Create, manage and monitor your examinations"
    >
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#716bb0]">
            EXAMINATION MANAGEMENT
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-800 sm:text-3xl">
            My Examinations
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage and monitor all your examinations from one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              fetchExams();
            }}
            disabled={refreshing}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <Link
            href="/teacher/create-exam"
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#716bb0] px-5 text-sm font-semibold text-white transition hover:bg-[#625c9f]"
          >
            <Plus size={17} />
            Create New Exam
          </Link>
        </div>
      </div>

      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-[#716bb0]">
                <Icon size={19} />
              </div>

              <h2 className="mt-4 text-2xl font-bold text-slate-800">
                {item.value}
              </h2>

              <p className="mt-1 text-xs font-medium text-slate-500">
                {item.label}
              </p>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              All Examinations
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search and manage your examination records.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 sm:w-[250px]">
              <Search size={17} className="shrink-0 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search exams..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="relative">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-10 text-sm font-medium text-slate-600 outline-none sm:w-auto"
              >
                <option value="All">All Status</option>
                <option value="Draft">Draft</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Live">Live</option>
                <option value="Completed">Completed</option>
              </select>

              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-3.5 text-slate-400"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {loading ? (
            <div className="py-14 text-center text-sm text-slate-400">
              Loading examinations...
            </div>
          ) : error ? (
            <div className="rounded-xl bg-red-50 p-5 text-center text-sm text-red-600">
              {error}
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  fetchExams();
                }}
                className="ml-2 font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {filteredExams.map((exam) => {
                const status = getStatus(exam);

                return (
                  <div
                    key={exam.id}
                    className="flex flex-col justify-between gap-5 rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50 sm:p-5 2xl:flex-row 2xl:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[#716bb0]">
                        <FileText size={20} />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-800">
                            {exam.title}
                          </h3>

                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${statusClass(status)}`}
                          >
                            {status}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-400">
                          {exam.code}
                          {exam.subject ? ` · ${exam.subject}` : ""}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <CalendarDays size={13} />
                            {formatDate(exam.startTime)}
                          </span>

                          <span className="flex items-center gap-1">
                            <Clock3 size={13} />
                            {formatTime(exam.startTime)}
                          </span>

                          <span className="flex items-center gap-1">
                            <Clock3 size={13} />
                            {exam.duration} min
                          </span>

                          <span className="flex items-center gap-1">
                            <FileText size={13} />
                            {exam.totalQuestions} Questions
                          </span>

                          <span className="flex items-center gap-1">
                            <ClipboardList size={13} />
                            {exam.totalMarks} Marks
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedExam(exam)}
                        className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                      >
                        <Eye size={15} />
                        View
                      </button>

                      {status === "Draft" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/teacher/create-exam?edit=${encodeURIComponent(exam.id)}`,
                              )
                            }
                            className="flex h-9 items-center gap-2 rounded-lg bg-violet-50 px-3 text-xs font-semibold text-[#716bb0] transition hover:bg-violet-100"
                          >
                            <Edit3 size={15} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(exam)}
                            disabled={deletingId === exam.id}
                            className="flex h-9 items-center gap-2 rounded-lg bg-red-50 px-3 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                            {deletingId === exam.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredExams.length === 0 && (
                <div className="py-14 text-center">
                  <Search
                    size={28}
                    className="mx-auto text-slate-300"
                  />

                  <h3 className="mt-3 text-sm font-semibold text-slate-700">
                    No examinations found
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Try another search or create a new examination.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {selectedExam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          onClick={() => setSelectedExam(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {selectedExam.title}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {selectedExam.code}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedExam(null)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                aria-label="Close exam details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ["Status", getStatus(selectedExam)],
                ["Subject", selectedExam.subject || "—"],
                ["Department", selectedExam.department || "—"],
                ["Semester", selectedExam.semester || "—"],
                ["Date", formatDate(selectedExam.startTime)],
                ["Start time", formatTime(selectedExam.startTime)],
                ["Duration", `${selectedExam.duration} minutes`],
                ["Questions", String(selectedExam.totalQuestions)],
                ["Total marks", String(selectedExam.totalMarks)],
                [
                  "Results",
                  selectedExam.resultsPublished
                    ? "Published"
                    : "Not published",
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl bg-slate-50 p-3"
                >
                  <p className="text-[11px] text-slate-400">{label}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {getStatus(selectedExam) === "Draft" && (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/teacher/create-exam?edit=${encodeURIComponent(selectedExam.id)}`,
                  )
                }
                className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#716bb0] text-sm font-semibold text-white transition hover:bg-[#625c9f]"
              >
                <Edit3 size={16} />
                Continue Editing Draft
              </button>
            )}
          </div>
        </div>
      )}
    </TeacherLayout>
  );
}
