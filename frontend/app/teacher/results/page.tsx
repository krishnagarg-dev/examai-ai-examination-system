
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award, FileText, Search, Eye, RefreshCw, X, Send,
} from "lucide-react";
import TeacherLayout from "../../../components/teacher/TeacherLayout";

type Answer = {
  questionId: string;
  answer: string;
  marksAwarded: number;
  isReviewed: boolean;
};

type Result = {
  _id: string;
  studentId?: {
    _id: string;
    name?: string;
    email?: string;
    rollNo?: string;
  };
  examId?: {
    _id: string;
    title?: string;
    code?: string;
    totalMarks?: number;
    resultsPublished?: boolean;
  };
  answers: Answer[];
  score: number;
  finalScore: number | null;
  reviewStatus: string;
  submittedAt?: string;
};

export default function TeacherResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Result | null>(null);
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState("");

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/results/teacher", {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to load results");
      setResults(Array.isArray(data) ? data : data.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load results");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    return results.filter((result) =>
      `${result.studentId?.name || ""} ${result.studentId?.email || ""} ${result.studentId?.rollNo || ""} ${result.examId?.title || ""}`
        .toLowerCase()
        .includes(term),
    );
  }, [results, search]);

  const pending = results.filter(
    (result) => result.reviewStatus !== "reviewed",
  ).length;

  function openReview(result: Result) {
    setSelected(result);
    const initial: Record<string, number> = {};
    result.answers?.forEach((answer) => {
      initial[answer.questionId] = answer.marksAwarded || 0;
    });
    setMarks(initial);
  }

  async function saveReview() {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(
        `/api/results/teacher/${selected._id}/review`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: selected.answers.map((answer) => ({
              questionId: answer.questionId,
              marksAwarded: Number(marks[answer.questionId] || 0),
            })),
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Review failed");
      setSelected(null);
      await loadResults();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Unable to save review");
    } finally {
      setSaving(false);
    }
  }

  async function publish(examId: string) {
    if (!window.confirm("Publish results for this examination? Students will be able to see their results.")) return;
    setPublishing(examId);
    try {
      const response = await fetch(`/api/results/teacher/${examId}/publish`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Publishing failed");
      await loadResults();
      alert("Results published successfully.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Unable to publish results");
    } finally {
      setPublishing("");
    }
  }

  const examGroups = Array.from(
    new Map(
      results
        .filter((r) => r.examId?._id)
        .map((r) => [r.examId!._id, r.examId!]),
    ).values(),
  );

  return (
    <TeacherLayout
      title="Results"
      subtitle="Review examination submissions, verify marks and publish student results."
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border bg-white p-5">
            <FileText className="text-[#716bb0]" />
            <p className="mt-3 text-2xl font-bold">{results.length}</p>
            <p className="text-sm text-gray-500">Total submissions</p>
          </div>
          <div className="rounded-2xl border bg-white p-5">
            <Award className="text-green-600" />
            <p className="mt-3 text-2xl font-bold">
              {results.length - pending}
            </p>
            <p className="text-sm text-gray-500">Reviewed submissions</p>
          </div>
          <div className="rounded-2xl border bg-white p-5">
            <FileText className="text-amber-600" />
            <p className="mt-3 text-2xl font-bold">{pending}</p>
            <p className="text-sm text-gray-500">Pending review</p>
          </div>
        </div>

        <section className="rounded-2xl border bg-white p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-[#263446]">Student Results</h2>
              <p className="text-sm text-gray-500">
                Review marks before publishing results.
              </p>
            </div>
            <div className="flex gap-2">
              <div className="flex items-center gap-2 rounded-xl border px-3">
                <Search size={16} className="text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student or exam"
                  className="w-full py-2.5 text-sm outline-none"
                />
              </div>
              <button
                onClick={loadResults}
                className="rounded-xl border px-3 text-gray-600"
                title="Refresh"
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {loading ? (
            <p className="py-12 text-center text-sm text-gray-500">Loading submissions...</p>
          ) : filtered.length === 0 ? (
            <div className="py-14 text-center text-sm text-gray-500">
              No submitted examination attempts found.
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[700px] text-left">
                <thead>
                  <tr className="border-b text-xs text-gray-400">
                    <th className="p-3">STUDENT</th>
                    <th className="p-3">EXAM</th>
                    <th className="p-3">SCORE</th>
                    <th className="p-3">REVIEW STATUS</th>
                    <th className="p-3 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((result) => (
                    <tr key={result._id} className="border-b last:border-0">
                      <td className="p-3">
                        <p className="text-sm font-semibold">{result.studentId?.name || "Unknown student"}</p>
                        <p className="text-xs text-gray-400">{result.studentId?.rollNo || result.studentId?.email || "—"}</p>
                      </td>
                      <td className="p-3 text-sm">{result.examId?.title || "Unknown exam"}</td>
                      <td className="p-3 text-sm font-semibold">
                        {result.finalScore ?? result.score ?? 0} / {result.examId?.totalMarks ?? "—"}
                      </td>
                      <td className="p-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          result.reviewStatus === "reviewed"
                            ? "bg-green-50 text-green-700"
                            : "bg-amber-50 text-amber-700"
                        }`}>
                          {result.reviewStatus === "reviewed" ? "Reviewed" : "Pending"}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => openReview(result)}
                          disabled={result.examId?.resultsPublished}
                          className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40"
                        >
                          <Eye size={14} /> Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-bold">Publish examination results</h2>
          <p className="mt-1 text-sm text-gray-500">
            Publishing makes reviewed results visible to students.
          </p>
          <div className="mt-4 space-y-3">
            {examGroups.map((exam) => (
              <div key={exam._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                <div>
                  <p className="text-sm font-semibold">{exam.title}</p>
                  <p className="text-xs text-gray-500">{exam.code || exam._id}</p>
                </div>
                {exam.resultsPublished ? (
                  <span className="text-xs font-semibold text-green-700">Published</span>
                ) : (
                  <button
                    onClick={() => publish(exam._id)}
                    disabled={publishing === exam._id}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#716bb0] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <Send size={14} />
                    {publishing === exam._id ? "Publishing..." : "Publish"}
                  </button>
                )}
              </div>
            ))}
            {examGroups.length === 0 && !loading && (
              <p className="text-sm text-gray-500">No examinations with submissions.</p>
            )}
          </div>
        </section>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold">Review submission</h2>
                <p className="text-sm text-gray-500">{selected.studentId?.name} · {selected.examId?.title}</p>
              </div>
              <button onClick={() => setSelected(null)}><X /></button>
            </div>

            <div className="mt-5 space-y-4">
              {selected.answers?.map((answer, index) => (
                <div key={answer.questionId} className="rounded-xl border p-4">
                  <p className="text-sm font-semibold">Answer {index + 1}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">
                    {answer.answer || "No answer submitted"}
                  </p>
                  <label className="mt-3 block text-xs font-semibold text-gray-500">
                    MARKS AWARDED
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={marks[answer.questionId] ?? 0}
                    onChange={(e) =>
                      setMarks((prev) => ({
                        ...prev,
                        [answer.questionId]: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-28 rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setSelected(null)} className="rounded-lg border px-4 py-2 text-sm">
                Cancel
              </button>
              <button
                onClick={saveReview}
                disabled={saving}
                className="rounded-lg bg-[#716bb0] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save review"}
              </button>
            </div>
          </div>
        </div>
      )}
    </TeacherLayout>
  );
}
