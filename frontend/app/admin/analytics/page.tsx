"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LiveClock from "../../../components/LiveClock";

const navItems = [
  { label: "Dashboard", icon: "⌂", href: "/admin/dashboard" },
  { label: "Exams", icon: "▣", href: "/admin/exams" },
  { label: "Students", icon: "◉", href: "/admin/students" },
  { label: "Teachers", icon: "♙", href: "/admin/teachers" },
  { label: "Live Proctoring", icon: "◎", href: "/admin/live-proctoring" },
  { label: "Results", icon: "▤", href: "/admin/results" },
  { label: "Analytics", icon: "◇", href: "/admin/analytics" },
];

const monthly = [
  { month: "Jan", score: 65 }, { month: "Feb", score: 72 },
  { month: "Mar", score: 68 }, { month: "Apr", score: 78 },
  { month: "May", score: 84 }, { month: "Jun", score: 79 },
];
const grades = [
  { grade: "A+", students: 248, percent: 22, color: "bg-[#63a8b9]" },
  { grade: "A", students: 315, percent: 28, color: "bg-[#7b9bd0]" },
  { grade: "B+", students: 270, percent: 24, color: "bg-[#8c88c7]" },
  { grade: "B", students: 180, percent: 16, color: "bg-[#e0ad62]" },
  { grade: "C", students: 79, percent: 7, color: "bg-[#d68d72]" },
  { grade: "F", students: 34, percent: 3, color: "bg-[#d47782]" },
];
const subjects = [
  { subject: "Data Structures & Algorithms", students: 64, average: 82 },
  { subject: "Database Management System", students: 58, average: 78 },
  { subject: "Computer Networks", students: 72, average: 74 },
  { subject: "Operating Systems", students: 61, average: 71 },
  { subject: "Software Engineering", students: 55, average: 76 },
];

function MetricCard({ label, value, note, change, icon, tone }: { label: string; value: string; note: string; change: string; icon: string; tone: string }) {
  return (
    <div className="rounded-[20px] border border-[#e8ebf0] bg-white p-5 shadow-[0_6px_20px_rgba(35,46,70,0.035)]">
      <div className="flex items-center justify-between"><p className="text-[12px] font-medium text-[#7f8a99]">{label}</p><span className={`flex h-9 w-9 items-center justify-center rounded-xl text-base ${tone}`}>{icon}</span></div>
      <div className="mt-4 flex items-end justify-between gap-2"><h3 className="text-[30px] font-semibold tracking-tight text-[#29394d]">{value}</h3><span className="mb-1 rounded-full bg-[#eaf7f0] px-2 py-1 text-[10px] font-semibold text-[#39845f]">{change}</span></div>
      <p className="mt-1 text-[11px] text-[#929baa]">{note}</p>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [semester, setSemester] = useState("This Semester");

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const response = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
        if (!response.ok) { router.replace("/admin/login"); return; }
        const data = await response.json();
        if (data.user?.role !== "admin") { router.replace("/admin/login"); return; }
        if (active) setCheckingAuth(false);
      } catch { router.replace("/admin/login"); }
    }
    verify();
    return () => { active = false; };
  }, [router]);

  function exportReport() {
    const lines = [
      ["ExamAI Analytics Report", semester],
      ["Metric", "Value"],
      ["Students Analyzed", "1248"], ["Average Score", "78.6%"],
      ["Pass Percentage", "82.3%"], ["At Risk Students", "39"],
      [], ["Month", "Average Score"], ...monthly.map((m) => [m.month, `${m.score}%`]),
      [], ["Grade", "Students", "Percentage"], ...grades.map((g) => [g.grade, g.students, `${g.percent}%`]),
      [], ["Subject", "Students", "Average Score"], ...subjects.map((s) => [s.subject, s.students, `${s.average}%`]),
    ];
    const csv = lines.map((line) => line.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "examai-analytics-report.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  function logout() {
    localStorage.removeItem("user"); localStorage.removeItem("rememberMe"); router.push("/admin/login");
  }

  if (checkingAuth) return null;

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 flex h-screen w-[250px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-4 py-7">
          <div className="flex items-center gap-3 border-b border-[#eef0f4] pb-7"><div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#63a8b9] text-xl text-white">✦</div><div><h2 className="text-lg font-bold">ExamAI</h2><span className="text-[10px] text-[#8b94a3]">AI Examination System</span></div></div>
          <p className="mb-3 mt-7 px-3 text-[10px] font-bold tracking-[1.4px] text-[#929baa]">MAIN MENU</p>
          <nav className="space-y-1.5">{navItems.map((item) => <Link key={item.label} href={item.href} className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-[13px] font-medium transition ${item.label === "Analytics" ? "bg-[#63a8b9] text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)]" : "text-[#687384] hover:bg-[#f4f6f9]"}`}><span className="w-5 text-center text-base">{item.icon}</span>{item.label}</Link>)}</nav>
          <div className="mt-auto space-y-1.5 border-t border-[#eef0f4] pt-5"><Link href="/admin/profile" className="block rounded-xl px-4 py-3 text-[13px] text-[#687384] hover:bg-[#f4f6f9]">◌　Profile</Link><Link href="/admin/settings" className="block rounded-xl px-4 py-3 text-[13px] text-[#687384] hover:bg-[#f4f6f9]">⚙　Settings</Link><button onClick={logout} className="w-full rounded-xl px-4 py-3 text-left text-[13px] text-[#d66b75] hover:bg-[#fff4f5]">↪　Logout</button></div>
        </aside>

        <section className="min-w-0 flex-1 px-6 pb-10 md:px-9">
          <header className="flex h-[86px] items-center justify-between border-b border-[#edf0f4]"><div><p className="text-[10px] font-bold tracking-[1.4px] text-[#4d8fa2]">PERFORMANCE INSIGHTS</p><h1 className="mt-1 text-xl font-semibold text-[#27384d]">Analytics</h1></div><div className="flex items-center gap-4"><div className="hidden text-right text-xs text-[#7772b6] md:block"><LiveClock /></div><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7772b6] text-xs font-bold text-white">KG</div><div className="hidden sm:block"><p className="text-xs font-semibold">Krishna Garg</p><p className="text-[10px] text-[#8e97a5]">Administrator</p></div></div></header>

          <div className="mb-6 mt-7 flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-[27px] font-semibold tracking-tight text-[#27384d]">Analytics</h2><p className="mt-1 text-[13px] text-[#7d8795]">Analyze examination performance and student outcomes.</p></div><div className="flex flex-wrap gap-2"><select value={semester} onChange={(e) => setSemester(e.target.value)} className="rounded-xl border border-[#e1e6ed] bg-white px-4 py-3 text-xs font-medium text-[#536174] outline-none focus:border-[#63a8b9]"><option>This Semester</option><option>Previous Semester</option></select><button onClick={exportReport} className="flex items-center gap-2 rounded-xl bg-[#63a8b9] px-5 py-3 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)] transition hover:bg-[#528f9f]">⇩　Export Report</button></div></div>

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Students Analyzed" value="1,248" note="Across all examinations" change="+8.4%" icon="♙" tone="bg-[#edf5ff] text-[#4c83bd]" />
            <MetricCard label="Average Score" value="78.6%" note="Improved from last semester" change="+4.2%" icon="◒" tone="bg-[#eaf7f0] text-[#39845f]" />
            <MetricCard label="Pass Percentage" value="82.3%" note="Overall examination result" change="Strong" icon="✓" tone="bg-[#fff6e5] text-[#bd8425]" />
            <MetricCard label="At Risk Students" value="39" note="Requires academic attention" change="3.1%" icon="!" tone="bg-[#fff0f1] text-[#d47782]" />
          </div>

          <div className="mb-6 rounded-[20px] border border-[#e8ebf0] bg-white p-5 shadow-[0_6px_20px_rgba(35,46,70,0.03)]">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-[15px] font-semibold text-[#314154]">Performance Overview</h3><p className="mt-1 text-[11px] text-[#8b95a3]">Average student performance by month.</p></div><span className="rounded-lg bg-[#f3f7f9] px-3 py-2 text-[10px] font-semibold text-[#568d9b]">{semester}</span></div>
            <div className="grid h-[220px] grid-cols-6 items-end gap-3 border-b border-[#edf0f4] px-2 sm:gap-7">{monthly.map((item) => <div key={item.month} className="flex h-full flex-col items-center justify-end gap-2"><span className="text-[11px] font-semibold text-[#536174]">{item.score}%</span><div className="flex w-full max-w-[54px] items-end overflow-hidden rounded-t-lg bg-[#eef3f5]" style={{ height: "150px" }}><div className="w-full rounded-t-lg bg-[#69aebd] transition-all" style={{ height: `${item.score}%` }} /></div><span className="pb-2 text-[11px] text-[#8994a2]">{item.month}</span></div>)}</div>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3"><div className="rounded-xl bg-[#f8fafb] p-4"><p className="text-[10px] text-[#8b95a3]">Semester Average</p><p className="mt-1 text-xl font-semibold text-[#344357]">74.3%</p></div><div className="rounded-xl bg-[#f8fafb] p-4"><p className="text-[10px] text-[#8b95a3]">Improved Performance</p><p className="mt-1 text-xl font-semibold text-[#39845f]">+4.2%</p></div><div className="rounded-xl bg-[#f8fafb] p-4"><p className="text-[10px] text-[#8b95a3]">Highest Score</p><p className="mt-1 text-xl font-semibold text-[#344357]">84%</p></div></div>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-[20px] border border-[#e8ebf0] bg-white p-5 shadow-[0_6px_20px_rgba(35,46,70,0.03)]"><div className="mb-5"><h3 className="text-[15px] font-semibold text-[#314154]">Grade Distribution</h3><p className="mt-1 text-[11px] text-[#8b95a3]">Student grades across all exams.</p></div><div className="space-y-4">{grades.map((g) => <div key={g.grade}><div className="mb-1.5 flex items-center justify-between"><div className="flex items-center gap-3"><span className="w-8 text-xs font-bold text-[#344357]">{g.grade}</span><span className="text-[11px] text-[#7d8795]">{g.students.toLocaleString("en-IN")} students</span></div><span className="text-[11px] font-semibold text-[#536174]">{g.percent}%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-[#f0f2f5]"><div className={`h-full rounded-full ${g.color}`} style={{ width: `${g.percent}%` }} /></div></div>)}</div></div>

            <div className="rounded-[20px] border border-[#e8ebf0] bg-white p-5 shadow-[0_6px_20px_rgba(35,46,70,0.03)]"><div className="mb-5"><h3 className="text-[15px] font-semibold text-[#314154]">Subject Performance</h3><p className="mt-1 text-[11px] text-[#8b95a3]">Average performance by examination.</p></div><div className="space-y-5">{subjects.map((s) => <div key={s.subject}><div className="mb-2 flex items-center justify-between gap-3"><div className="min-w-0"><p className="truncate text-xs font-semibold text-[#344357]">{s.subject}</p><p className="mt-1 text-[10px] text-[#929baa]">{s.students} students</p></div><span className="shrink-0 text-sm font-semibold text-[#344357]">{s.average}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#f0f2f5]"><div className="h-full rounded-full bg-[#69aebd]" style={{ width: `${s.average}%` }} /></div></div>)}</div></div>
          </div>

          <div className="rounded-[20px] border border-[#e8ebf0] bg-white p-5 shadow-[0_6px_20px_rgba(35,46,70,0.03)]"><div className="mb-5"><h3 className="text-[15px] font-semibold text-[#314154]">Key Insights</h3><p className="mt-1 text-[11px] text-[#8b95a3]">AI-generated performance summary</p></div><div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><div className="rounded-xl border border-[#e8f0eb] bg-[#f8fcf9] p-4"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#e5f4eb] text-[#39845f]">↗</div><h4 className="text-xs font-semibold text-[#344357]">Strong Overall Performance</h4><p className="mt-2 text-[11px] leading-5 text-[#7d8795]">Student performance improved by 4.2% compared with the previous semester.</p></div><div className="rounded-xl border border-[#f1eadb] bg-[#fffcf6] p-4"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#fbf0d9] text-[#bd8425]">!</div><h4 className="text-xs font-semibold text-[#344357]">Operating Systems Needs Attention</h4><p className="mt-2 text-[11px] leading-5 text-[#7d8795]">This subject has the lowest average score and may require additional academic support.</p></div><div className="rounded-xl border border-[#e8ebf5] bg-[#f9f9fd] p-4"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#eeedfa] text-[#7772b6]">★</div><h4 className="text-xs font-semibold text-[#344357]">High Performing Students</h4><p className="mt-2 text-[11px] leading-5 text-[#7d8795]">50% of evaluated students achieved A or A+ grades this semester.</p></div></div><p className="mt-4 text-[10px] text-[#a0a8b3]">Analytics figures shown here are the supplied semester snapshot. Connect the analytics API to make this report live.</p></div>
        </section>
      </div>
    </main>
  );
}
