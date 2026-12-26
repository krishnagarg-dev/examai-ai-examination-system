"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen, Edit3, FileQuestion, Plus, Search, Trash2, X, Loader2, Save,
  ChevronDown, RefreshCw,
} from "lucide-react";
import TeacherLayout from "../../../components/teacher/TeacherLayout";

type Question = {
  _id: string;
  question: string;
  subject: string;
  type: "MCQ" | "Descriptive";
  options: { text: string; value: string }[];
  correctAnswer?: string;
  explanation?: string;
  difficulty: "Easy" | "Medium" | "Hard";
  marks: number;
};

const emptyForm = {
  question: "",
  subject: "",
  type: "MCQ" as "MCQ" | "Descriptive",
  options: [
    { text: "", value: "A" },
    { text: "", value: "B" },
    { text: "", value: "C" },
    { text: "", value: "D" },
  ],
  correctAnswer: "A",
  explanation: "",
  difficulty: "Medium" as "Easy" | "Medium" | "Hard",
  marks: 2,
};

export default function TeacherQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/questions", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to load questions");
      }
      const records = Array.isArray(data)
        ? data
        : data.questions || data.data || [];
      setQuestions(records);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load questions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const subjects = useMemo(
    () => ["All", ...Array.from(new Set(questions.map(q => q.subject)))],
    [questions],
  );

  const filteredQuestions = useMemo(
    () =>
      questions.filter(
        q =>
          q.question.toLowerCase().includes(search.toLowerCase()) &&
          (subject === "All" || q.subject === subject) &&
          (difficulty === "All" || q.difficulty === difficulty),
      ),
    [questions, search, subject, difficulty],
  );

  const mcqCount = questions.filter(q => q.type === "MCQ").length;
  const descriptiveCount = questions.filter(q => q.type === "Descriptive").length;

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (question: Question) => {
    setEditingId(question._id);
    setForm({
      question: question.question,
      subject: question.subject,
      type: question.type,
      options: question.options?.length ? question.options : emptyForm.options,
      correctAnswer: question.correctAnswer || "A",
      explanation: question.explanation || "",
      difficulty: question.difficulty,
      marks: question.marks,
    });
    setError("");
    setModalOpen(true);
  };

  const updateOption = (index: number, text: string) => {
    setForm(current => ({
      ...current,
      options: current.options.map((option, i) =>
        i === index ? { ...option, text } : option,
      ),
    }));
  };

  const saveQuestion = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (!form.question.trim() || !form.subject.trim()) {
      setError("Question and subject are required.");
      return;
    }

    if (!Number.isFinite(form.marks) || form.marks < 1) {
      setError("Marks must be at least 1.");
      return;
    }

    if (form.type === "MCQ") {
      if (form.options.length < 2 || form.options.some(o => !o.text.trim())) {
        setError("Enter at least two complete MCQ options.");
        return;
      }
      if (!form.options.some(o => o.value === form.correctAnswer)) {
        setError("Select a valid correct answer.");
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        question: form.question.trim(),
        subject: form.subject.trim(),
        type: form.type,
        options: form.type === "MCQ" ? form.options : [],
        correctAnswer: form.type === "MCQ" ? form.correctAnswer : undefined,
        explanation: form.explanation.trim(),
        difficulty: form.difficulty,
        marks: Number(form.marks),
      };

      const response = await fetch(
        editingId ? `/api/questions/${editingId}` : "/api/questions",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Unable to save question");
      }

      setModalOpen(false);
      await loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this question?")) return;

    setError("");
    try {
      const response = await fetch(`/api/questions/${id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Delete failed");
      }
      await loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <TeacherLayout
      title="Question Bank"
      subtitle="Create, manage and organize your examination questions."
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#716bb0]">
              QUESTION MANAGEMENT
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Maintain your reusable examination question bank.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#716bb0] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Plus size={17} /> Add New Question
          </button>
        </div>

        {error && !modalOpen && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Total Questions",
              value: questions.length,
              icon: <FileQuestion size={21} className="text-[#716bb0]" />,
            },
            {
              label: "MCQ Questions",
              value: mcqCount,
              icon: <BookOpen size={21} className="text-[#8a75c9]" />,
            },
            {
              label: "Descriptive Questions",
              value: descriptiveCount,
              icon: <Edit3 size={21} className="text-[#4e9b6b]" />,
            },
          ].map(stat => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#e8eaf0] bg-white p-5"
            >
              {stat.icon}
              <p className="mt-3 text-2xl font-bold text-[#263446]">{stat.value}</p>
              <p className="mt-1 text-sm text-gray-500">{stat.label}</p>
            </div>
          ))}
        </div>

        <section className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#263446]">All Questions</h2>
              <p className="mt-1 text-sm text-gray-500">
                Search, filter, edit or remove questions.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex items-center gap-2 rounded-xl border border-[#e1e5eb] px-3 sm:w-60">
                <Search size={16} className="shrink-0 text-gray-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search questions..."
                  className="w-full bg-transparent py-3 text-sm outline-none"
                />
              </div>
              <div className="relative">
                <select
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#e1e5eb] bg-white px-3 py-3 pr-9 text-sm outline-none"
                >
                  {subjects.map(s => (
                    <option key={s} value={s}>
                      {s === "All" ? "All Subjects" : s}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
              </div>
              <div className="relative">
                <select
                  value={difficulty}
                  onChange={e => setDifficulty(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#e1e5eb] bg-white px-3 py-3 pr-9 text-sm outline-none"
                >
                  <option value="All">All Levels</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {loading ? (
              <div className="flex justify-center py-12 text-[#716bb0]">
                <Loader2 className="animate-spin" />
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">
                {questions.length === 0
                  ? "No questions added yet. Click Add New Question to get started."
                  : "No questions match your filters."}
                {questions.length === 0 && (
                  <Link
                    href="/teacher/create-exam"
                    className="mt-3 block font-semibold text-[#716bb0] hover:underline"
                  >
                    Go to Create Exam
                  </Link>
                )}
              </div>
            ) : (
              filteredQuestions.map((question, index) => (
                <div
                  key={question._id}
                  className="rounded-xl border border-[#edf0f4] p-4 transition hover:border-[#d7d2ef]"
                >
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="flex min-w-0 gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f0eff9] text-xs font-bold text-[#716bb0]">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold leading-relaxed text-[#263446]">
                          {question.question}
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {[
                            question.subject,
                            question.type,
                            question.difficulty,
                            `${question.marks} Marks`,
                          ].map(tag => (
                            <span
                              key={tag}
                              className="rounded-full bg-[#f2f4f7] px-2.5 py-1 text-xs font-medium text-[#667386]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 pl-12 xl:pl-0">
                      <button
                        type="button"
                        onClick={() => openEdit(question)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#e1e5eb] px-3 py-2 text-xs font-medium text-[#667386] hover:bg-[#f7f8fc]"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteQuestion(question._id)}
                        aria-label="Delete question"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#fde3e5] text-[#d66b75] hover:bg-[#fff4f5]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {!loading && questions.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-xs text-gray-500">
              <span>
                Showing {filteredQuestions.length} of {questions.length} questions
              </span>
              <button
                type="button"
                onClick={loadQuestions}
                className="inline-flex items-center gap-1.5 font-semibold text-[#716bb0] hover:underline"
              >
                <RefreshCw size={13} /> Refresh
              </button>
            </div>
          )}
        </section>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={saveQuestion}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#716bb0]">
                  QUESTION BANK
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#263446]">
                  {editingId ? "Edit Question" : "Add New Question"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="space-y-4">
              <label className="block text-sm font-semibold text-gray-700">
                Question
                <textarea
                  required
                  maxLength={2000}
                  value={form.question}
                  onChange={e => setForm({ ...form, question: e.target.value })}
                  rows={3}
                  className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm font-normal outline-none focus:border-[#716bb0]"
                  placeholder="Enter your question..."
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-700">
                  Subject
                  <input
                    required
                    value={form.subject}
                    onChange={e => setForm({ ...form, subject: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm font-normal outline-none focus:border-[#716bb0]"
                    placeholder="e.g. Data Structures"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-700">
                  Question Type
                  <select
                    value={form.type}
                    onChange={e =>
                      setForm({
                        ...form,
                        type: e.target.value as "MCQ" | "Descriptive",
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm font-normal"
                  >
                    <option value="MCQ">MCQ</option>
                    <option value="Descriptive">Descriptive</option>
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-700">
                  Difficulty
                  <select
                    value={form.difficulty}
                    onChange={e =>
                      setForm({
                        ...form,
                        difficulty: e.target.value as "Easy" | "Medium" | "Hard",
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm font-normal"
                  >
                    <option>Easy</option>
                    <option>Medium</option>
                    <option>Hard</option>
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-700">
                  Marks
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.marks}
                    onChange={e =>
                      setForm({ ...form, marks: Number(e.target.value) })
                    }
                    className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm font-normal"
                  />
                </label>
              </div>

              {form.type === "MCQ" && (
                <div className="rounded-xl border border-gray-200 p-4">
                  <p className="mb-3 text-sm font-semibold text-gray-700">
                    Options and correct answer
                  </p>
                  {form.options.map((option, index) => (
                    <div key={option.value} className="mb-2 flex items-center gap-2">
                      <input
                        type="radio"
                        name="correctAnswer"
                        checked={form.correctAnswer === option.value}
                        onChange={() =>
                          setForm({ ...form, correctAnswer: option.value })
                        }
                        aria-label={`Set option ${option.value} as correct`}
                      />
                      <span className="w-5 text-sm font-semibold">
                        {option.value}.
                      </span>
                      <input
                        required
                        value={option.text}
                        onChange={e => updateOption(index, e.target.value)}
                        placeholder={`Option ${option.value}`}
                        className="min-w-0 flex-1 rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-[#716bb0]"
                      />
                    </div>
                  ))}
                  <p className="mt-2 text-xs text-gray-500">
                    Select the radio button beside the correct answer.
                  </p>
                </div>
              )}

              <label className="block text-sm font-semibold text-gray-700">
                Explanation (optional)
                <textarea
                  value={form.explanation}
                  onChange={e =>
                    setForm({ ...form, explanation: e.target.value })
                  }
                  rows={2}
                  className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm font-normal outline-none focus:border-[#716bb0]"
                  placeholder="Answer explanation..."
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#716bb0] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Question"
                    : "Save Question"}
              </button>
            </div>
          </form>
        </div>
      )}
    </TeacherLayout>
  );
}
