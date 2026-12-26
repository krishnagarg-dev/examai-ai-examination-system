"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import LiveClock from "../../../components/LiveClock";

type Activity = {
  id: number;
  title: string;
  detail: string;
  time: string;
  level: "normal" | "warning" | "critical";
};

type Student = {
  initials: string;
  name: string;
  rollNo: string;
  activity: string;
  status: "Normal" | "Warning" | "Critical";
  time: string;
};

const navigation = [
  { label: "Dashboard", icon: "⌂", href: "/admin/dashboard" },
  { label: "Exams", icon: "▣", href: "/admin/exams" },
  { label: "Students", icon: "◉", href: "/admin/students" },
  { label: "Teachers", icon: "♙", href: "/admin/teachers" },
  { label: "Live Proctoring", icon: "◎", href: "/admin/live-proctoring" },
  { label: "Results", icon: "▤", href: "/admin/results" },
  { label: "Analytics", icon: "◇", href: "/admin/analytics" },
];

const activities: Activity[] = [
  {
    id: 1,
    title: "Face detection verified",
    detail: "Rahul Kumar was identified successfully.",
    time: "Just now",
    level: "normal",
  },
  {
    id: 2,
    title: "Face not detected",
    detail: "Aman Singh moved outside the camera frame.",
    time: "2 min ago",
    level: "warning",
  },
  {
    id: 3,
    title: "Multiple faces detected",
    detail: "An additional face was detected in the camera frame.",
    time: "5 min ago",
    level: "critical",
  },
  {
    id: 4,
    title: "Browser focus restored",
    detail: "Priya Sharma returned to the examination window.",
    time: "8 min ago",
    level: "normal",
  },
];

const students: Student[] = [
  { initials: "RK", name: "Rahul Kumar", rollNo: "MCA-2025-001", activity: "Focused on screen", status: "Normal", time: "Now" },
  { initials: "PS", name: "Priya Sharma", rollNo: "MCA-2025-002", activity: "Answering question", status: "Normal", time: "Now" },
  { initials: "AS", name: "Aman Singh", rollNo: "MCA-2025-003", activity: "Face not detected", status: "Warning", time: "2 min ago" },
  { initials: "NV", name: "Neha Verma", rollNo: "MCA-2025-004", activity: "Focused on screen", status: "Normal", time: "Now" },
];

function Metric({ label, value, note, tone }: { label: string; value: string; note: string; tone: "blue" | "green" | "amber" | "red" }) {
  const tones = {
    blue: "bg-[#edf5ff] text-[#4c83bd]",
    green: "bg-[#eaf7f0] text-[#39845f]",
    amber: "bg-[#fff6e5] text-[#bd8425]",
    red: "bg-[#fff0f1] text-[#c65c68]",
  };

  return (
    <div className="rounded-2xl border border-[#e9edf2] bg-white p-5 shadow-[0_5px_18px_rgba(35,46,70,0.035)]">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-[#788596]">{label}</span>
        <span className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${tones[tone]}`}>●</span>
      </div>
      <div className="mt-3 text-[32px] font-semibold tracking-tight text-[#26364a]">{value}</div>
      <p className="mt-1 text-[11px] text-[#8a95a3]">{note}</p>
    </div>
  );
}

function StatusPill({ status }: { status: Student["status"] }) {
  const styles = {
    Normal: "bg-[#eaf7f0] text-[#39845f]",
    Warning: "bg-[#fff6e5] text-[#bd8425]",
    Critical: "bg-[#fff0f1] text-[#c65c68]",
  };
  return <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${styles[status]}`}>{status}</span>;
}

export default function LiveProctoringPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("Rahul Kumar");

  useEffect(() => {
    let mounted = true;
    const verifyAdmin = async () => {
      try {
        const response = await fetch("/api/auth/me", {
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
        if (mounted) setCheckingAuth(false);
      } catch {
        router.replace("/admin/login");
      }
    };
    verifyAdmin();
    return () => { mounted = false; };
  }, [router]);

  const visibleActivities = useMemo(
    () => (showAllActivity ? activities : activities.slice(0, 4)),
    [showAllActivity],
  );

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("rememberMe");
    router.push("/admin/login");
  };

  if (checkingAuth) return null;

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 flex h-screen w-[250px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-4 py-7">
          <div className="flex items-center gap-3 border-b border-[#eef0f4] pb-7">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#63a8b9] text-xl text-white">✦</div>
            <div>
              <h2 className="text-lg font-bold text-[#263446]">ExamAI</h2>
              <span className="text-[10px] text-[#8b94a3]">AI Examination System</span>
            </div>
          </div>
          <p className="mb-3 mt-7 px-3 text-[10px] font-bold tracking-[1.4px] text-[#929baa]">MAIN MENU</p>
          <nav className="space-y-1.5">
            {navigation.map((item) => (
              <Link key={item.label} href={item.href} className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-[13px] font-medium transition ${item.label === "Live Proctoring" ? "bg-[#63a8b9] text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)]" : "text-[#687384] hover:bg-[#f4f6f9]"}`}>
                <span className="w-5 text-center text-base">{item.icon}</span>{item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto space-y-1.5 border-t border-[#eef0f4] pt-5">
            <Link href="/admin/profile" className="block rounded-xl px-4 py-3 text-[13px] text-[#687384] hover:bg-[#f4f6f9]">◌　Profile</Link>
            <Link href="/admin/settings" className="block rounded-xl px-4 py-3 text-[13px] text-[#687384] hover:bg-[#f4f6f9]">⚙　Settings</Link>
            <button onClick={logout} className="w-full rounded-xl px-4 py-3 text-left text-[13px] text-[#d66b75] hover:bg-[#fff4f5]">↪　Logout</button>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-6 pb-10 md:px-9">
          <header className="flex h-[86px] items-center justify-between border-b border-[#edf0f4]">
            <div>
              <p className="text-[10px] font-bold tracking-[1.4px] text-[#4d8fa2]">EXAMINATION MONITORING</p>
              <h1 className="mt-1 text-xl font-semibold text-[#27384d]">Live Proctoring</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden text-right text-xs text-[#7772b6] md:block"><LiveClock /></div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7772b6] text-xs font-bold text-white">KG</div>
              <div className="hidden sm:block"><p className="text-xs font-semibold">Krishna Garg</p><p className="text-[10px] text-[#8e97a5]">Administrator</p></div>
            </div>
          </header>

          <div className="mb-6 mt-7 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[27px] font-semibold tracking-tight text-[#27384d]">Live Proctoring</h2>
              <p className="mt-1 text-[13px] text-[#7d8795]">Monitor ongoing examinations and review proctoring events.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#f1dfb7] bg-[#fff8e9] px-3 py-2 text-[10px] font-semibold text-[#a77a2b]">
              <i className="h-2 w-2 rounded-full bg-[#d5a23d]" /> Preview data · API integration pending
            </span>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Students Online" value="64" note="Out of 68 assigned" tone="blue" />
            <Metric label="Normal Activity" value="58" note="No suspicious activity reported" tone="green" />
            <Metric label="Warnings" value="4" note="Requires attention" tone="amber" />
            <Metric label="Critical Alerts" value="2" note="Immediate review required" tone="red" />
          </div>

          <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_0.85fr]">
            <div className="rounded-2xl border border-[#e8ebf0] bg-white p-5 shadow-[0_5px_18px_rgba(35,46,70,0.03)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><h3 className="text-[15px] font-semibold text-[#314154]">Live Camera Feed</h3><p className="mt-1 text-[11px] text-[#8b95a3]">Student camera preview</p></div>
                <span className="rounded-full bg-[#fff6e5] px-3 py-1.5 text-[10px] font-semibold text-[#a77a2b]">Feed not connected</span>
              </div>
              <div className="mt-4 flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[#dce3eb] bg-[#f7f9fc] p-6 text-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf1f7] text-2xl text-[#6c91aa]">▣</div>
                <p className="text-sm font-semibold text-[#435267]">Camera stream unavailable</p>
                <p className="mt-1 max-w-sm text-[11px] leading-5 text-[#8b95a3]">Live video will appear here when a student camera stream is connected. No simulated camera footage is shown.</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-[13px] font-semibold text-[#314154]">Selected student</p><p className="mt-1 text-[11px] text-[#8b95a3]">{selectedStudent} · MCA-2025-001</p></div>
                <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)} className="rounded-lg border border-[#e1e6ed] bg-white px-3 py-2 text-xs text-[#526174] outline-none">
                  {students.map((student) => <option key={student.name}>{student.name}</option>)}
                </select>
              </div>
            </div>

            <div className="rounded-2xl border border-[#e8ebf0] bg-white p-5 shadow-[0_5px_18px_rgba(35,46,70,0.03)]">
              <h3 className="text-[15px] font-semibold text-[#314154]">Current Examination</h3>
              <p className="mt-1 text-[11px] text-[#8b95a3]">Exam details</p>
              <div className="mt-5 rounded-xl bg-[#f5f8fb] p-4">
                <p className="text-[10px] font-semibold tracking-wide text-[#4d8fa2]">MCA-301</p>
                <h4 className="mt-2 text-lg font-semibold text-[#2d3e52]">Data Structures &amp; Algorithms</h4>
              </div>
              <div className="mt-4 space-y-4">
                <div className="flex justify-between text-xs"><span className="text-[#8490a0]">Duration</span><strong>02:00:00</strong></div>
                <div className="flex justify-between text-xs"><span className="text-[#8490a0]">Time remaining</span><strong className="text-[#bd8425]">Not available</strong></div>
                <div className="flex justify-between text-xs"><span className="text-[#8490a0]">Assigned students</span><strong>68</strong></div>
                <div className="flex justify-between text-xs"><span className="text-[#8490a0]">Online students</span><strong className="text-[#39845f]">64</strong></div>
              </div>
              <div className="mt-5 rounded-xl border border-[#f1dfb7] bg-[#fffaf0] p-3 text-[10px] leading-5 text-[#98763d]">Exam figures are preview values until the live exam and attempt APIs are connected.</div>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-2xl border border-[#e8ebf0] bg-white p-5 shadow-[0_5px_18px_rgba(35,46,70,0.03)]">
              <div className="mb-4 flex items-center justify-between"><div><h3 className="text-[15px] font-semibold text-[#314154]">Students Online</h3><p className="mt-1 text-[11px] text-[#8b95a3]">Student monitoring overview</p></div><span className="text-[11px] font-semibold text-[#4d8fa2]">64 Live</span></div>
              <div className="space-y-2">
                {students.map((student) => (
                  <button key={student.rollNo} onClick={() => setSelectedStudent(student.name)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${selectedStudent === student.name ? "border-[#a9d0d9] bg-[#f2fafb]" : "border-[#eff1f4] hover:bg-[#fafbfd]"}`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf2f7] text-[11px] font-bold text-[#527f99]">{student.initials}</span>
                    <span className="min-w-0 flex-1"><strong className="block text-xs text-[#344357]">{student.name}</strong><span className="mt-1 block text-[10px] text-[#929baa]">{student.rollNo} · {student.activity}</span></span>
                    <span className="flex flex-col items-end gap-1"><StatusPill status={student.status} /><small className="text-[9px] text-[#a0a8b3]">{student.time}</small></span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[10px] text-[#9aa3af]">Showing 4 preview entries. Full student list requires live session data.</p>
            </div>

            <div className="rounded-2xl border border-[#e8ebf0] bg-white p-5 shadow-[0_5px_18px_rgba(35,46,70,0.03)]">
              <div className="mb-4 flex items-center justify-between"><div><h3 className="text-[15px] font-semibold text-[#314154]">Recent AI Activity</h3><p className="mt-1 text-[11px] text-[#8b95a3]">Latest proctoring events</p></div><button onClick={() => setShowAllActivity((v) => !v)} className="text-[11px] font-semibold text-[#4d8fa2]">{showAllActivity ? "Show less" : "View All"}</button></div>
              <div className="space-y-4">
                {visibleActivities.map((activity) => (
                  <div key={activity.id} className="flex gap-3">
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${activity.level === "normal" ? "bg-[#eaf7f0] text-[#39845f]" : activity.level === "warning" ? "bg-[#fff6e5] text-[#bd8425]" : "bg-[#fff0f1] text-[#c65c68]"}`}>{activity.level === "normal" ? "✓" : "!"}</span>
                    <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-[#344357]">{activity.title}</p><p className="mt-1 text-[10px] leading-4 text-[#8994a2]">{activity.detail}</p><p className="mt-1 text-[9px] text-[#a4acb7]">{activity.time}</p></div>
                  </div>
                ))}
              </div>
              <p className="mt-4 rounded-lg bg-[#fffaf0] p-3 text-[10px] leading-5 text-[#98763d]">Preview events only. Actual AI alerts will populate when the proctoring events endpoint is connected.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e8ebf0] bg-white p-5 shadow-[0_5px_18px_rgba(35,46,70,0.03)]">
            <div className="mb-4"><h3 className="text-[15px] font-semibold text-[#314154]">AI Monitoring Status</h3><p className="mt-1 text-[11px] text-[#8b95a3]">Service connectivity</p></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl bg-[#f7f9fb] p-4"><div><p className="text-xs font-semibold text-[#344357]">Vision AI</p><p className="mt-1 text-[10px] text-[#929baa]">Face / object detection service</p></div><span className="rounded-full bg-[#fff6e5] px-3 py-1.5 text-[10px] font-semibold text-[#a77a2b]">Status unknown</span></div>
              <div className="flex items-center justify-between rounded-xl bg-[#f7f9fb] p-4"><div><p className="text-xs font-semibold text-[#344357]">Screen AI</p><p className="mt-1 text-[10px] text-[#929baa]">Browser activity monitoring</p></div><span className="rounded-full bg-[#fff6e5] px-3 py-1.5 text-[10px] font-semibold text-[#a77a2b]">Status unknown</span></div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
