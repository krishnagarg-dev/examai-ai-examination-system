
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import TeacherLayout from "../../../components/teacher/TeacherLayout";
import {
  BookOpen, CalendarDays, Clock3, FileText, Plus,
  Save, ShieldCheck, Search, Loader2, X, CheckCircle2,
} from "lucide-react";

type Question = {
  _id: string;
  question: string;
  subject: string;
  type: "MCQ" | "Descriptive";
  difficulty: string;
  marks: number;
  options?: { text: string; value: string }[];
};

type SelectedQuestion = {
  questionId: string;
  marks: number;
};

export default function CreateExamPage() {
  const router = useRouter();

  const [editId, setEditId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selected, setSelected] = useState<SelectedQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [loadingExam, setLoadingExam] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [questionSearch, setQuestionSearch] = useState("");
  const [questionSubject, setQuestionSubject] = useState("All");

  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [examDate, setExamDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState(120);
  const [instructions, setInstructions] = useState("");

  const [proctoring, setProctoring] = useState(true);
  const [camera, setCamera] = useState(true);
  const [tabSwitch, setTabSwitch] = useState(true);
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [negativeMarks, setNegativeMarks] = useState(0);

  const loadQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    try {
      const response = await fetch("/api/questions", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load question bank");
      }

      const records = Array.isArray(data)
        ? data
        : data.questions || data.data || [];

      setQuestions(records);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Question loading failed");
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("edit");
    if (!id) return;

    setEditId(id);
    setLoadingExam(true);

    const loadDraft = async () => {
      try {
        const response = await fetch(`/api/exams/${id}`, {
          cache: "no-store",
          credentials: "same-origin",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load draft");
        }

        const exam = data.exam || data;

        if (exam.status !== "draft") {
          throw new Error("Only draft examinations can be edited.");
        }

        setTitle(exam.title || "");
        setCode(exam.code || "");
        setDepartment(exam.department || "");
        setSemester(exam.semester || "");
        setInstructions(exam.description || "");
        setDuration(exam.duration || 120);

        const start = new Date(exam.startTime);
        if (!Number.isNaN(start.getTime())) {
          const pad = (n: number) => String(n).padStart(2, "0");

          setExamDate(
            `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`,
          );
          setStartTime(
            `${pad(start.getHours())}:${pad(start.getMinutes())}`,
          );
        }

        setSelected(
          (exam.questions || []).map((item: any) => ({
            questionId: item.questionId?._id || item.questionId,
            marks: item.marks,
          })),
        );

        setProctoring(exam.proctoringEnabled ?? true);
        setCamera(exam.cameraMonitoring ?? true);
        setTabSwitch(exam.tabSwitchDetection ?? true);
        setNegativeMarking(exam.negativeMarkingEnabled ?? false);
        setNegativeMarks(exam.negativeMarks ?? 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load draft");
      } finally {
        setLoadingExam(false);
      }
    };

    loadDraft();
  }, []);

  const selectedMarks = selected.reduce((sum, item) => sum + item.marks, 0);

  const filteredQuestions = questions.filter(
    question =>
      question.question.toLowerCase().includes(questionSearch.toLowerCase()) &&
      (questionSubject === "All" || question.subject === questionSubject),
  );

  const subjects = Array.from(new Set(questions.map(q => q.subject)));

  const toggleQuestion = (question: Question) => {
    setSelected(current => {
      if (current.some(item => item.questionId === question._id)) {
        return current.filter(item => item.questionId !== question._id);
      }
      return [
        ...current,
        { questionId: question._id, marks: question.marks || 1 },
      ];
    });
  };

  const updateMarks = (id: string, marks: number) => {
    setSelected(current =>
      current.map(item =>
        item.questionId === id
          ? { ...item, marks: Math.max(1, marks || 1) }
          : item,
      ),
    );
  };

  const saveExam = async (status: "draft" | "scheduled") => {
    if (submitting) return;
    setError("");

    if (
      !title.trim() ||
      !code.trim() ||
      !department ||
      !semester ||
      !examDate ||
      !startTime ||
      duration < 1
    ) {
      setError("Please complete all required examination details.");
      return;
    }

    if (negativeMarking && negativeMarks < 0) {
      setError("Negative marks cannot be less than zero.");
      return;
    }

    const start = new Date(`${examDate}T${startTime}:00`);

    if (Number.isNaN(start.getTime())) {
      setError("Invalid examination date or time.");
      return;
    }

    const end = new Date(start.getTime() + duration * 60000);

    if (status === "scheduled") {
      if (selected.length === 0) {
        setError("Select questions before publishing the examination.");
        return;
      }

      if (selectedMarks < 1) {
        setError("Total marks must be at least 1.");
        return;
      }

      if (start <= new Date()) {
        setError("Choose a future date and time to publish the exam.");
        return;
      }
    }

    const payload = {
      title: title.trim(),
      code: code.trim().toUpperCase(),
      subject: title.trim(),
      department,
      semester,
      description: instructions.trim() || `${department} examination - ${semester}`,
      duration,
      totalMarks: Math.max(1, selectedMarks),
      totalQuestions: selected.length || 1,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      status,
      questions: selected.map((item, index) => ({
        questionId: item.questionId,
        marks: item.marks,
        order: index,
      })),
      proctoringEnabled: proctoring,
      cameraMonitoring: proctoring && camera,
      tabSwitchDetection: proctoring && tabSwitch,
      negativeMarkingEnabled: negativeMarking,
      negativeMarks: negativeMarking ? negativeMarks : 0,
    };

    setSubmitting(true);

    try {
      const response = await fetch(
        editId ? `/api/exams/${editId}` : "/api/exams",
        {
          method: editId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Unable to save examination",
        );
      }

      alert(
        editId
          ? status === "draft"
            ? "Draft updated successfully!"
            : "Examination published successfully!"
          : status === "draft"
            ? "Exam saved as draft!"
            : "Exam published successfully!",
      );

      router.push("/teacher/exams");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save exam");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <TeacherLayout
      title={editId ? "Edit Examination Draft" : "Create Examination"}
      subtitle="Configure your exam and manually select its questions."
    >
      <div className="mb-5">
        <Link
          href="/teacher/exams"
          className="inline-flex items-center gap-2 rounded-xl border border-[#e8eaf0] bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
        >
          <span aria-hidden="true">←</span> Back to My Exams
        </Link>
      </div>
          {error && (
            <div className="mt-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <span>{error}</span>
              <button onClick={() => setError("")}>
                <X size={17} />
              </button>
            </div>
          )}

          {loadingExam ? (
            <div className="flex items-center justify-center gap-3 py-24 text-sm text-gray-500">
              <Loader2 className="animate-spin text-[#716bb0]" />
              Loading examination draft...
            </div>
          ) : (
            <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
              <div className="space-y-6">
                <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-7">
                  <div className="mb-6 flex items-center gap-3">
                    <FileText className="text-[#716bb0]" />
                    <div>
                      <h2 className="font-bold">Basic Examination Details</h2>
                      <p className="text-xs text-gray-400">
                        Set the exam identity and schedule.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Examination Title">
                      <input
                        required
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        placeholder="e.g. Data Structures"
                      />
                    </Field>

                    <Field label="Subject Code">
                      <input
                        required
                        value={code}
                        onChange={e => setCode(e.target.value)}
                        placeholder="e.g. MCA-301"
                      />
                    </Field>

                    <Field label="Department">
                      <select
                        required
                        value={department}
                        onChange={e => setDepartment(e.target.value)}
                      >
                        <option value="">Select Department</option>
                        <option>MCA</option>
                        <option>BCA</option>
                        <option>B.Tech</option>
                      </select>
                    </Field>

                    <Field label="Semester">
                      <select
                        required
                        value={semester}
                        onChange={e => setSemester(e.target.value)}
                      >
                        <option value="">Select Semester</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                          <option key={n}>Semester {n}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Examination Date">
                      <input
                        required
                        type="date"
                        value={examDate}
                        onChange={e => setExamDate(e.target.value)}
                      />
                    </Field>

                    <Field label="Start Time">
                      <input
                        required
                        type="time"
                        value={startTime}
                        onChange={e => setStartTime(e.target.value)}
                      />
                    </Field>

                    <Field label="Duration (Minutes)">
                      <input
                        required
                        type="number"
                        min="1"
                        value={duration}
                        onChange={e => setDuration(Number(e.target.value))}
                      />
                    </Field>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-7">
                  <div className="mb-5 flex items-center gap-3">
                    <BookOpen className="text-[#716bb0]" />
                    <div>
                      <h2 className="font-bold">Select Examination Questions</h2>
                      <p className="text-xs text-gray-400">
                        You control the exact questions and their marks.
                      </p>
                    </div>
                  </div>

                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f5f4fb] p-4">
                    <div>
                      <p className="text-xs text-gray-500">Questions selected</p>
                      <p className="text-2xl font-bold text-[#716bb0]">
                        {selected.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Total marks</p>
                      <p className="text-2xl font-bold text-[#716bb0]">
                        {selectedMarks}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected([])}
                      className="text-xs font-semibold text-red-500 hover:underline"
                    >
                      Clear selection
                    </button>
                  </div>

                  <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                    <div className="flex flex-1 items-center gap-2 rounded-xl border px-3">
                      <Search size={16} className="text-gray-400" />
                      <input
                        value={questionSearch}
                        onChange={e => setQuestionSearch(e.target.value)}
                        placeholder="Search question bank..."
                        className="w-full py-3 text-sm outline-none"
                      />
                    </div>

                    <select
                      value={questionSubject}
                      onChange={e => setQuestionSubject(e.target.value)}
                      className="rounded-xl border bg-white px-3 py-3 text-sm"
                    >
                      <option value="All">All Subjects</option>
                      {subjects.map(s => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  {loadingQuestions ? (
                    <div className="flex justify-center py-12">
                      <Loader2 className="animate-spin text-[#716bb0]" />
                    </div>
                  ) : filteredQuestions.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-8 text-center text-sm text-gray-400">
                      {questions.length === 0
                        ? "Your Question Bank is empty. Add questions first."
                        : "No matching questions found."}
                      <Link
                        href="/teacher/questions"
                        className="mt-3 block font-semibold text-[#716bb0] hover:underline"
                      >
                        Open Question Bank
                      </Link>
                    </div>
                  ) : (
                    <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
                      {filteredQuestions.map((q, index) => {
                        const chosen = selected.find(
                          item => item.questionId === q._id,
                        );

                        return (
                          <div
                            key={q._id}
                            className={`rounded-xl border p-4 ${
                              chosen
                                ? "border-[#716bb0] bg-[#f9f8ff]"
                                : "border-gray-100"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={!!chosen}
                                onChange={() => toggleQuestion(q)}
                                className="mt-1 h-4 w-4 accent-[#716bb0]"
                              />

                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold">
                                  {index + 1}. {q.question}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-gray-500">
                                  <span className="rounded-full bg-gray-100 px-2 py-1">
                                    {q.subject}
                                  </span>
                                  <span className="rounded-full bg-purple-50 px-2 py-1 text-purple-600">
                                    {q.type}
                                  </span>
                                  <span className="rounded-full bg-gray-100 px-2 py-1">
                                    {q.difficulty}
                                  </span>
                                </div>
                              </div>

                              {chosen && (
                                <div className="w-20 shrink-0">
                                  <label className="text-[10px] text-gray-500">
                                    Marks
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={chosen.marks}
                                    onChange={e =>
                                      updateMarks(q._id, Number(e.target.value))
                                    }
                                    className="mt-1 w-full rounded-lg border p-2 text-sm"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="mt-4 text-xs text-gray-400">
                    Select each question individually. Question count and marks
                    are controlled by your selection.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-7">
                  <div className="mb-4 flex items-center gap-3">
                    <FileText className="text-[#716bb0]" />
                    <h2 className="font-bold">Student Instructions</h2>
                  </div>
                  <textarea
                    value={instructions}
                    onChange={e => setInstructions(e.target.value)}
                    rows={5}
                    placeholder="Enter examination instructions..."
                    className="w-full rounded-xl border p-4 text-sm outline-none focus:border-[#716bb0]"
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5">
                  <h2 className="font-bold">Exam Summary</h2>
                  <div className="mt-5 space-y-4 text-sm">
                    <Summary
                      icon={<CalendarDays size={17} />}
                      label="Date"
                      value={examDate || "Not selected"}
                    />
                    <Summary
                      icon={<Clock3 size={17} />}
                      label="Duration"
                      value={`${duration} minutes`}
                    />
                    <Summary
                      icon={<BookOpen size={17} />}
                      label="Selected questions"
                      value={String(selected.length)}
                    />
                    <Summary
                      icon={<CheckCircle2 size={17} />}
                      label="Total marks"
                      value={String(selectedMarks)}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="text-[#716bb0]" />
                    <h2 className="font-bold">AI Proctoring</h2>
                  </div>

                  <div className="mt-5 space-y-4">
                    <Toggle
                      label="Enable AI Proctoring"
                      description="Monitor student behaviour."
                      value={proctoring}
                      onChange={setProctoring}
                    />
                    <Toggle
                      label="Camera Monitoring"
                      description="Detect face absence and multiple faces."
                      value={camera}
                      onChange={setCamera}
                      disabled={!proctoring}
                    />
                    <Toggle
                      label="Tab Switch Detection"
                      description="Detect browser tab changes."
                      value={tabSwitch}
                      onChange={setTabSwitch}
                      disabled={!proctoring}
                    />
                    <Toggle
                      label="Negative Marking"
                      description="Deduct marks for incorrect answers."
                      value={negativeMarking}
                      onChange={setNegativeMarking}
                    />

                    {negativeMarking && (
                      <Field label="Deduction per incorrect answer">
                        <input
                          type="number"
                          min="0"
                          step="0.25"
                          value={negativeMarks}
                          onChange={e =>
                            setNegativeMarks(Number(e.target.value))
                          }
                        />
                      </Field>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5">
                  <p className="mb-3 text-xs text-gray-500">
                    Save your work or publish the examination when ready.
                  </p>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => saveExam("draft")}
                    className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#716bb0] py-3 text-sm font-semibold text-[#716bb0] hover:bg-[#f7f6fc] disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}
                    {editId ? "Update Draft" : "Save as Draft"}
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => saveExam("scheduled")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#716bb0] py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Plus size={17} />
                    )}
                    Publish Examination
                  </button>

                  <p className="mt-3 text-center text-[10px] text-gray-400">
                    Students can access only published examinations.
                  </p>
                </div>
              </div>
            </div>
          )}
    </TeacherLayout>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs font-semibold text-gray-600">
      {label}
      <div className="mt-2 [&_input]:w-full [&_input]:rounded-xl [&_input]:border [&_input]:bg-white [&_input]:p-3 [&_input]:text-sm [&_input]:outline-none [&_input]:focus:border-[#716bb0] [&_select]:w-full [&_select]:rounded-xl [&_select]:border [&_select]:bg-white [&_select]:p-3 [&_select]:text-sm">
        {children}
      </div>
    </label>
  );
}

function Summary({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[#716bb0]">{icon}</span>
      <div>
        <p className="text-[10px] text-gray-400">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  );
}

function Toggle({
  label,
  description,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        disabled ? "opacity-40" : ""
      }`}
    >
      <div>
        <p className="text-xs font-semibold">{label}</p>
        <p className="mt-1 text-[10px] text-gray-400">{description}</p>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(!value)}
        aria-pressed={value}
        className={`flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition ${
          value ? "justify-end bg-[#716bb0]" : "justify-start bg-gray-300"
        }`}
      >
        <span className="h-4 w-4 rounded-full bg-white shadow" />
      </button>
    </div>
  );
}
