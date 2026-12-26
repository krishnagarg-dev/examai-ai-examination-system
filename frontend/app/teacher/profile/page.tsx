"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, Mail, Phone, ShieldCheck, User, RefreshCw } from "lucide-react";
import TeacherLayout from "../../../components/teacher/TeacherLayout";

type TeacherProfile = {
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  employeeId?: string;
  employeeID?: string;
};

export default function TeacherProfilePage() {
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/teacher-me", {
        credentials: "include",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(response.status === 401 ? "Please sign in again to view your profile." : "Unable to load your profile.");
      }

      const payload = await response.json();
      const teacher = payload?.teacher ?? payload?.user ?? payload?.data ?? payload;
      setProfile(teacher && typeof teacher === "object" ? teacher : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load your profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const displayName = profile?.name || profile?.fullName || "Teacher";
  const initials = useMemo(
    () => displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "T",
    [displayName],
  );

  const details = [
    { label: "Full Name", value: displayName },
    { label: "Email Address", value: profile?.email },
    { label: "Phone Number", value: profile?.phone },
    { label: "Employee ID", value: profile?.employeeId || profile?.employeeID },
    { label: "Department", value: profile?.department },
    { label: "Designation", value: profile?.designation },
  ];

  return (
    <TeacherLayout
      title="My Profile"
      subtitle="View your personal and professional account information."
      userName={displayName}
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <section className="h-fit rounded-2xl border border-[#e8eaf0] bg-white p-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#f0eff9] text-3xl font-bold text-[#716bb0]">
              {initials}
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#263446]">{displayName}</h2>
            <p className="mt-1 text-sm text-[#7d8796]">{profile?.designation || "Teacher"}</p>
            <p className="mt-1 text-xs text-[#8b94a3]">{profile?.department || "Department not provided"}</p>
          </div>

          <div className="mt-6 space-y-4 border-t border-[#eef0f4] pt-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f0eff9] text-[#716bb0]"><Mail size={16} /></span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#8b94a3]">EMAIL ADDRESS</p>
                <p className="truncate text-sm font-medium text-[#263446]">{profile?.email || "Not provided"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f5f2ff] text-[#8a75c9]"><Phone size={16} /></span>
              <div>
                <p className="text-[11px] font-medium text-[#8b94a3]">PHONE NUMBER</p>
                <p className="text-sm font-medium text-[#263446]">{profile?.phone || "Not provided"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf8ef] text-[#4e9b6b]"><ShieldCheck size={16} /></span>
              <div>
                <p className="text-[11px] font-medium text-[#8b94a3]">EMPLOYEE ID</p>
                <p className="text-sm font-medium text-[#263446]">{profile?.employeeId || profile?.employeeID || "Not provided"}</p>
              </div>
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-[#e8eaf0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#263446]">Account Information</h2>
                <p className="mt-1 text-sm text-[#8b94a3]">Details retrieved from your teacher account.</p>
              </div>
              <button
                type="button"
                onClick={() => void loadProfile()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-[#e1e5eb] px-3 py-2 text-sm font-semibold text-[#596579] transition hover:bg-[#f7f8fc] disabled:opacity-50"
              >
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-[76px] animate-pulse rounded-xl bg-[#f5f6f9]" />)}
              </div>
            ) : error ? (
              <div className="mt-6 rounded-xl border border-[#f2d6d9] bg-[#fff7f7] p-4">
                <p className="text-sm text-[#b4535b]">{error}</p>
                <button type="button" onClick={() => void loadProfile()} className="mt-3 text-sm font-semibold text-[#716bb0]">Try again</button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                {details.map((item) => (
                  <div key={item.label} className="rounded-xl border border-[#edf0f4] bg-[#fbfcfe] px-4 py-3">
                    <p className="text-xs font-medium text-[#8b94a3]">{item.label}</p>
                    <p className="mt-1 break-words text-sm font-semibold text-[#263446]">{item.value || "Not provided"}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#e8eaf0] bg-white p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0eff9] text-[#716bb0]"><BookOpen size={18} /></span>
              <div>
                <h2 className="text-base font-bold text-[#263446]">Teaching Overview</h2>
                <p className="mt-1 text-sm text-[#8b94a3]">Your teaching activity is available in the relevant portal sections.</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <a href="/teacher/exams" className="rounded-xl border border-[#edf0f4] p-4 transition hover:border-[#c9c4e8] hover:bg-[#faf9ff]">
                <p className="text-sm font-semibold text-[#263446]">Examinations</p>
                <p className="mt-1 text-xs text-[#8b94a3]">View and manage your exams.</p>
              </a>
              <a href="/teacher/results" className="rounded-xl border border-[#edf0f4] p-4 transition hover:border-[#c9c4e8] hover:bg-[#faf9ff]">
                <p className="text-sm font-semibold text-[#263446]">Results</p>
                <p className="mt-1 text-xs text-[#8b94a3]">Review examination results.</p>
              </a>
            </div>
          </section>
        </div>
      </div>
    </TeacherLayout>
  );
}
