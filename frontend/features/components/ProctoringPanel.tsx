
"use client";

import { useEffect, type RefObject } from "react";

import type {
  DetectedObject,
  FaceBox,
  Point,
} from "../types";

interface ProctoringPanelProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  stream: MediaStream | null;
  cameraActive: boolean;
  cameraError: string;
  faceBox: FaceBox | null;
  landmarks: Point[];
  objects: DetectedObject[];
  faceStatus: string;
  objectStatus: string;
}

export function ProctoringPanel({
  videoRef,
  stream,
  cameraActive,
  cameraError,
  faceBox,
  landmarks,
  objects,
  faceStatus,
  objectStatus,
}: ProctoringPanelProps) {

  // Attach the existing camera stream whenever this panel mounts.
  useEffect(() => {
    const video = videoRef.current;

    if (!video || !stream) {
      return;
    }

    let cancelled = false;

    const attachCamera = async () => {
      try {
        video.autoplay = true;
        video.muted = true;
        video.playsInline = true;

        video.setAttribute("autoplay", "");
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");

        if (video.srcObject !== stream) {
          video.srcObject = stream;
        }

        await video.play();

        if (!cancelled) {
          console.log("[ExamAI] Proctoring panel camera attached", {
            streamActive: stream.active,
            trackState: stream.getVideoTracks()[0]?.readyState,
            videoWidth: video.videoWidth,
            videoHeight: video.videoHeight,
            readyState: video.readyState,
            paused: video.paused,
          });
        }
      } catch (error) {
        if (!cancelled) {
          console.error(
            "[ExamAI] Proctoring panel camera error:",
            error
          );
        }
      }
    };

    void attachCamera();

    return () => {
      cancelled = true;

      // Detach this preview only.
      // Do not stop the shared camera stream.
      video.pause();

      if (video.srcObject === stream) {
        video.srcObject = null;
      }
    };
  }, [stream, videoRef]);

  return (
    <div className="space-y-4">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full object-cover"
        />

        {(!cameraActive || !stream?.active) && (
          <div className="absolute inset-0 grid place-items-center bg-black/70 text-sm text-white">
            Camera inactive
          </div>
        )}

        {cameraError && (
          <div className="absolute inset-x-2 bottom-2 rounded-lg bg-red-600/90 px-3 py-2 text-xs text-white">
            {cameraError}
          </div>
        )}

        {faceBox && cameraActive && (
          <div
            className="pointer-events-none absolute border-2 border-green-400"
            style={{
              left: `${(faceBox.x / 1280) * 100}%`,
              top: `${(faceBox.y / 720) * 100}%`,
              width: `${(faceBox.width / 1280) * 100}%`,
              height: `${(faceBox.height / 720) * 100}%`,
            }}
          />
        )}

        {landmarks.map((point: Point, index: number) => (
          <span
            key={`landmark-${index}`}
            className="pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-400"
            style={{
              left: `${(point.x / 1280) * 100}%`,
              top: `${(point.y / 720) * 100}%`,
            }}
          />
        ))}

        {objects.map((object: DetectedObject, index: number) => (
          <div
            key={`object-${index}`}
            className="pointer-events-none absolute border-2 border-red-500"
            style={{
              left: `${(object.x / 1280) * 100}%`,
              top: `${(object.y / 720) * 100}%`,
              width: `${(object.width / 1280) * 100}%`,
              height: `${(object.height / 720) * 100}%`,
            }}
          >
            <span className="absolute -top-5 left-0 rounded bg-red-500 px-1.5 py-0.5 text-[9px] text-white">
              {object.label}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Face</span>
          <span className="font-semibold">{faceStatus}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-gray-500">Objects</span>
          <span className="font-semibold">{objectStatus}</span>
        </div>
      </div>
    </div>
  );
}
