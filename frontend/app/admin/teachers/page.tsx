
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Teacher = {
  id: string;
  name: string;
  email: string;
  status: string;
  createdAt?: string;
  exams?: number;
};

const navItems = [
  { icon: "⌂", label: "Dashboard", href: "/admin/dashboard" },
  { icon: "▣", label: "Exams", href: "/admin/exams" },
  { icon: "◉", label: "Students", href: "/admin/students" },
  { icon: "♧", label: "Teachers", href: "/admin/teachers" },
  { icon: "◉", label: "Live Proctoring", href: "/admin/live-proctoring" },
  { icon: "▥", label: "Results", href: "/admin/results" },
  { icon: "◇", label: "Analytics", href: "/admin/analytics" },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "T";
}

function normalizeTeacher(item: any): Teacher {
  return {
    id: String(item.id || item._id || ""),
    name: item.name || item.fullName || "Unnamed Teacher",
    email: item.email || "—",
    status: String(item.status || "active").toLowerCase(),
    createdAt: item.createdAt,
    exams: Number(item.exams ?? item.totalExams ?? 0),
  };
}

export default function TeachersPage() {
  const router = useRouter();

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("rememberMe");
    router.push("/admin/login");
  };

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/users/admin/teachers", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const payload = await response.json().catch(() => null);

      if (response.status === 401 || response.status === 403) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          payload?.message || `Unable to load teachers (${response.status})`
        );
      }

      const rows = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.teachers)
          ? payload.teachers
          : Array.isArray(payload?.data)
            ? payload.data
            : [];

      setTeachers(rows.map(normalizeTeacher));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load teachers."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadTeachers();
  }, [loadTeachers]);

  const filteredTeachers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return teachers.filter((teacher) => {
      const matchesSearch =
        !query ||
        teacher.name.toLowerCase().includes(query) ||
        teacher.email.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All Statuses" ||
        teacher.status === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [teachers, search, statusFilter]);

  const activeCount = teachers.filter(
    (teacher) => teacher.status === "active"
  ).length;

  const inactiveCount = teachers.filter(
    (teacher) => teacher.status === "inactive"
  ).length;

  const totalExams = teachers.reduce(
    (sum, teacher) => sum + (teacher.exams || 0),
    0
  );

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">

        {/* Admin Sidebar */}
        <aside className="sticky top-0 flex h-screen w-[250px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-[17px] py-[24px]">
          <div className="flex items-center gap-3 border-b border-[#eef0f4] pb-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#5f97a8] text-xl text-white">
              ✦
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#34465a]">ExamAI</h2>
              <span className="text-[10px] text-[#8b94a3]">
                AI Examination System
              </span>
            </div>
          </div>

          <p className="mb-3 mt-8 px-3 text-[11px] font-bold tracking-widest text-[#8c95a4]">
            MAIN MENU
          </p>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const active = item.href === "/admin/teachers";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-4 rounded-xl px-4 py-3.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#eaf2f4] text-[#456d7b]"
                      : "text-[#718093] hover:bg-[#f4f6f9]"
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto">
            <p className="mb-3 px-3 text-[11px] font-bold tracking-widest text-[#8c95a4]">
              OTHER
            </p>

            <Link
              href="/admin/profile"
              className="mb-2 flex items-center gap-4 rounded-xl px-4 py-3.5 text-sm text-[#718093] hover:bg-[#f4f6f9]"
            >
              ◌ Profile
            </Link>

            <Link
              href="/admin/settings"
              className="mb-2 flex items-center gap-4 rounded-xl px-4 py-3.5 text-sm text-[#718093] hover:bg-[#f4f6f9]"
            >
              ⚙ Settings
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-sm text-[#d66b75] hover:bg-[#fff4f5]"
            >
              ↪ Logout
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <section className="min-w-0 flex-1 px-7 pb-10 pt-7 lg:px-9">

          {/* Page Header */}
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#568090]">
                People Management
              </p>
              <h1 className="font-serif text-3xl font-bold text-[#24354a] md:text-4xl">
                Teachers
              </h1>
              <p className="mt-2 text-sm text-[#718096]">
                Manage and monitor registered teachers in ExamAI.
              </p>
            </div>

            <button
              type="button"
              onClick={loadTeachers}
              disabled={loading}
              className="rounded-xl border border-[#c9dce1] bg-white px-5 py-3 text-sm font-semibold text-[#568090] transition hover:bg-[#eef7f8] disabled:opacity-50"
            >
              ↻ Refresh
            </button>
          </div>

          {/* Statistics */}
          <section className="mb-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

            <div className="rounded-[24px] border border-[#d7d5ec] bg-[#dfe0f2] p-6">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 text-lg text-[#5f71a7]">
                  ♧
                </div>
                <span className="rounded-full bg-white/60 px-3 py-1 text-xs font-semibold text-[#5f71a7]">
                  Total
                </span>
              </div>
              <h2 className="text-3xl font-bold text-[#24354a]">
                {loading ? "—" : teachers.length}
              </h2>
              <p className="mt-1 text-sm text-[#607084]">Total Teachers</p>
              <p className="mt-4 text-xs text-[#7a8798]">Registered accounts</p>
            </div>

            <div className="rounded-[24px] border border-[#bcdde3] bg-[#d8eef2] p-6">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 text-lg text-[#4b8fa0]">
                  ✓
                </div>
                <span className="rounded-full bg-white/60 px-3 py-1 text-xs font-semibold text-[#4b8fa0]">
                  Active
                </span>
              </div>
              <h2 className="text-3xl font-bold text-[#24354a]">
                {loading ? "—" : activeCount}
              </h2>
              <p className="mt-1 text-sm text-[#607084]">Active Teachers</p>
              <p className="mt-4 text-xs text-[#7a8798]">Available accounts</p>
            </div>

            <div className="rounded-[24px] border border-[#f1dfaa] bg-[#fff3cb] p-6">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 text-lg text-[#d89a27]">
                  ◷
                </div>
                <span className="rounded-full bg-white/60 px-3 py-1 text-xs font-semibold text-[#c58b20]">
                  Inactive
                </span>
              </div>
              <h2 className="text-3xl font-bold text-[#24354a]">
                {loading ? "—" : inactiveCount}
              </h2>
              <p className="mt-1 text-sm text-[#607084]">Inactive Teachers</p>
              <p className="mt-4 text-xs text-[#7a8798]">Disabled accounts</p>
            </div>

            <div className="rounded-[24px] border border-[#e5d9ee] bg-[#eee4f5] p-6">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 text-lg text-[#9270a9]">
                  ▣
                </div>
                <span className="rounded-full bg-white/60 px-3 py-1 text-xs font-semibold text-[#9270a9]">
                  Activity
                </span>
              </div>
              <h2 className="text-3xl font-bold text-[#24354a]">
                {loading ? "—" : totalExams}
              </h2>
              <p className="mt-1 text-sm text-[#607084]">Created Exams</p>
              <p className="mt-4 text-xs text-[#7a8798]">Across all teachers</p>
            </div>
          </section>

          {/* Teacher Directory */}
          <section className="rounded-[28px] border border-[#e2e7ee] bg-white p-5 shadow-[0_8px_30px_rgba(50,70,90,0.04)] md:p-7">

            <div className="mb-7 flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#24354a]">
                  All Teachers
                </h2>
                <p className="mt-1 text-sm text-[#8491a1]">
                  View teacher accounts and their examination activity.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex min-w-[230px] items-center rounded-xl border border-[#dfe5ec] bg-[#fafbfc] px-4 py-3">
                  <span className="mr-2 text-[#8c99a8]">⌕</span>
                  <input
                    type="text"
                    placeholder="Search teachers..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="w-full bg-transparent text-sm text-[#24354a] outline-none placeholder:text-[#9ba6b4]"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="rounded-xl border border-[#dfe5ec] bg-white px-4 py-3 text-sm text-[#59697a] outline-none"
                >
                  <option>All Statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-[#8491a1]">
                Loading teachers...
              </div>
            ) : error ? (
              <div className="py-16 text-center">
                <p className="text-sm font-semibold text-rose-600">{error}</p>
                <button
                  type="button"
                  onClick={loadTeachers}
                  className="mt-4 rounded-xl bg-[#58a4b7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#478fa2]"
                >
                  Retry
                </button>
              </div>
            ) : filteredTeachers.length === 0 ? (
              <div className="py-16 text-center">
                <div className="mb-3 text-4xl text-[#a6b5c2]">♧</div>
                <p className="text-lg font-semibold text-[#4c5c6c]">
                  No teachers found
                </p>
                <p className="mt-2 text-sm text-[#8b97a5]">
                  {teachers.length === 0
                    ? "No teacher accounts are currently registered."
                    : "Try changing your search or status filter."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-0">
                  <thead>
                    <tr className="bg-[#f8fafc] text-left">
                      <th className="rounded-l-xl px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">
                        Teacher
                      </th>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">
                        Email
                      </th>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">
                        Exams
                      </th>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#7b8998]">
                        Status
                      </th>
                      <th className="rounded-r-xl px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-[#7b8998]">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredTeachers.map((teacher) => (
                      <tr
                        key={teacher.id}
                        className="transition hover:bg-[#fafcff]"
                      >
                        <td className="border-b border-[#edf0f4] px-5 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e4eff2] text-sm font-bold text-[#568090]">
                              {initials(teacher.name)}
                            </div>
                            <span className="font-semibold text-[#2d3d50]">
                              {teacher.name}
                            </span>
                          </div>
                        </td>

                        <td className="border-b border-[#edf0f4] px-5 py-5 text-sm text-[#687789]">
                          {teacher.email}
                        </td>

                        <td className="border-b border-[#edf0f4] px-5 py-5 text-sm font-semibold text-[#39495b]">
                          {teacher.exams ?? 0}
                        </td>

                        <td className="border-b border-[#edf0f4] px-5 py-5">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${
                              teacher.status === "active"
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {teacher.status === "active" ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="border-b border-[#edf0f4] px-5 py-5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedTeacher(teacher)}
                            className="rounded-lg px-3 py-2 text-sm font-medium text-[#4b8fa0] transition hover:bg-[#eef8fa]"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </section>
      </div>

      {/* Teacher Details Modal */}
      {selectedTeacher && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedTeacher(null);
            }
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#568090]">
                  Teacher Details
                </p>
                <h2 className="mt-2 text-xl font-bold text-[#24354a]">
                  {selectedTeacher.name}
                </h2>
                <p className="mt-1 text-sm text-[#8491a1]">
                  {selectedTeacher.email}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100"
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-400">Account Status</p>
                <p className="mt-1 font-medium capitalize text-slate-700">
                  {selectedTeacher.status}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Created Exams</p>
                <p className="mt-1 font-medium text-slate-700">
                  {selectedTeacher.exams ?? 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Joined</p>
                <p className="mt-1 font-medium text-slate-700">
                  {selectedTeacher.createdAt
                    ? new Date(selectedTeacher.createdAt).toLocaleDateString("en-IN")
                    : "Not available"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Role</p>
                <p className="mt-1 font-medium text-slate-700">Teacher</p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="rounded-xl bg-[#58a4b7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#478fa2]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
