
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Monitor,
  UserRound,
  Volume2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const navItems = [
  { icon: "⌂", label: "Dashboard", href: "/student/dashboard" },
  { icon: "▣", label: "My Exams", href: "/student/exams" },
  { icon: "▥", label: "Results", href: "/student/results" },
];

type Preferences = {
  emailNotifications: boolean;
  examReminders: boolean;
  soundAlerts: boolean;
};

const defaultPreferences: Preferences = {
  emailNotifications: true,
  examReminders: true,
  soundAlerts: false,
};

export default function StudentSettings() {
  const pathname = usePathname();
  const router = useRouter();

  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPreferences = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/users/me/preferences", {
        method: "GET",
        cache: "no-store",
        credentials: "include",
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        router.replace("/student/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to load preferences.");
      }

      if (data.preferences) {
        setPreferences({
          emailNotifications:
            data.preferences.emailNotifications ?? true,
          examReminders: data.preferences.examReminders ?? true,
          soundAlerts: data.preferences.soundAlerts ?? false,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your preferences.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  const togglePreference = (key: keyof Preferences) => {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
    setSuccess("");
    setError("");
  };

  const savePreferences = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/users/me/preferences", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(preferences),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        router.replace("/student/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to save preferences.");
      }

      if (data.preferences) {
        setPreferences(data.preferences);
      }

      setSuccess("Your preferences have been saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("examai-auth");
    router.push("/student/login");
  };

  const Toggle = ({
    label,
    description,
    checked,
    onChange,
    disabled,
  }: {
    label: string;
    description: string;
    checked: boolean;
    onChange: () => void;
    disabled?: boolean;
  }) => (
    <div className="flex items-center justify-between gap-[20px]">
      <div>
        <h3 className="text-[14px] font-semibold">{label}</h3>
        <p className="mt-[4px] text-[12px] text-[#8b94a3]">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onChange}
        className={`relative h-[28px] w-[52px] shrink-0 rounded-full transition ${
          checked ? "bg-[#63a8b9]" : "bg-[#d9dee5]"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <span
          className={`absolute top-[4px] h-[20px] w-[20px] rounded-full bg-white transition ${
            checked ? "left-[28px]" : "left-[4px]"
          }`}
        />
      </button>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-[#263446]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 flex h-screen w-[280px] shrink-0 flex-col border-r border-[#e8eaf0] bg-white px-[17px] py-[30px]">
          <div className="flex items-center gap-[14px] border-b border-[#eef0f4] pb-[30px]">
            <div className="flex h-[48px] w-[48px] items-center justify-center rounded-[15px] bg-[#63a8b9] text-[22px] text-white shadow-[0_8px_20px_rgba(99,168,185,0.25)]">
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
                className={`flex items-center gap-[17px] rounded-[14px] px-[18px] py-[16px] text-[14px] font-medium transition-all ${
                  pathname === item.href
                    ? "bg-[#63a8b9] text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)]"
                    : "text-[#687384] hover:bg-[#f4f6f9]"
                }`}
              >
                <span className="text-[18px]">{item.icon}</span>
                <span>{item.label}</span>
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
                className="flex items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#667386] transition hover:bg-[#f6f8fb]"
              >
                <UserRound size={17} />
                Profile
              </Link>

              <Link
                href="/student/settings"
                className={`flex items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium transition ${
                  pathname === "/student/settings"
                    ? "bg-[#63a8b9] text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)]"
                    : "text-[#667386] hover:bg-[#f6f8fb]"
                }`}
              >
                <span>⚙</span>
                Settings
              </Link>

              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-[17px] rounded-[14px] px-[18px] py-[15px] text-[14px] font-medium text-[#d66b75] transition hover:bg-[#fff4f5]"
              >
                <span>↪</span>
                Logout
              </button>
            </div>
          </div>
        </aside>

        <section className="flex-1 p-[38px]">
          <div className="mb-[34px]">
            <p className="mb-[7px] text-[12px] font-semibold tracking-[1px] text-[#63a8b9]">
              ACCOUNT SETTINGS
            </p>
            <h1 className="text-[30px] font-bold">Settings</h1>
            <p className="mt-[8px] text-[14px] text-[#7d8796]">
              Manage your notifications and examination preferences.
            </p>
          </div>

          <div className="mx-auto max-w-[1000px] space-y-[28px]">
            {error && (
              <div className="flex items-center gap-3 rounded-[13px] border border-red-200 bg-red-50 p-4 text-[13px] text-red-700">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {success && (
              <div className="flex items-center gap-3 rounded-[13px] border border-green-200 bg-green-50 p-4 text-[13px] text-green-700">
                <CheckCircle2 size={18} />
                {success}
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center rounded-[22px] border border-[#e8eaf0] bg-white p-16 text-[#7d8796]">
                <Loader2 className="mr-3 animate-spin" size={20} />
                Loading preferences...
              </div>
            ) : (
              <>
                <div className="rounded-[22px] border border-[#e8eaf0] bg-white p-[28px]">
                  <div className="mb-[26px] flex items-center gap-[12px]">
                    <div className="flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#eef8fa] text-[#63a8b9]">
                      <Bell size={20} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-bold">
                        Notifications
                      </h2>
                      <p className="mt-[3px] text-[12px] text-[#8b94a3]">
                        Control how you receive examination updates.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-[22px]">
                    <Toggle
                      label="Email Notifications"
                      description="Receive important account and examination updates."
                      checked={preferences.emailNotifications}
                      disabled={saving}
                      onChange={() =>
                        togglePreference("emailNotifications")
                      }
                    />

                    <div className="h-[1px] bg-[#eef0f4]" />

                    <Toggle
                      label="Exam Reminders"
                      description="Get notified before your upcoming examinations."
                      checked={preferences.examReminders}
                      disabled={saving}
                      onChange={() =>
                        togglePreference("examReminders")
                      }
                    />

                    <div className="h-[1px] bg-[#eef0f4]" />

                    <Toggle
                      label="Sound Alerts"
                      description="Play sound alerts during important examination events."
                      checked={preferences.soundAlerts}
                      disabled={saving}
                      onChange={() =>
                        togglePreference("soundAlerts")
                      }
                    />
                  </div>
                </div>

                <div className="rounded-[22px] border border-[#e8eaf0] bg-white p-[28px]">
                  <div className="mb-[26px] flex items-center gap-[12px]">
                    <div className="flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#eef8fa] text-[#63a8b9]">
                      <Monitor size={20} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-bold">
                        Examination Preferences
                      </h2>
                      <p className="mt-[3px] text-[12px] text-[#8b94a3]">
                        Information about your examination environment.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
                    <div className="rounded-[16px] bg-[#f7f8fc] p-[18px]">
                      <Volume2 size={19} className="text-[#63a8b9]" />
                      <h3 className="mt-[12px] text-[14px] font-semibold">
                        Audio Alerts
                      </h3>
                      <p className="mt-[6px] text-[12px] leading-[1.6] text-[#8b94a3]">
                        Important system alerts and examination warnings.
                        Controlled by Sound Alerts above.
                      </p>
                    </div>

                    <div className="rounded-[16px] bg-[#f7f8fc] p-[18px]">
                      <Monitor size={19} className="text-[#63a8b9]" />
                      <h3 className="mt-[12px] text-[14px] font-semibold">
                        Device Compatibility
                      </h3>
                      <p className="mt-[6px] text-[12px] leading-[1.6] text-[#8b94a3]">
                        Your device will be checked before starting an exam.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={savePreferences}
                    disabled={saving}
                    className="flex items-center gap-2 rounded-[13px] bg-[#63a8b9] px-[24px] py-[13px] text-[13px] font-semibold text-white shadow-[0_8px_20px_rgba(99,168,185,0.18)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}
                    {saving ? "Saving..." : "Save Preferences"}
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
