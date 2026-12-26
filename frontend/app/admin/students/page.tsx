"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Download,
  Eye,
  Filter,
  GraduationCap,
  Mail,
  Plus,
  Search,
  Users,
  X,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

type ApiStudent = {
  id: string;
  name: string;
  email: string;
  rollNo?: string | null;
  course?: string | null;
  status?: string | null;
  exams?: number;
  createdAt?: string | null;
};

type Student = {
  id: string;
  initials: string;
  name: string;
  rollNo: string;
  email: string;
  course: string;
  semester: string;
  status: "Active" | "Inactive" | "Unknown";
  exams: number;
  createdAt: string | null;
};

const avatarClasses = [
  "bg-[#e8e7f6] text-[#67659d]",
  "bg-[#fff2d4] text-[#bd8b28]",
  "bg-[#dff0f3] text-[#4e91a0]",
  "bg-[#f1e5f7] text-[#9561ad]",
  "bg-[#e8eef7] text-[#5d7ea5]",
  "bg-[#e3f1e9] text-[#4d9271]",
];

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase() || "ST";
}

function normalizeStudent(student: ApiStudent): Student {
  const status = String(student.status ?? "active").toLowerCase();
  return {
    id: student.id,
    initials: getInitials(student.name ?? ""),
    name: student.name ?? "Unnamed student",
    rollNo: student.rollNo || "Not assigned",
    email: student.email ?? "No email",
    course: student.course || "Not assigned",
    // The current UsersService response does not expose semester.
    semester: "Not assigned",
    status: status === "active" ? "Active" : status === "inactive" || status === "disabled" ? "Inactive" : "Unknown",
    exams: Number.isFinite(Number(student.exams)) ? Number(student.exams) : 0,
    createdAt: student.createdAt ?? null,
  };
}

function StatCard({
  icon,
  value,
  label,
  subtext,
  badge,
  cardClass,
  iconClass,
  badgeClass,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  subtext: string;
  badge: string;
  cardClass: string;
  iconClass: string;
  badgeClass: string;
}) {
  return (
    <div className={`min-h-[176px] rounded-[24px] border border-white/50 p-5 shadow-[0_10px_25px_rgba(70,85,110,0.06)] ${cardClass}`}>
      <div className="flex items-start justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-white/50 ${iconClass}`}>
          {icon}
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}>{badge}</span>
      </div>
      <h3 className="mt-5 text-3xl font-bold text-[#314055]">{value}</h3>
      <p className="mt-1 text-sm font-medium text-[#506075]">{label}</p>
      <p className="mt-4 text-xs text-[#738195]">{subtext}</p>
    </div>
  );
}

function InfoCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-[22px] border border-[#dde3ec] bg-white p-6 shadow-[0_8px_22px_rgba(69,83,107,0.05)]">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#8290a2]">{title}</p>
      <h3 className="mt-3 text-xl font-bold text-[#344255]">{value}</h3>
      <p className="mt-2 text-sm leading-6 text-[#748195]">{description}</p>
    </div>
  );
}

const navItems = [
  { icon: "⌂", label: "Dashboard", href: "/admin/dashboard" },
  { icon: "▣", label: "Exams", href: "/admin/exams" },
  { icon: "◉", label: "Students", href: "/admin/students" },
  { icon: "♙", label: "Teachers", href: "/admin/teachers" },
  { icon: "◉", label: "Live Proctoring", href: "/admin/live-proctoring" },
  { icon: "▥", label: "Results", href: "/admin/results" },
  { icon: "◇", label: "Analytics", href: "/admin/analytics" },
];

export default function StudentsPage() {
  const router = useRouter();
  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("rememberMe");
    router.push("/admin/login");
  };
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [semester, setSemester] = useState("All Semesters");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pageSize = 8;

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
        }
      } catch {
        router.replace("/admin/login");
      }
    };
    void verifyAdmin();
  }, [router]);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/users/admin/students", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.message || `Unable to load students (${response.status})`);
      }
      const rows: ApiStudent[] = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.students)
          ? payload.students
          : Array.isArray(payload?.data)
            ? payload.data
            : [];
      setStudents(rows.map(normalizeStudent));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while loading students.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesSearch =
        !query ||
        student.name.toLowerCase().includes(query) ||
        student.rollNo.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query) ||
        student.course.toLowerCase().includes(query);
      const matchesSemester = semester === "All Semesters" || student.semester === semester;
      const matchesStatus = statusFilter === "All Statuses" || student.status === statusFilter;
      return matchesSearch && matchesSemester && matchesStatus;
    });
  }, [students, search, semester, statusFilter]);

  const activeStudents = students.filter((student) => student.status === "Active").length;
  const newThisMonth = students.filter((student) => {
    if (!student.createdAt) return false;
    const created = new Date(student.createdAt);
    const now = new Date();
    return !Number.isNaN(created.getTime()) &&
      created.getMonth() === now.getMonth() &&
      created.getFullYear() === now.getFullYear();
  }).length;
  const studentsWithExamActivity = students.filter((student) => student.exams > 0).length;
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const visibleStudents = filteredStudents.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, semester, statusFilter]);

  const exportCsv = () => {
    const headers = ["Name", "Email", "Roll Number", "Course", "Semester", "Exams", "Status"];
    const rows = filteredStudents.map((student) => [
      student.name,
      student.email,
      student.rollNo,
      student.course,
      student.semester,
      String(student.exams),
      student.status,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "examai-students.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">
        {/* SHARED ADMIN SIDEBAR */}
        <aside className="sticky top-0 hidden h-screen w-[280px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-[17px] py-[30px] lg:flex">
          <div className="flex items-center gap-[14px] border-b border-[#eef0f4] pb-[30px]">
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[15px] bg-[#63a8b9] text-[22px] text-white shadow-[0_8px_20px_rgba(99,168,185,0.25)]">✦</div>
            <div>
              <h2 className="text-[20px] font-bold tracking-[0.2px] text-[#263446]">ExamAI</h2>
              <span className="mt-[2px] block text-[10px] text-[#8b94a3]">AI Examination System</span>
            </div>
          </div>

          <div className="mt-[30px] px-[12px] text-[11px] font-bold tracking-[1.3px] text-[#8c95a4]">MAIN MENU</div>
          <nav className="mt-[14px] space-y-[8px]">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`relative flex w-full items-center gap-[17px] rounded-[14px] px-[18px] py-[16px] text-left text-[14px] font-medium transition-all duration-200 ${
                  item.label === "Students"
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

        <section className="min-w-0 flex-1 px-4 pb-10 pt-6 text-[#2f3e50] sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1600px]">
        <section className="mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-start">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#5b7b88]">Student Management</p>
            <h1 className="font-serif text-4xl font-bold text-[#314055]">Students</h1>
            <p className="mt-2 text-sm text-[#6e7d90]">Manage students, enrollment details and examination access.</p>
          </div>
          <button
            type="button"
            disabled
            title="Student creation API is not configured yet"
            className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-2xl bg-[#5797a8]/60 px-6 py-4 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(83,148,166,0.16)]"
          >
            <Plus size={18} />
            Add New Student
          </button>
        </section>

        <section className="mb-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={<Users size={21} />} value={loading ? "—" : students.length.toLocaleString()} label="Total Students" subtext="Registered student accounts" badge="Total" cardClass="bg-[#c9c9df]" iconClass="text-[#5797a8]" badgeClass="bg-white/45 text-[#66708d]" />
          <StatCard icon={<GraduationCap size={21} />} value={loading ? "—" : activeStudents.toLocaleString()} label="Active Students" subtext="Based on account status" badge={students.length ? `${((activeStudents / students.length) * 100).toFixed(1)}%` : "0%"} cardClass="bg-[#fff1c8]" iconClass="text-[#d49a29]" badgeClass="bg-white/50 text-[#a87a27]" />
          <StatCard icon={<Mail size={21} />} value={loading ? "—" : newThisMonth.toLocaleString()} label="New Registrations" subtext="Created during this month" badge="This month" cardClass="bg-[#c8e0e6]" iconClass="text-[#4e94a4]" badgeClass="bg-white/50 text-[#4d8b74]" />
          <StatCard icon={<Users size={21} />} value={loading ? "—" : studentsWithExamActivity.toLocaleString()} label="Students with Exam Activity" subtext="At least one exam attempt" badge="Activity" cardClass="bg-[#f2f3f7]" iconClass="text-[#6c6aa0]" badgeClass="bg-[#e9f1ee] text-[#568b72]" />
        </section>

        <section className="overflow-hidden rounded-[24px] border border-[#d9dfea] bg-white shadow-[0_12px_32px_rgba(68,83,110,0.06)]">
          <div className="flex flex-col gap-5 border-b border-[#e6eaf0] px-6 py-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#314055]">All Students</h2>
              <p className="mt-1 text-sm text-[#718093]">View and manage registered students.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <div className="flex h-12 w-full items-center gap-3 rounded-xl border border-[#d8dfea] bg-[#fbfcfe] px-4 sm:w-[240px]">
                <Search size={18} className="shrink-0 text-[#7c8b9d]" />
                <input type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students..." className="w-full bg-transparent text-sm text-[#334155] outline-none placeholder:text-[#9aa5b4]" />
              </div>
              <div className="relative">
                <select value={semester} onChange={(event) => setSemester(event.target.value)} className="h-12 w-full appearance-none rounded-xl border border-[#d8dfea] bg-[#fbfcfe] px-4 pr-10 text-sm text-[#536274] outline-none sm:w-[165px]">
                  <option>All Semesters</option>
                  <option disabled>Semester I (not provided by API)</option>
                  <option disabled>Semester II (not provided by API)</option>
                </select>
                <ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#728094]" />
              </div>
              <div className="relative">
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-12 w-full appearance-none rounded-xl border border-[#d8dfea] bg-[#fbfcfe] px-4 pr-10 text-sm text-[#536274] outline-none sm:w-[150px]">
                  <option>All Statuses</option>
                  <option>Active</option>
                  <option>Inactive</option>
                  <option>Unknown</option>
                </select>
                <ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#728094]" />
              </div>
              <button type="button" onClick={() => { setSemester("All Semesters"); setStatusFilter("All Statuses"); }} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#d8dfea] px-4 text-sm font-medium text-[#607084] transition hover:bg-[#f5f7fa]">
                <Filter size={17} /> Clear
              </button>
              <button type="button" onClick={exportCsv} disabled={filteredStudents.length === 0} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#d8dfea] px-4 text-sm font-medium text-[#607084] transition hover:bg-[#f5f7fa] disabled:cursor-not-allowed disabled:opacity-50">
                <Download size={17} /> Export
              </button>
              <button type="button" onClick={() => void loadStudents()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#d8dfea] px-4 text-sm font-medium text-[#607084] transition hover:bg-[#f5f7fa]">
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
              </button>
            </div>
          </div>

          {error && (
            <div className="m-6 flex items-start gap-3 rounded-xl border border-[#f1d4d4] bg-[#fff7f7] p-4 text-sm text-[#a34d4d]">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Could not load students</p>
                <p className="mt-1">{error}</p>
                <p className="mt-1 text-xs">Confirm the frontend API proxy exists at /api/users/admin/students and the backend is running.</p>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-[1050px] w-full">
              <thead>
                <tr className="bg-[#f7f9fc] text-left">
                  {["Student", "Roll Number", "Course", "Semester", "Exams", "Status", "Action"].map((heading) => (
                    <th key={heading} className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-[#718093] first:pl-6 last:pr-6">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="px-6 py-14 text-center text-sm text-[#7b8899]">Loading student records...</td></tr>
                ) : visibleStudents.length === 0 ? (
                  <tr><td colSpan={7} className="px-6 py-14 text-center text-sm text-[#7b8899]">{error ? "Student records are unavailable." : "No students match your search or filters."}</td></tr>
                ) : visibleStudents.map((student, index) => (
                  <tr key={student.id} className="border-t border-[#e9edf3] transition hover:bg-[#fbfcfe]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold ${avatarClasses[index % avatarClasses.length]}`}>{student.initials}</div>
                        <div>
                          <p className="font-semibold text-[#344255]">{student.name}</p>
                          <p className="mt-1 text-xs text-[#8491a2]">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-[#526174]">{student.rollNo}</td>
                    <td className="px-5 py-4 text-sm text-[#617084]">{student.course}</td>
                    <td className="px-5 py-4 text-sm text-[#617084]">{student.semester}</td>
                    <td className="px-5 py-4"><span className="font-semibold text-[#405066]">{student.exams}</span><span className="ml-1 text-sm text-[#8491a2]">exams</span></td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${student.status === "Active" ? "bg-[#e6f2eb] text-[#4f8b6e]" : "bg-[#f1f2f5] text-[#758093]"}`}>{student.status}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button type="button" title="View Student" onClick={() => setSelectedStudent(student)} className="rounded-lg p-2 text-[#6b7a8c] transition hover:bg-[#edf5f7] hover:text-[#4e94a4]"><Eye size={17} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-4 border-t border-[#e6eaf0] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#7b8899]">Showing <span className="font-semibold text-[#46566a]">{visibleStudents.length}</span> of <span className="font-semibold text-[#46566a]">{filteredStudents.length}</span> students</p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-[#dbe1ea] px-4 py-2 text-sm text-[#6b7a8c] transition hover:bg-[#f6f8fb] disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
              <span className="rounded-lg bg-[#5797a8] px-4 py-2 text-sm font-semibold text-white">{page} / {totalPages}</span>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded-lg border border-[#dbe1ea] px-4 py-2 text-sm text-[#6b7a8c] transition hover:bg-[#f6f8fb] disabled:cursor-not-allowed disabled:opacity-40">Next</button>
            </div>
          </div>
        </section>

        <section className="mt-7 grid gap-5 lg:grid-cols-3">
          <InfoCard title="Student Access" value={loading ? "—" : `${activeStudents} Active`} description="Accounts marked active in the student records." />
          <InfoCard title="Exam Participation" value={loading ? "—" : `${studentsWithExamActivity} Students`} description="Students with at least one recorded exam attempt." />
          <InfoCard title="Total Registered" value={loading ? "—" : `${students.length.toLocaleString()} Students`} description="Total student accounts returned by the database." />
        </section>
          </div>
        </section>

      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedStudent(null); }}>
          <div className="w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#5b7b88]">Student Details</p>
                <h2 className="mt-1 text-2xl font-bold text-[#314055]">{selectedStudent.name}</h2>
              </div>
              <button type="button" onClick={() => setSelectedStudent(null)} className="rounded-lg p-2 text-[#718093] hover:bg-[#f2f4f8]"><X size={19} /></button>
            </div>
            <div className="space-y-3 text-sm">
              <Detail label="Email" value={selectedStudent.email} />
              <Detail label="Roll Number" value={selectedStudent.rollNo} />
              <Detail label="Course" value={selectedStudent.course} />
              <Detail label="Semester" value={selectedStudent.semester} />
              <Detail label="Exams Attempted" value={String(selectedStudent.exams)} />
              <Detail label="Account Status" value={selectedStudent.status} />
            </div>
            <button type="button" onClick={() => setSelectedStudent(null)} className="mt-6 w-full rounded-xl bg-[#5797a8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#4b8999]">Close</button>
          </div>
        </div>
      )}
      </div>
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#edf0f4] pb-3">
      <span className="text-[#8290a2]">{label}</span>
      <span className="text-right font-medium text-[#344255]">{value}</span>
    </div>
  );
}
