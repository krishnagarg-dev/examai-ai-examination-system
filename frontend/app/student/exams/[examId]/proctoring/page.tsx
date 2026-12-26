
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

export default function ProctoringVerificationPage() {
  const params = useParams<{ examId: string }>();
  const router = useRouter();
  const examId = params.examId;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraStatus, setCameraStatus] = useState("Checking...");
  const [microphoneStatus, setMicrophoneStatus] = useState("Checking...");
  const [faceStatus, setFaceStatus] = useState("Waiting for camera...");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [faceVerified, setFaceVerified] = useState(false);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const startCamera = async () => {
      try {
        setLoading(true);
        setError("");

        if (
          !navigator.mediaDevices ||
          !navigator.mediaDevices.getUserMedia
        ) {
          throw new Error(
            "Camera and microphone access is not supported by this browser."
          );
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: true,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const video = videoRef.current;

        if (!video) {
          throw new Error("Camera preview could not be initialized.");
        }

        video.srcObject = stream;
        video.autoplay = true;
        video.muted = true;
        video.playsInline = true;

        await video.play();

        if (cancelled) return;

        const videoTrack = stream.getVideoTracks()[0];
        const audioTrack = stream.getAudioTracks()[0];

        if (!videoTrack || !videoTrack.enabled) {
          throw new Error("Camera is unavailable.");
        }

        setCameraStatus("Camera connected");
        setMicrophoneStatus(
          audioTrack?.enabled
            ? "Microphone connected"
            : "Microphone unavailable"
        );
        setFaceStatus("Ready for identity verification");
      } catch (err) {
        console.error("[ExamAI] Camera initialization error:", err);

        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Camera or microphone access failed."
        );

        setCameraStatus("Camera unavailable");
        setMicrophoneStatus("Microphone unavailable");
        setFaceStatus("Unable to verify");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      }
    };
  }, []);

  const handleFaceVerification = async () => {
    try {
      setVerificationLoading(true);
      setVerificationMessage("");
      setFaceVerified(false);
      setFaceStatus("Verifying identity...");

      const video = videoRef.current;

      if (
        !video ||
        video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
        !video.videoWidth ||
        !streamRef.current?.getVideoTracks()[0]?.enabled
      ) {
        throw new Error("Camera is not ready. Please retry.");
      }

      const canvas = document.createElement("canvas");
      canvas.width = Math.min(video.videoWidth, 640);
      canvas.height = Math.round(
        (video.videoHeight / video.videoWidth) * canvas.width
      );

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Unable to capture camera frame.");
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const frameData = canvas.toDataURL("image/jpeg", 0.7);

      const response = await fetch("/api/face-identity/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          examId,
          frameData,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.verified !== true) {
        throw new Error(
          data.message || "Face verification failed. Please try again."
        );
      }

      setFaceVerified(true);
      setFaceStatus("Identity verified");
      setVerificationMessage(
        "Your registered face has been successfully verified."
      );
    } catch (err) {
      console.error("[ExamAI] Face verification error:", err);

      setFaceVerified(false);
      setFaceStatus("Verification failed");
      setVerificationMessage(
        err instanceof Error
          ? err.message
          : "Face verification failed. Please try again."
      );
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleStartExam = async () => {
    if (!faceVerified) {
      setVerificationMessage(
        "Please verify your face before starting the examination."
      );
      return;
    }

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch (err) {
      console.warn("[ExamAI] Fullscreen request failed:", err);
    }

    router.push(`/student/exams/${examId}/attempt`);
  };

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <header className="border-b border-[#e8eaf0] bg-white px-[30px] py-[18px]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between">
          <Link
            href={`/student/exams/${examId}`}
            className="text-[14px] font-medium text-[#667386]"
          >
            ← Back to Exam Details
          </Link>

          <div className="flex items-center gap-[10px]">
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-[#63a8b9] text-white">
              ✦
            </div>

            <div>
              <h2 className="text-[16px] font-bold">ExamAI</h2>
              <p className="text-[9px] text-[#8b94a3]">
                AI Proctoring Verification
              </p>
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1200px] px-[25px] py-[45px]">
        <div className="mb-[32px] text-center">
          <p className="text-[11px] font-bold tracking-[1px] text-[#63a8b9]">
            PRE-EXAM VERIFICATION
          </p>

          <h1 className="mt-[10px] text-[30px] font-bold">
            AI Proctoring Check
          </h1>

          <p className="mt-[8px] text-[14px] text-[#7d8796]">
            Verify your registered identity, camera and microphone before
            starting.
          </p>
        </div>

        <div className="grid gap-[28px] lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[24px] border border-[#e8eaf0] bg-white p-[24px]">
            <div className="mb-[18px] flex items-center justify-between">
              <div>
                <h2 className="text-[19px] font-bold">Camera Preview</h2>
                <p className="mt-[5px] text-[12px] text-[#8b94a3]">
                  Make sure your face is clearly visible.
                </p>
              </div>

              <span className="rounded-full bg-[#eef8fa] px-[11px] py-[6px] text-[10px] font-semibold text-[#63a8b9]">
                LIVE
              </span>
            </div>

            <div className="relative aspect-video overflow-hidden rounded-[20px] bg-[#17202b]">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-cover"
              />

              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#17202b] text-[13px] text-white">
                  Connecting to camera...
                </div>
              )}

              {!loading && error && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 p-[30px] text-center text-[13px] text-white">
                  {error}
                </div>
              )}
            </div>

            <p className="mt-[15px] text-center text-[11px] text-[#8b94a3]">
              Your camera feed will be monitored during the examination.
            </p>
          </div>

          <div className="rounded-[24px] border border-[#e8eaf0] bg-white p-[26px]">
            <h2 className="text-[19px] font-bold">
              Verification Status
            </h2>

            <p className="mt-[6px] text-[12px] text-[#8b94a3]">
              Complete all checks before continuing.
            </p>

            <div className="mt-[24px] space-y-[14px]">
              <div className="flex items-center justify-between rounded-[15px] bg-[#f7f8fc] p-[16px]">
                <div>
                  <h3 className="text-[13px] font-semibold">Camera</h3>
                  <p className="mt-[4px] text-[11px] text-[#8b94a3]">
                    Webcam connection
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#63a8b9]">
                  {cameraStatus}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-[15px] bg-[#f7f8fc] p-[16px]">
                <div>
                  <h3 className="text-[13px] font-semibold">Microphone</h3>
                  <p className="mt-[4px] text-[11px] text-[#8b94a3]">
                    Audio monitoring
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#63a8b9]">
                  {microphoneStatus}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-[15px] bg-[#f7f8fc] p-[16px]">
                <div>
                  <h3 className="text-[13px] font-semibold">Face Identity</h3>
                  <p className="mt-[4px] text-[11px] text-[#8b94a3]">
                    Registered face matching
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#63a8b9]">
                  {faceStatus}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-[15px] bg-[#f7f8fc] p-[16px]">
                <div>
                  <h3 className="text-[13px] font-semibold">Environment</h3>
                  <p className="mt-[4px] text-[11px] text-[#8b94a3]">
                    Secure examination setup
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#63a8b9]">
                  Ready
                </span>
              </div>
            </div>

            {error && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-[20px] w-full rounded-[13px] border border-[#63a8b9] px-[20px] py-[12px] text-[13px] font-semibold text-[#63a8b9]"
              >
                Retry Verification
              </button>
            )}

            {!error && !loading && !faceVerified && (
              <button
                type="button"
                onClick={handleFaceVerification}
                disabled={verificationLoading}
                className="mt-[24px] w-full rounded-[13px] bg-[#63a8b9] px-[20px] py-[14px] text-[13px] font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {verificationLoading
                  ? "Verifying Face..."
                  : "Verify My Face"}
              </button>
            )}

            {faceVerified && (
              <button
                type="button"
                onClick={handleStartExam}
                className="mt-[24px] w-full rounded-[13px] bg-[#63a8b9] px-[20px] py-[14px] text-[13px] font-semibold text-white transition hover:opacity-90"
              >
                Start Examination
              </button>
            )}

            {verificationMessage && (
              <p className="mt-[14px] text-center text-[11px] text-[#667386]">
                {verificationMessage}
              </p>
            )}

            <p className="mt-[14px] text-center text-[10px] leading-[1.6] text-[#a0a7b3]">
              Starting the examination means you agree to AI proctoring and
              activity monitoring during the exam.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
