
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type StudentResult = {
  _id: string;
  score: number;
  finalScore: number | null;
  submittedAt?: string;
  examId?: {
    _id: string;
    title: string;
    code?: string;
    subject?: string;
    totalMarks?: number;
  };
};

const navItems = [
  { icon: "⌂", label: "Dashboard", href: "/student/dashboard" },
  { icon: "▣", label: "My Exams", href: "/student/exams" },
  { icon: "▥", label: "Results", href: "/student/results" },
];

export default function StudentResults() {
  const pathname = usePathname();
  const router = useRouter();

  const [results, setResults] = useState<StudentResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleLogout = () => {
    localStorage.removeItem("examai-auth");
    router.push("/student/login");
  };

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/results/student", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load results");
      }

      setResults(Array.isArray(data) ? data : data.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load results",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 flex h-screen w-[280px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-[17px] py-[30px]">
          <div className="flex items-center gap-[14px] border-b border-[#eef0f4] pb-[30px]">
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[15px] bg-[#63a8b9] text-[22px] text-white">
              ✦
            </div>
            <div>
              <h2 className="text-[20px] font-bold">ExamAI</h2>
              <span className="mt-[2px] block text-[10px] text-[#8b94a3]">
                Student Portal
              </span>
            </div>
          </div>

          <div className="mt-[30px] px-[12px] text-[11px] font-bold tracking-[1.3px] text-[#8c95a4]">
            MAIN MENU
          </div>

          <nav className="mt-[14px] space-y-[8px]">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-[17px] rounded-[14px] px-[18px] py-[16px] text-[14px] font-medium transition-all ${
                  pathname === item.href
                    ? "bg-[#63a8b9] text-white"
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
              <Link href="/student/profile" className="block rounded-[14px] px-[18px] py-[15px] text-sm text-[#667386] hover:bg-[#f6f8fb]">
                ◌　Profile
              </Link>
              <Link href="/student/settings" className="block rounded-[14px] px-[18px] py-[15px] text-sm text-[#667386] hover:bg-[#f6f8fb]">
                ⚙　Settings
              </Link>
              <button onClick={handleLogout} className="w-full rounded-[14px] px-[18px] py-[15px] text-left text-sm text-[#d66b75] hover:bg-[#fff4f5]">
                ↪　Logout
              </button>
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1 p-[38px]">
          <div className="mb-[34px]">
            <p className="mb-[7px] text-[12px] font-semibold tracking-[1px] text-[#63a8b9]">
              STUDENT PERFORMANCE
            </p>
            <h1 className="text-[30px] font-bold">My Results</h1>
            <p className="mt-[8px] text-[14px] text-[#7d8796]">
              Review your officially published examination results.
            </p>
          </div>

          {loading ? (
            <div className="rounded-[22px] border bg-white px-6 py-16 text-center text-sm text-gray-500">
              Loading your results...
            </div>
          ) : error ? (
            <div className="rounded-[22px] border bg-white px-6 py-16 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button onClick={loadResults} className="mt-5 rounded-xl bg-[#63a8b9] px-5 py-2.5 text-sm font-semibold text-white">
                Try again
              </button>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-[22px] border border-[#e8eaf0] bg-white px-[24px] py-[64px] text-center">
              <div className="mx-auto flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#eef8fa] text-[28px] text-[#63a8b9]">
                ▤
              </div>
              <h2 className="mt-[20px] text-[20px] font-bold">
                No published results yet
              </h2>
              <p className="mx-auto mt-[10px] max-w-[520px] text-[14px] leading-6 text-[#7d8796]">
                Your submitted examination results will appear here once your
                teacher has reviewed and officially published them.
              </p>
              <Link href="/student/exams" className="mt-[26px] inline-flex rounded-[12px] bg-[#63a8b9] px-[22px] py-[12px] text-[13px] font-semibold text-white">
                View My Exams
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {results.map((result) => {
                const total = result.examId?.totalMarks ?? 0;
                const obtained = result.finalScore ?? result.score ?? 0;
                const percentage =
                  total > 0 ? (obtained / total) * 100 : null;

                return (
                  <div key={result._id} className="rounded-[20px] border border-[#e8eaf0] bg-white p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="text-lg font-bold">
                          {result.examId?.title || "Examination"}
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                          {result.examId?.subject || result.examId?.code || "Exam"}
                        </p>
                        {result.submittedAt && (
                          <p className="mt-2 text-xs text-gray-400">
                            Submitted: {new Date(result.submittedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                        Published
                      </span>
                    </div>

                    <div className="mt-5 grid gap-4 rounded-xl bg-[#f7f8fc] p-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-gray-500">Obtained marks</p>
                        <p className="mt-1 text-xl font-bold">
                          {obtained} / {total || "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Percentage</p>
                        <p className="mt-1 text-xl font-bold">
                          {percentage === null ? "—" : `${percentage.toFixed(1)}%`}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Result status</p>
                        <p className="mt-1 text-xl font-bold text-green-700">
                          Declared
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
