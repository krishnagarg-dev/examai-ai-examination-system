
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { PreExamVerification } from "../../../../../features/components/PreExamVerification";
import { ProctoringPanel } from "../../../../../features/components/ProctoringPanel";
import { useProctoring } from "../../../../../features/hooks/useProctoring";
import { useExamTimer } from "../../../../../hooks/useExamTimer";

type QuestionOption = {
  text: string;
  value: string;
};

type ExamQuestion = {
  questionId: {
    _id: string;
    question: string;
    type: "MCQ" | "Descriptive";
    options: QuestionOption[];
  };
  marks: number;
  order: number;
};

type ExamData = {
  _id: string;
  title: string;
  duration: number;
  questions: ExamQuestion[];
};

type QuestionData = {
  id: string;
  question: string;
  type: "MCQ" | "Descriptive";
  options: QuestionOption[];
  marks: number;
};

const formatTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
};

export default function ExamAttemptPage() {
  const { examId } = useParams<{ examId: string }>();
  const router = useRouter();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const submissionStartedRef = useRef(false);

  const [exam, setExam] = useState<ExamData | null>(null);
  const [attemptId, setAttemptId] = useState("");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [review, setReview] = useState<string[]>([]);

  const proctor = useProctoring(videoRef, true);

  const questions: QuestionData[] = (exam?.questions ?? [])
    .filter((item) => item.questionId?._id)
    .sort((a, b) => a.order - b.order)
    .map((item) => ({
      id: item.questionId._id,
      question: item.questionId.question,
      type: item.questionId.type,
      options: item.questionId.options ?? [],
      marks: item.marks,
    }));

  const submit = useCallback(async () => {
    if (submissionStartedRef.current || !attemptId) return;

    submissionStartedRef.current = true;
    setSubmitting(true);
    setError("");

    proctor.stop();

    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }

    try {
      const response = await fetch(
        `/api/attempts/${attemptId}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            answers: Object.entries(answers).map(
              ([questionId, answer]) => ({
                questionId,
                answer,
              }),
            ),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Exam submission failed");
      }

      router.replace(`/student/exams/${examId}/submit`);
    } catch (err) {
      submissionStartedRef.current = false;
      setSubmitting(false);

      setError(
        err instanceof Error
          ? err.message
          : "Exam submission failed",
      );
    }
  }, [answers, attemptId, examId, proctor.stop, router]);

  const onExpire = useCallback(() => {
    void submit();
  }, [submit]);

  const timeLeft = useExamTimer(
    (exam?.duration ?? 120) * 60,
    started && proctor.verified && !proctor.terminated,
    onExpire,
  );

  useEffect(() => {
    let cancelled = false;

    async function loadExam() {
      try {
        const response = await fetch(`/api/exams/${examId}`, {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data?.message || "Failed to load examination",
          );
        }

        if (!cancelled) {
          setExam(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load examination",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadExam();

    return () => {
      cancelled = true;
    };
  }, [examId]);

  const begin = useCallback(async () => {
    if (
      !proctor.verified ||
      proctor.terminated ||
      submissionStartedRef.current ||
      starting
    ) {
      return;
    }

    setStarting(true);
    setError("");

    try {
      const response = await fetch("/api/attempts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ examId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || "Unable to start examination",
        );
      }

      const id = data?._id || data?.id;

      if (!id) {
        throw new Error("Attempt ID was not returned by server");
      }

      setAttemptId(id);

      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // Fullscreen may be blocked by the browser.
      }

      setStarted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start examination",
      );
    } finally {
      setStarting(false);
    }
  }, [examId, proctor.terminated, proctor.verified, starting]);

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center">
        Loading examination...
      </main>
    );
  }

  if (error && !exam) {
    return (
      <main className="grid min-h-screen place-items-center p-5">
        <div className="rounded-2xl bg-white p-8">{error}</div>
      </main>
    );
  }

  if (!exam) {
    return (
      <main className="grid min-h-screen place-items-center">
        Examination unavailable
      </main>
    );
  }

  if (!questions.length) {
    return (
      <main className="grid min-h-screen place-items-center p-5">
        <div className="rounded-2xl bg-white p-8">
          No questions are available for this examination.
        </div>
      </main>
    );
  }

  if (!started) {
    return (
      <div>
        <PreExamVerification
          videoRef={videoRef}
          stream={proctor.cameraStream}
          progress={proctor.verificationProgress}
          cameraActive={proctor.cameraActive}
          modelsReady={proctor.modelsReady}
          faceStatus={proctor.faceStatus}
          objectStatus={proctor.objectStatus}
          cameraError={proctor.cameraError}
        />

        {error && (
          <p className="fixed inset-x-0 bottom-20 z-30 text-center text-sm text-red-600">
            {error}
          </p>
        )}

        {proctor.verified && (
          <div className="fixed inset-x-0 bottom-6 z-20 flex justify-center">
            <button
              onClick={begin}
              disabled={starting}
              className="rounded-xl bg-[#63a8b9] px-7 py-3 text-sm font-semibold text-white shadow-lg disabled:opacity-60"
            >
              {starting ? "Starting..." : "Start Examination →"}
            </button>
          </div>
        )}
      </div>
    );
  }

  const q = questions[current];

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <header className="flex items-center justify-between border-b bg-white px-7 py-4">
        <div>
          <b>✦ ExamAI</b>
          <p className="text-[9px] text-[#8b94a3]">
            Live Examination
          </p>
        </div>

        <div className="text-center">
          <p className="text-[10px] text-[#8b94a3]">
            {exam.title}
          </p>
          <h2 className="text-xl font-bold text-[#d66b75]">
            {formatTime(timeLeft)}
          </h2>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span
            className={`h-2 w-2 rounded-full ${
              proctor.cameraActive
                ? "bg-green-500"
                : "bg-red-500"
            }`}
          />
          {proctor.cameraActive ? "Camera Active" : "Camera Off"}

          <span className="rounded-full bg-[#fff4f5] px-3 py-1.5 font-semibold text-[#d66b75]">
            ⚠ {proctor.violations} / 3
          </span>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-73px)]">
        <section className="flex-1 p-8">
          <div className="mx-auto max-w-4xl rounded-3xl border bg-white p-8">
            <div className="flex justify-between">
              <span className="rounded-full bg-[#eef8fa] px-3 py-1.5 text-[11px] font-semibold text-[#63a8b9]">
                Question {current + 1} of {questions.length}
              </span>

              {review.includes(q.id) && (
                <span className="text-[11px] font-semibold text-[#c38c21]">
                  ★ Marked for Review
                </span>
              )}
            </div>

            <div className="mt-5 flex items-center gap-3 text-xs text-[#8b94a3]">
              <span>{q.type}</span>
              <span>•</span>
              <span>{q.marks} marks</span>
            </div>

            <h2 className="mt-5 text-[22px] font-semibold leading-relaxed">
              {q.question}
            </h2>

            {q.type === "MCQ" ? (
              <div className="mt-7 space-y-3">
                {q.options.map((option, index) => (
                  <button
                    key={option.value}
                    onClick={() =>
                      setAnswers((previous) => ({
                        ...previous,
                        [q.id]: option.value,
                      }))
                    }
                    className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left text-sm ${
                      answers[q.id] === option.value
                        ? "border-[#63a8b9] bg-[#eef8fa]"
                        : "border-[#e8eaf0] hover:border-[#63a8b9]"
                    }`}
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full border text-xs font-semibold">
                      {String.fromCharCode(65 + index)}
                    </span>
                    {option.text}
                  </button>
                ))}
              </div>
            ) : (
              <textarea
                value={answers[q.id] || ""}
                onChange={(event) =>
                  setAnswers((previous) => ({
                    ...previous,
                    [q.id]: event.target.value,
                  }))
                }
                placeholder="Write your answer here..."
                rows={8}
                className="mt-7 w-full rounded-2xl border border-[#e8eaf0] p-4 text-sm outline-none focus:border-[#63a8b9]"
              />
            )}

            <div className="mt-8 flex flex-wrap justify-between gap-3 border-t pt-6">
              <button
                disabled={current === 0 || submitting}
                onClick={() =>
                  setCurrent((value) => value - 1)
                }
                className="rounded-xl border px-4 py-2.5 text-sm disabled:opacity-40"
              >
                ← Previous
              </button>

              <button
                disabled={submitting}
                onClick={() =>
                  setReview((items) =>
                    items.includes(q.id)
                      ? items.filter((id) => id !== q.id)
                      : [...items, q.id],
                  )
                }
                className="rounded-xl bg-[#fff7e7] px-4 py-2.5 text-sm font-semibold text-[#c38c21]"
              >
                ☆ Mark for Review
              </button>

              {current === questions.length - 1 ? (
                <button
                  disabled={submitting}
                  onClick={() => void submit()}
                  className="rounded-xl bg-[#d66b75] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Exam"}
                </button>
              ) : (
                <button
                  disabled={submitting}
                  onClick={() =>
                    setCurrent((value) => value + 1)
                  }
                  className="rounded-xl bg-[#63a8b9] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Save & Next →
                </button>
              )}
            </div>

            {error && (
              <p className="mt-4 text-sm text-red-600">{error}</p>
            )}
          </div>
        </section>

        <aside className="w-[320px] border-l bg-white p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-bold">
              AI Live Proctoring
            </h2>
            <span className="text-[10px] font-semibold text-green-600">
              ● LIVE
            </span>
          </div>

          <ProctoringPanel
            videoRef={videoRef}
            stream={proctor.cameraStream}
            cameraActive={proctor.cameraActive}
            cameraError={proctor.cameraError}
            faceBox={proctor.faceBox}
            landmarks={proctor.landmarks}
            objects={proctor.objects}
            faceStatus={proctor.faceStatus}
            objectStatus={proctor.objectStatus}
          />

          <div className="mt-6 border-t pt-5">
            <h3 className="font-bold">Question Palette</h3>
            <p className="mt-1 text-[11px] text-[#8b94a3]">
              Navigate between questions
            </p>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {questions.map((item, index) => (
                <button
                  key={item.id}
                  onClick={() => setCurrent(index)}
                  className={`h-10 rounded-lg text-sm font-semibold ${
                    current === index
                      ? "bg-[#63a8b9] text-white"
                      : review.includes(item.id)
                        ? "bg-[#fff1cc] text-[#c38c21]"
                        : answers[item.id] !== undefined
                          ? "bg-[#e7f6ef] text-[#4f9b70]"
                          : "bg-[#f4f6f9] text-[#7d8796]"
                  }`}
                >
                  {index + 1}
                </button>
              ))}
            </div>

            <button
              disabled={submitting}
              onClick={() => void submit()}
              className="mt-5 w-full rounded-xl bg-[#d66b75] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Examination"}
            </button>
          </div>
        </aside>
      </div>

      {proctor.showWarning && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#fff1f2] text-2xl">
              ⚠️
            </div>

            <h2 className="mt-4 text-xl font-bold text-[#d66b75]">
              {proctor.terminated
                ? "Examination Terminated"
                : "Proctoring Violation Detected"}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-[#687384]">
              {proctor.warning}
            </p>

            <div className="mt-5 rounded-xl bg-[#fff7f7] p-3 text-xs text-[#d66b75]">
              Total Violations: {proctor.violations} / 3
            </div>

            {proctor.terminated ? (
              <div className="mt-5 rounded-xl bg-[#fff1f2] p-3 text-sm font-semibold text-[#d66b75]">
                Examination is being submitted automatically...
              </div>
            ) : (
              <button
                onClick={() => {
                  proctor.setShowWarning(false);
                  proctor.setWarning("");
                }}
                className="mt-5 w-full rounded-xl border px-4 py-3 text-sm font-semibold"
              >
                Continue
              </button>
            )}
          </div>
        </div>
      )}

      {proctor.terminated && <AutoSubmit onSubmit={submit} />}
    </main>
  );
}

function AutoSubmit({ onSubmit }: { onSubmit: () => void }) {
  useEffect(() => {
    const timerId = window.setTimeout(onSubmit, 2500);
    return () => window.clearTimeout(timerId);
  }, [onSubmit]);

  return null;
}
