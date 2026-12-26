"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import LiveClock from "../../../components/LiveClock";

type ResultRow = {
  id: string;
  title: string;
  code: string;
  date: string;
  students: number;
  average: number | null;
  highest: number | null;
  status: string;
};

const navItems = [
  { label: "Dashboard", icon: "⌂", href: "/admin/dashboard" },
  { label: "Exams", icon: "▣", href: "/admin/exams" },
  { label: "Students", icon: "◉", href: "/admin/students" },
  { label: "Teachers", icon: "♙", href: "/admin/teachers" },
  { label: "Live Proctoring", icon: "◎", href: "/admin/live-proctoring" },
  { label: "Results", icon: "▤", href: "/admin/results" },
  { label: "Analytics", icon: "◇", href: "/admin/analytics" },
];

function StatCard({ label, value, note, color }: { label: string; value: string; note: string; color: string }) {
  return (
    <div className="rounded-[20px] border border-[#e8ebf0] bg-white p-5 shadow-[0_6px_20px_rgba(35,46,70,0.035)]">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-medium text-[#7f8a99]">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm ${color}`}>▤</span>
      </div>
      <h3 className="mt-4 text-[30px] font-semibold tracking-tight text-[#29394d]">{value}</h3>
      <p className="mt-1 text-[11px] text-[#929baa]">{note}</p>
    </div>
  );
}

function statusClass(status: string) {
  const value = status.toLowerCase();
  if (value === "published") return "bg-[#eaf7f0] text-[#39845f]";
  if (value === "processing" || value === "pending") return "bg-[#fff6e5] text-[#b9852e]";
  return "bg-[#f0f2f5] text-[#7d8795]";
}

export default function AdminResultsPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All Exams");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const response = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
        if (!response.ok) {
          router.replace("/admin/login");
          return;
        }
        const data = await response.json();
        if (data.user?.role !== "admin") {
          router.replace("/admin/login");
          return;
        }
        if (active) setCheckingAuth(false);
      } catch {
        router.replace("/admin/login");
      }
    }
    verify();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (checkingAuth) return;
    let active = true;
    async function loadResults() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/results", {
          credentials: "include",
          cache: "no-store",
        });
        if (response.status === 401 || response.status === 403) {
          router.replace("/admin/login");
          return;
        }
        if (!response.ok) throw new Error("Results API is not available yet.");
        const payload = await response.json();
        const list = Array.isArray(payload)
          ? payload
          : Array.isArray(payload.results)
            ? payload.results
            : Array.isArray(payload.data)
              ? payload.data
              : [];
        const normalized: ResultRow[] = list.map((item: any, index: number) => ({
          id: String(item._id || item.id || index),
          title: item.exam?.title || item.examTitle || item.title || "Untitled examination",
          code: item.exam?.code || item.examCode || item.code || "—",
          date: item.exam?.date || item.examDate || item.publishedAt || item.createdAt || "",
          students: Number(item.studentsEvaluated ?? item.totalStudents ?? item.students ?? item.attemptCount ?? 0),
          average: Number.isFinite(Number(item.averageScore ?? item.average)) ? Number(item.averageScore ?? item.average) : null,
          highest: Number.isFinite(Number(item.highestScore ?? item.highest)) ? Number(item.highestScore ?? item.highest) : null,
          status: String(item.status || (item.published ? "Published" : "Processing")),
        }));
        if (active) setRows(normalized);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Unable to load results.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadResults();
    return () => { active = false; };
  }, [checkingAuth, router]);

  const filteredRows = useMemo(() => rows.filter((row) => {
    const matchesSearch = `${row.title} ${row.code}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filter === "All Exams" || row.status.toLowerCase() === filter.toLowerCase();
    return matchesSearch && matchesStatus;
  }), [rows, search, filter]);

  const published = rows.filter((row) => row.status.toLowerCase() === "published");
  const evaluated = rows.reduce((sum, row) => sum + row.students, 0);
  const scores = rows.map((row) => row.average).filter((v): v is number => v !== null);
  const average = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const highestScores = rows.map((row) => row.highest).filter((v): v is number => v !== null);
  const highest = highestScores.length ? Math.max(...highestScores) : null;

  function exportCsv() {
    const header = ["Examination", "Code", "Date", "Students", "Average", "Highest", "Status"];
    const body = filteredRows.map((r) => [r.title, r.code, r.date, r.students, r.average ?? "", r.highest ?? "", r.status]);
    const csv = [header, ...body].map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "examai-results.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function logout() {
    localStorage.removeItem("user");
    localStorage.removeItem("rememberMe");
    router.push("/admin/login");
  }

  if (checkingAuth) return null;

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 flex h-screen w-[250px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-4 py-7">
          <div className="flex items-center gap-3 border-b border-[#eef0f4] pb-7">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#63a8b9] text-xl text-white">✦</div>
            <div><h2 className="text-lg font-bold">ExamAI</h2><span className="text-[10px] text-[#8b94a3]">AI Examination System</span></div>
          </div>
          <p className="mb-3 mt-7 px-3 text-[10px] font-bold tracking-[1.4px] text-[#929baa]">MAIN MENU</p>
          <nav className="space-y-1.5">
            {navItems.map((item) => <Link key={item.label} href={item.href} className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-[13px] font-medium transition ${item.label === "Results" ? "bg-[#63a8b9] text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)]" : "text-[#687384] hover:bg-[#f4f6f9]"}`}><span className="w-5 text-center text-base">{item.icon}</span>{item.label}</Link>)}
          </nav>
          <div className="mt-auto space-y-1.5 border-t border-[#eef0f4] pt-5">
            <Link href="/admin/profile" className="block rounded-xl px-4 py-3 text-[13px] text-[#687384] hover:bg-[#f4f6f9]">◌　Profile</Link>
            <Link href="/admin/settings" className="block rounded-xl px-4 py-3 text-[13px] text-[#687384] hover:bg-[#f4f6f9]">⚙　Settings</Link>
            <button onClick={logout} className="w-full rounded-xl px-4 py-3 text-left text-[13px] text-[#d66b75] hover:bg-[#fff4f5]">↪　Logout</button>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-6 pb-10 md:px-9">
          <header className="flex h-[86px] items-center justify-between border-b border-[#edf0f4]">
            <div><p className="text-[10px] font-bold tracking-[1.4px] text-[#4d8fa2]">EXAMINATION RESULTS</p><h1 className="mt-1 text-xl font-semibold text-[#27384d]">Results</h1></div>
            <div className="flex items-center gap-4"><div className="hidden text-right text-xs text-[#7772b6] md:block"><LiveClock /></div><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7772b6] text-xs font-bold text-white">KG</div><div className="hidden sm:block"><p className="text-xs font-semibold">Krishna Garg</p><p className="text-[10px] text-[#8e97a5]">Administrator</p></div></div>
          </header>

          <div className="mb-6 mt-7 flex flex-wrap items-end justify-between gap-4">
            <div><h2 className="text-[27px] font-semibold tracking-tight text-[#27384d]">Results</h2><p className="mt-1 text-[13px] text-[#7d8795]">View, analyze and manage examination results.</p></div>
            <button onClick={exportCsv} disabled={!filteredRows.length} className="flex items-center gap-2 rounded-xl bg-[#63a8b9] px-5 py-3 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)] transition hover:bg-[#528f9f] disabled:cursor-not-allowed disabled:opacity-50">⇩　Export Results</button>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Published Results" value={loading ? "…" : String(published.length)} note="Across all examinations" color="bg-[#edf5ff] text-[#4c83bd]" />
            <StatCard label="Students Evaluated" value={loading ? "…" : evaluated.toLocaleString("en-IN")} note="From available examination results" color="bg-[#eaf7f0] text-[#39845f]" />
            <StatCard label="Average Score" value={loading ? "…" : average === null ? "—" : `${average.toFixed(1)}%`} note="Across loaded examinations" color="bg-[#fff6e5] text-[#bd8425]" />
            <StatCard label="Highest Score" value={loading ? "…" : highest === null ? "—" : `${highest}%`} note="Best available examination result" color="bg-[#f0effa] text-[#8582c8]" />
          </div>

          <div className="mb-6 rounded-[20px] border border-[#e8ebf0] bg-white p-5 shadow-[0_6px_20px_rgba(35,46,70,0.03)]">
            <div className="mb-5"><h3 className="text-[15px] font-semibold text-[#314154]">Performance Overview</h3><p className="mt-1 text-[11px] text-[#8b95a3]">Overall examination performance statistics.</p></div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div><p className="text-[11px] text-[#8b95a3]">Average Performance</p><p className="mt-2 text-[25px] font-semibold text-[#344357]">{average === null ? "—" : `${average.toFixed(1)}%`}</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf0f4]"><div className="h-full rounded-full bg-[#63a8b9]" style={{ width: `${average === null ? 0 : Math.min(100, average)}%` }} /></div></div>
              <div><p className="text-[11px] text-[#8b95a3]">Pass Percentage</p><p className="mt-2 text-[25px] font-semibold text-[#344357]">—</p><p className="mt-2 text-[10px] text-[#a0a8b3]">Not provided by results API</p></div>
              <div><p className="text-[11px] text-[#8b95a3]">Total Examinations</p><p className="mt-2 text-[25px] font-semibold text-[#344357]">{loading ? "…" : rows.length}</p><p className="mt-2 text-[10px] text-[#a0a8b3]">Examinations with result records</p></div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[20px] border border-[#e8ebf0] bg-white shadow-[0_6px_20px_rgba(35,46,70,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0f4] p-5">
              <div><h3 className="text-[15px] font-semibold text-[#314154]">Examination Results</h3><p className="mt-1 text-[11px] text-[#8b95a3]">View detailed results for all examinations.</p></div>
              <div className="flex flex-wrap gap-2">
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search examinations..." className="w-48 rounded-lg border border-[#e1e6ed] px-3 py-2 text-xs outline-none focus:border-[#63a8b9]" />
                <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border border-[#e1e6ed] bg-white px-3 py-2 text-xs outline-none"><option>All Exams</option><option>Published</option><option>Processing</option><option>Pending</option></select>
              </div>
            </div>
            {error && <div className="m-5 rounded-xl border border-[#f1dfb7] bg-[#fffaf0] p-4 text-xs text-[#98763d]">{error} The page is ready; connect the results API to display live records.</div>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-[#f8f9fb] text-[10px] font-semibold uppercase tracking-wide text-[#8994a2]"><tr><th className="px-5 py-4">Examination</th><th className="px-4 py-4">Date</th><th className="px-4 py-4">Students</th><th className="px-4 py-4">Average</th><th className="px-4 py-4">Highest</th><th className="px-4 py-4">Status</th><th className="px-5 py-4">Action</th></tr></thead>
                <tbody className="divide-y divide-[#f0f2f5]">
                  {loading ? <tr><td colSpan={7} className="px-5 py-12 text-center text-xs text-[#929baa]">Loading examination results…</td></tr> : filteredRows.length === 0 ? <tr><td colSpan={7} className="px-5 py-12 text-center text-xs text-[#929baa]">{error ? "Results could not be loaded." : "No examination results found."}</td></tr> : filteredRows.map((row) => <tr key={row.id} className="hover:bg-[#fbfcfd]"><td className="px-5 py-4"><p className="text-xs font-semibold text-[#344357]">{row.title}</p><p className="mt-1 text-[10px] text-[#929baa]">{row.code}</p></td><td className="px-4 py-4 text-xs text-[#687486]">{row.date ? new Date(row.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td><td className="px-4 py-4 text-xs text-[#687486]">{row.students}</td><td className="px-4 py-4 text-xs font-semibold text-[#344357]">{row.average === null ? "—" : `${row.average}%`}</td><td className="px-4 py-4 text-xs font-semibold text-[#344357]">{row.highest === null ? "—" : `${row.highest}%`}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass(row.status)}`}>{row.status}</span></td><td className="px-5 py-4 text-xs text-[#4d8fa2]">—</td></tr>)}
                </tbody>
              </table>
            </div>
            <div className="border-t border-[#edf0f4] px-5 py-3 text-[10px] text-[#929baa]">Showing {filteredRows.length} of {rows.length} examination result records</div>
          </div>
        </section>
      </div>
    </main>
  );
}
