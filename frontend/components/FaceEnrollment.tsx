
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ShieldCheck,
  XCircle,
  Loader2,
} from "lucide-react";

export default function FaceEnrollment() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [frameData, setFrameData] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [registered, setRegistered] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  // Check saved face enrollment status on page load.
  useEffect(() => {
    let cancelled = false;

    const checkEnrollmentStatus = async () => {
      try {
        const response = await fetch("/api/face-identity/status", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to check face registration.");
        }

        if (!cancelled) {
          setRegistered(data.registered === true);
          if (data.registered) {
            setSuccess(true);
            setMessage("Your face is already registered.");
          }
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to check face registration."
          );
        }
      } finally {
        if (!cancelled) setCheckingStatus(false);
      }
    };

    checkEnrollmentStatus();

    return () => {
      cancelled = true;
    };
  }, []);

  // Attach camera stream after video element renders.
  useEffect(() => {
    if (!cameraActive || !videoRef.current || !streamRef.current) return;

    const video = videoRef.current;
    video.srcObject = streamRef.current;

    video.play().catch(() => {
      setMessage("Unable to start camera preview.");
      setSuccess(false);
    });
  }, [cameraActive]);

  // Release camera on unmount.
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const startCamera = async () => {
    setMessage("");
    setFrameData("");
    setSuccess(false);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access is not supported by this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraActive(true);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Camera access denied or unavailable."
      );
    }
  };

  const captureFace = () => {
    const video = videoRef.current;

    if (!video || !video.videoWidth || !video.videoHeight) {
      setMessage("Camera is not ready. Please try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 640 / video.videoWidth);

    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);

    const context = canvas.getContext("2d");

    if (!context) {
      setMessage("Unable to capture image.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    setFrameData(canvas.toDataURL("image/jpeg", 0.65));
    setMessage("Face captured. You can now register your face.");
    setSuccess(false);
    stopCamera();
  };

  const enrollFace = async () => {
    if (!frameData || loading) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/face-identity/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ frameData }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Face enrollment failed."
        );
      }

      setRegistered(true);
      setSuccess(true);
      setMessage("Your face has been successfully registered!");
      setFrameData("");
    } catch (error) {
      setSuccess(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to register your face."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-[22px] border border-[#e8eaf0] bg-white p-[26px]">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf6f8] text-[#63a8b9]">
          <ShieldCheck size={22} />
        </div>

        <div>
          <h2 className="text-[18px] font-bold text-[#263446]">
            Face Identity Registration
          </h2>
          <p className="mt-1 text-[12px] text-[#8b94a3]">
            Register your face for secure examination access.
          </p>
        </div>
      </div>

      {checkingStatus ? (
        <div className="flex items-center gap-2 rounded-xl bg-[#f7f8fc] p-4 text-sm text-[#687384]">
          <Loader2 size={18} className="animate-spin" />
          Checking face registration...
        </div>
      ) : registered ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#ccebd8] bg-[#edf8f2] p-4 text-[#38875a]">
          <CheckCircle2 size={25} />
          <div>
            <p className="font-semibold">Face Registered</p>
            <p className="mt-1 text-xs">
              Your face identity is saved successfully.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl bg-[#172331]">
            {cameraActive ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="aspect-video w-full object-cover"
              />
            ) : frameData ? (
              <img
                src={frameData}
                alt="Captured face"
                className="aspect-video w-full object-cover"
              />
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center gap-3 text-white/70">
                <Camera size={38} />
                <p className="text-sm">Camera preview will appear here</p>
              </div>
            )}
          </div>

          <p className="mt-4 text-[12px] leading-5 text-[#7d8796]">
            Sit in a well-lit place, look directly at the camera, keep your face
            clearly visible and ensure only one person is in the frame.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            {!cameraActive && !frameData && (
              <button
                type="button"
                onClick={startCamera}
                className="flex items-center gap-2 rounded-xl bg-[#63a8b9] px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
              >
                <Camera size={17} />
                Start Camera
              </button>
            )}

            {cameraActive && (
              <>
                <button
                  type="button"
                  onClick={captureFace}
                  className="rounded-xl bg-[#63a8b9] px-5 py-3 text-sm font-semibold text-white"
                >
                  Capture Face
                </button>

                <button
                  type="button"
                  onClick={stopCamera}
                  className="rounded-xl border border-[#e8eaf0] px-5 py-3 text-sm font-semibold text-[#687384]"
                >
                  Stop Camera
                </button>
              </>
            )}

            {frameData && (
              <>
                <button
                  type="button"
                  onClick={enrollFace}
                  disabled={loading}
                  className="rounded-xl bg-[#4e9b6b] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {loading ? "Registering..." : "Register My Face"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFrameData("");
                    setMessage("");
                  }}
                  disabled={loading}
                  className="flex items-center gap-2 rounded-xl border border-[#e8eaf0] px-5 py-3 text-sm font-semibold text-[#687384]"
                >
                  <XCircle size={16} />
                  Retake
                </button>
              </>
            )}
          </div>
        </>
      )}

      {message && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-xl p-3 text-sm ${
            success
              ? "bg-[#edf8f2] text-[#4e9b6b]"
              : "bg-[#f7f8fc] text-[#526477]"
          }`}
          role="status"
        >
          {success && <CheckCircle2 size={18} className="shrink-0" />}
          <span>{message}</span>
        </div>
      )}
    </section>
  );
}
