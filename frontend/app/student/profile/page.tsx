
"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Mail,
  GraduationCap,
  UserRound,
  Pencil,
  ShieldCheck,
  Save,
  X,
  LogOut,
  Loader2,
} from "lucide-react";
import FaceEnrollment from "../../../components/FaceEnrollment";

type Student = {
  id: string;
  name: string | null;
  email: string;
  role: string;
};

const navItems = [
  { icon: "⌂", label: "Dashboard", href: "/student/dashboard" },
  { icon: "▣", label: "My Exams", href: "/student/exams" },
  { icon: "▥", label: "Results", href: "/student/results" },
];

export default function StudentProfile() {
  const pathname = usePathname();
  const router = useRouter();

  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch("/api/auth/student-me", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile");
        }

        const user = data.user;

        if (active && user) {
          setStudent(user);
          setName(user.name || "");
          setEmail(user.email || "");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Profile loading failed",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleEdit = () => {
    if (!student) return;

    setName(student.name || "");
    setEmail(student.email || "");
    setCurrentPassword("");
    setError("");
    setSuccess("");
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
    setCurrentPassword("");
    setError("");
    if (student) {
      setName(student.name || "");
      setEmail(student.email || "");
    }
  };

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!student) return;

    setError("");
    setSuccess("");

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedName || !normalizedEmail) {
      setError("Name and email are required.");
      return;
    }

    const emailChanged = normalizedEmail !== student.email.toLowerCase();

    if (emailChanged && !currentPassword) {
      setError("Enter your current password to change your email.");
      return;
    }

    const payload: {
      name?: string;
      email?: string;
      currentPassword?: string;
    } = {};

    if (normalizedName !== student.name) {
      payload.name = normalizedName;
    }

    if (emailChanged) {
      payload.email = normalizedEmail;
      payload.currentPassword = currentPassword;
    }

    if (Object.keys(payload).length === 0) {
      setError("No changes to save.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/auth/student-me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Profile update failed");
      }

      setStudent(data.user);
      setName(data.user.name || "");
      setEmail(data.user.email || "");
      setCurrentPassword("");
      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/student-me", {
        method: "DELETE",
      });
    } finally {
      localStorage.removeItem("examai-auth");
      router.replace("/student/login");
    }
  }

  const initials =
    student?.name
      ?.trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "ST";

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
                key={item.label}
                href={item.href}
                className={`flex items-center gap-[17px] rounded-[14px] px-[18px] py-[16px] text-[14px] font-medium transition ${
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
              <Link
                href="/student/profile"
                className="flex items-center gap-[17px] rounded-[14px] bg-[#63a8b9] px-[18px] py-[15px] text-[14px] font-medium text-white"
              >
                <UserRound size={17} />
                Profile
              </Link>

              <Link
                href="/student/settings"
                className="flex items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#667386] hover:bg-[#f6f8fb]"
              >
                <span>⚙</span>
                Settings
              </Link>

              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#d66b75] hover:bg-[#fff4f5]"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1 p-[38px]">
          <div className="mb-[34px]">
            <p className="mb-[7px] text-[12px] font-semibold tracking-[1px] text-[#63a8b9]">
              STUDENT ACCOUNT
            </p>
            <h1 className="text-[30px] font-bold">My Profile</h1>
            <p className="mt-[8px] text-[14px] text-[#7d8796]">
              Manage your account information.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-3 rounded-2xl bg-white p-8 text-sm text-gray-500">
              <Loader2 className="animate-spin" size={20} />
              Loading profile...
            </div>
          ) : !student ? (
            <div className="rounded-2xl bg-white p-8 text-sm text-red-600">
              Profile unavailable. Please log in again.
            </div>
          ) : (
            <>
              <div className="rounded-[24px] bg-[#263446] p-[32px] text-white">
                <div className="flex flex-col justify-between gap-[28px] md:flex-row md:items-center">
                  <div className="flex items-center gap-[22px]">
                    <div className="flex h-[96px] w-[96px] items-center justify-center rounded-full border-4 border-white/20 bg-[#63a8b9] text-[32px] font-bold">
                      {initials}
                    </div>

                    <div>
                      <h2 className="text-[26px] font-bold">
                        {student.name || "Student"}
                      </h2>
                      <p className="mt-[5px] text-[14px] text-[#c8d0db]">
                        {student.role}
                      </p>
                      <p className="mt-[5px] break-all text-[12px] text-[#9eabb9]">
                        {student.email}
                      </p>
                    </div>
                  </div>

                  {!editing && (
                    <button
                      onClick={handleEdit}
                      className="flex items-center justify-center gap-[9px] rounded-[13px] bg-white px-[20px] py-[12px] text-[13px] font-semibold text-[#263446] hover:opacity-90"
                    >
                      <Pencil size={16} />
                      Edit Profile
                    </button>
                  )}
                </div>
              </div>

              {/* Face enrollment intentionally preserved */}
              <div className="mt-[28px]">
                <FaceEnrollment />
              </div>

              <div className="mt-[28px] grid grid-cols-1 gap-[28px] xl:grid-cols-[1.3fr_0.7fr]">
                <div className="rounded-[22px] border border-[#e8eaf0] bg-white p-[28px]">
                  <div className="mb-[26px]">
                    <h2 className="text-[19px] font-bold">
                      Personal Information
                    </h2>
                    <p className="mt-[5px] text-[12px] text-[#8b94a3]">
                      Your registered account details
                    </p>
                  </div>

                  {editing ? (
                    <form onSubmit={handleSave} className="space-y-5">
                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Full Name
                        </label>
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                          className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#63a8b9]"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#63a8b9]"
                        />
                      </div>

                      {email.trim().toLowerCase() !==
                        student.email.toLowerCase() && (
                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            Current Password
                          </label>
                          <input
                            type="password"
                            value={currentPassword}
                            onChange={(e) =>
                              setCurrentPassword(e.target.value)
                            }
                            required
                            autoComplete="current-password"
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#63a8b9]"
                            placeholder="Enter current password"
                          />
                          <p className="mt-2 text-xs text-gray-500">
                            Required only when changing your email.
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={saving}
                          className="flex items-center gap-2 rounded-xl bg-[#63a8b9] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                        >
                          {saving ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Save size={16} />
                          )}
                          {saving ? "Saving..." : "Save Changes"}
                        </button>

                        <button
                          type="button"
                          onClick={handleCancel}
                          disabled={saving}
                          className="flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600"
                        >
                          <X size={16} />
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
                      <div className="rounded-[15px] bg-[#f7f8fc] p-[18px]">
                        <div className="flex items-center gap-[10px] text-[#63a8b9]">
                          <UserRound size={17} />
                          <span className="text-[11px] font-semibold">
                            FULL NAME
                          </span>
                        </div>
                        <p className="mt-[10px] text-[14px] font-semibold">
                          {student.name || "Not provided"}
                        </p>
                      </div>

                      <div className="rounded-[15px] bg-[#f7f8fc] p-[18px]">
                        <div className="flex items-center gap-[10px] text-[#63a8b9]">
                          <Mail size={17} />
                          <span className="text-[11px] font-semibold">
                            EMAIL ADDRESS
                          </span>
                        </div>
                        <p className="mt-[10px] break-all text-[14px] font-semibold">
                          {student.email}
                        </p>
                      </div>

                      <div className="rounded-[15px] bg-[#f7f8fc] p-[18px]">
                        <div className="flex items-center gap-[10px] text-[#63a8b9]">
                          <ShieldCheck size={17} />
                          <span className="text-[11px] font-semibold">
                            ACCOUNT ROLE
                          </span>
                        </div>
                        <p className="mt-[10px] text-[14px] font-semibold capitalize">
                          {student.role}
                        </p>
                      </div>

                      <div className="rounded-[15px] bg-[#f7f8fc] p-[18px]">
                        <div className="flex items-center gap-[10px] text-[#63a8b9]">
                          <GraduationCap size={17} />
                          <span className="text-[11px] font-semibold">
                            USER ID
                          </span>
                        </div>
                        <p className="mt-[10px] break-all text-[14px] font-semibold">
                          {student.id}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-[28px]">
                  <div className="rounded-[22px] border border-[#e8eaf0] bg-white p-[26px]">
                    <h2 className="text-[18px] font-bold">Account Status</h2>
                    <p className="mt-[5px] text-[12px] text-[#8b94a3]">
                      Account information from authentication
                    </p>

                    <div className="mt-5 rounded-[16px] bg-[#f7f8fc] p-[18px]">
                      <div className="flex items-center gap-[10px]">
                        <ShieldCheck
                          size={19}
                          className="text-[#63a8b9]"
                        />
                        <span className="text-[13px] font-semibold capitalize">
                          {student.role} account
                        </span>
                      </div>
                      <p className="mt-[9px] text-[11px] leading-[1.6] text-[#6d7f73]">
                        Your account details are loaded from the authenticated
                        session.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-[#e8eaf0] bg-white p-[26px]">
                    <h2 className="text-[18px] font-bold">
                      Examination Summary
                    </h2>
                    <div className="mt-5 rounded-xl bg-[#f7f8fc] p-4 text-sm leading-6 text-gray-500">
                      Examination statistics are not yet connected to the
                      profile API. No unverified scores or counts are shown.
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
