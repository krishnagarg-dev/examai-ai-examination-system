"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type Exam = {
  _id: string;
  title: string;
  code: string;
  subject?: string;
  description?: string;
  duration: number;
  totalMarks: number;
  startTime: string;
  endTime: string;
  status: string;
};


type CurrentExamStatus = "upcoming" | "live" | "completed" | "draft" | "unknown";

function getCurrentExamStatus(exam: Exam): CurrentExamStatus {
  const rawStatus = String(exam.status || "").toLowerCase();

  if (rawStatus === "draft") return "draft";
  if (rawStatus === "completed" || rawStatus === "expired") return "completed";

  const start = new Date(exam.startTime).getTime();
  const end = new Date(exam.endTime).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return "unknown";
  }

  const now = Date.now();
  if (now >= end) return "completed";
  if (now >= start) return "live";
  return "upcoming";
}
export default function ExamDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const examId = params.examId as string;

  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const response = await fetch(
          `/api/exams/${examId}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data?.message || "Failed to fetch exam",
          );
        }

        setExam(data);
      } catch (error) {
        console.error("Failed to fetch exam:", error);
        setExam(null);
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      fetchExam();
    }
  }, [examId]);

  const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "N/A";
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "N/A";
    }

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleStartExam = () => {
    router.push(
      `/student/exams/${examId}/proctoring`,
    );
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
        <p className="text-[14px] text-[#8b94a3]">
          Loading examination...
        </p>
      </main>
    );
  }

  if (!exam) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
        <div className="text-center">
          <h1 className="text-[28px] font-bold text-[#263446]">
            Exam Not Found
          </h1>

          <p className="mt-[8px] text-[13px] text-[#8b94a3]">
            The examination could not be loaded.
          </p>

          <Link
            href="/student/exams"
            className="mt-[18px] inline-block rounded-[12px] bg-[#63a8b9] px-[20px] py-[12px] text-[13px] font-semibold text-white"
          >
            Back to My Exams
          </Link>
        </div>
      </main>
    );
  }

  const currentStatus = getCurrentExamStatus(exam);
  const canStartExam = currentStatus === "live";

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">

      {/* TOP BAR */}
      <header className="border-b border-[#e8eaf0] bg-white px-[30px] py-[18px]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between">

          <Link
            href="/student/exams"
            className="text-[14px] font-medium text-[#667386]"
          >
            ← Back to My Exams
          </Link>

          <div className="flex items-center gap-[10px]">
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-[#63a8b9] text-white">
              ✦
            </div>

            <div>
              <h2 className="text-[16px] font-bold">
                ExamAI
              </h2>

              <p className="text-[9px] text-[#8b94a3]">
                AI Examination System
              </p>
            </div>
          </div>

        </div>
      </header>

      <section className="mx-auto max-w-[1100px] px-[25px] py-[45px]">

        <div className="grid gap-[28px] lg:grid-cols-[1fr_320px]">

          {/* LEFT CONTENT */}
          <div className="space-y-[25px]">

            {/* EXAM HEADER */}
            <div className="rounded-[24px] border border-[#e8eaf0] bg-white p-[30px]">

              <p className="text-[11px] font-bold tracking-[1px] text-[#63a8b9]">
                {currentStatus === "live"
                  ? "LIVE EXAMINATION"
                  : currentStatus === "completed"
                    ? "COMPLETED EXAMINATION"
                    : currentStatus === "upcoming"
                      ? "UPCOMING EXAMINATION"
                      : currentStatus.toUpperCase() + " EXAMINATION"}
              </p>

              <h1 className="mt-[10px] text-[30px] font-bold">
                {exam.title}
              </h1>

              <p className="mt-[7px] text-[14px] text-[#8b94a3]">
                {exam.code}
              </p>

              {exam.subject && (
                <p className="mt-[4px] text-[12px] text-[#8b94a3]">
                  {exam.subject}
                </p>
              )}

              <div className="mt-[28px] grid grid-cols-2 gap-[16px] md:grid-cols-4">

                <div className="rounded-[14px] bg-[#f7f8fc] p-[16px]">
                  <p className="text-[10px] text-[#8b94a3]">
                    DATE
                  </p>

                  <h3 className="mt-[6px] text-[13px] font-semibold">
                    {formatDate(exam.startTime)}
                  </h3>
                </div>

                <div className="rounded-[14px] bg-[#f7f8fc] p-[16px]">
                  <p className="text-[10px] text-[#8b94a3]">
                    TIME
                  </p>

                  <h3 className="mt-[6px] text-[13px] font-semibold">
                    {formatTime(exam.startTime)}
                  </h3>
                </div>

                <div className="rounded-[14px] bg-[#f7f8fc] p-[16px]">
                  <p className="text-[10px] text-[#8b94a3]">
                    DURATION
                  </p>

                  <h3 className="mt-[6px] text-[13px] font-semibold">
                    {exam.duration} Minutes
                  </h3>
                </div>

                <div className="rounded-[14px] bg-[#f7f8fc] p-[16px]">
                  <p className="text-[10px] text-[#8b94a3]">
                    TOTAL MARKS
                  </p>

                  <h3 className="mt-[6px] text-[13px] font-semibold">
                    {exam.totalMarks}
                  </h3>
                </div>

              </div>
            </div>

            {/* EXAM INSTRUCTIONS */}
            <div className="rounded-[24px] border border-[#e8eaf0] bg-white p-[30px]">

              <h2 className="text-[20px] font-bold">
                Examination Instructions
              </h2>

              <div className="mt-[22px] space-y-[16px] text-[13px] leading-[1.7] text-[#667386]">

                {exam.description ? (
                  <p>{exam.description}</p>
                ) : (
                  <>
                    <p>
                      1. Once the examination starts, the
                      timer cannot be paused.
                    </p>

                    <p>
                      2. Your webcam must remain active
                      throughout the examination.
                    </p>

                    <p>
                      3. Leaving fullscreen mode may be
                      recorded as a violation.
                    </p>

                    <p>
                      4. Switching browser tabs or
                      applications may be detected.
                    </p>

                    <p>
                      5. Ensure that you have a stable
                      internet connection before starting.
                    </p>
                  </>
                )}

              </div>
            </div>

            {/* SYSTEM REQUIREMENTS */}
            <div className="rounded-[24px] border border-[#e8eaf0] bg-white p-[30px]">

              <h2 className="text-[20px] font-bold">
                System Requirements
              </h2>

              <div className="mt-[22px] grid gap-[15px] md:grid-cols-2">

                {[
                  "Working webcam",
                  "Stable internet connection",
                  "Latest Chrome or Edge browser",
                  "Camera permission enabled",
                  "Microphone permission enabled",
                  "Fullscreen mode supported",
                ].map((requirement) => (
                  <div
                    key={requirement}
                    className="flex items-center gap-[10px] rounded-[13px] bg-[#f7f8fc] p-[14px] text-[12px] font-medium"
                  >
                    <span className="text-[#63a8b9]">
                      ✓
                    </span>

                    {requirement}
                  </div>
                ))}

              </div>
            </div>

          </div>

          {/* RIGHT SIDE */}
          <aside>

            <div className="sticky top-[25px] rounded-[24px] border border-[#e8eaf0] bg-white p-[26px]">

              <span className={`inline-block rounded-full px-[11px] py-[6px] text-[10px] font-semibold ${
                currentStatus === "live"
                  ? "bg-green-50 text-green-700"
                  : currentStatus === "completed"
                    ? "bg-red-50 text-red-600"
                    : "bg-[#eef8fa] text-[#63a8b9]"
              }`}>
                {currentStatus.toUpperCase()}
              </span>

              <h2 className="mt-[18px] text-[19px] font-bold">
                {currentStatus === "completed"
                  ? "Examination Closed"
                  : currentStatus === "live"
                    ? "Ready to begin?"
                    : currentStatus === "upcoming"
                      ? "Examination Not Started"
                      : "Examination Unavailable"}
              </h2>

              <p className="mt-[8px] text-[12px] leading-[1.7] text-[#8b94a3]">
                {currentStatus === "completed"
                  ? "This examination has ended. You can no longer start or access its verification process."
                  : currentStatus === "live"
                    ? "Your examination is currently live. Verify your camera, microphone and proctoring environment before starting."
                    : currentStatus === "upcoming"
                      ? "This examination has not started yet. Verification will become available during the scheduled examination window."
                      : "This examination is currently unavailable."}
              </p>

              {canStartExam && (
                <button
                  type="button"
                  onClick={handleStartExam}
                  className="mt-[22px] w-full rounded-[13px] bg-[#63a8b9] px-[20px] py-[14px] text-[13px] font-semibold text-white transition hover:opacity-90"
                >
                  Continue to Verification
                </button>
              )}

              <p className="mt-[14px] text-center text-[10px] text-[#a0a7b3]">
                {currentStatus === "completed"
                  ? "Please contact your examination administrator if you believe this is incorrect."
                  : currentStatus === "upcoming"
                    ? "Please return when your examination is scheduled to begin."
                    : currentStatus === "live"
                      ? "Make sure you are ready before continuing."
                      : "Please contact your examination administrator."}
              </p>

            </div>

          </aside>

        </div>
      </section>
    </main>
  );
}