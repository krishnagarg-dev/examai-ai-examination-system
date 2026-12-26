"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Globe,
  Monitor,
  Save,
  ShieldCheck,
  Lock,
  CheckCircle2,
} from "lucide-react";
import TeacherLayout from "../../../components/teacher/TeacherLayout";

type Preferences = {
  language: string;
  timezone: string;
  theme: string;
  notifications: {
    exam: boolean;
    student: boolean;
    result: boolean;
    security: boolean;
  };
};

const DEFAULT_PREFERENCES: Preferences = {
  language: "English",
  timezone: "Asia/Kolkata",
  theme: "Light",
  notifications: {
    exam: true,
    student: true,
    result: true,
    security: true,
  },
};

const STORAGE_KEY = "examai-teacher-preferences";

export default function TeacherSettingsPage() {
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<Preferences>;
        setPreferences({
          ...DEFAULT_PREFERENCES,
          ...parsed,
          notifications: {
            ...DEFAULT_PREFERENCES.notifications,
            ...(parsed.notifications || {}),
          },
        });
      }
    } catch {
      // Keep safe defaults if stored preferences are invalid.
    } finally {
      setReady(true);
    }
  }, []);

  const updateNotification = (key: keyof Preferences["notifications"]) => {
    setPreferences((current) => ({
      ...current,
      notifications: {
        ...current.notifications,
        [key]: !current.notifications[key],
      },
    }));
    setSaved(false);
  };

  const savePreferences = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const notificationOptions = [
    { key: "exam" as const, title: "Exam Notifications", description: "Updates related to exams you create and manage." },
    { key: "student" as const, title: "Student Activity", description: "Updates about student activity and submissions." },
    { key: "result" as const, title: "Result Updates", description: "Updates when exam results are ready for review." },
    { key: "security" as const, title: "Security Alerts", description: "Important account and security notifications." },
  ];

  return (
    <TeacherLayout
      title="Settings"
      subtitle="Manage your portal preferences and notification choices."
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-[#e8eaf0] bg-white p-3">
          <div className="flex items-center gap-3 rounded-xl bg-[#f0eff9] px-4 py-3 text-sm font-semibold text-[#716bb0]">
            <Bell size={17} /> Notifications
          </div>
          <div className="mt-1 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#667386]">
            <Globe size={17} /> Preferences
          </div>
          <div className="mt-1 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#667386]">
            <Lock size={17} /> Security
          </div>
          <div className="mt-1 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#667386]">
            <Monitor size={17} /> Appearance
          </div>
        </aside>

        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0eff9] text-[#716bb0]"><Bell size={19} /></span>
              <div>
                <h2 className="text-base font-bold text-[#263446]">Notification Preferences</h2>
                <p className="mt-1 text-sm text-[#8b94a3]">Choose the notification categories you want enabled.</p>
              </div>
            </div>
            <div className="mt-5 divide-y divide-[#eef0f4]">
              {notificationOptions.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#263446]">{item.title}</h3>
                    <p className="mt-1 text-xs text-[#8b94a3]">{item.description}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.notifications[item.key]}
                    aria-label={item.title}
                    disabled={!ready}
                    onClick={() => updateNotification(item.key)}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition ${preferences.notifications[item.key] ? "bg-[#716bb0]" : "bg-[#dfe3e8]"}`}
                  >
                    <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${preferences.notifications[item.key] ? "left-6" : "left-1"}`} />
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#8b94a3]">These choices are saved in this browser. Actual email or in-app delivery depends on notification services being configured.</p>
          </section>

          <section className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5f2ff] text-[#8a75c9]"><Globe size={19} /></span>
              <div>
                <h2 className="text-base font-bold text-[#263446]">General Preferences</h2>
                <p className="mt-1 text-sm text-[#8b94a3]">Set your preferred language and timezone.</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-[#263446]">Language</span>
                <select
                  value={preferences.language}
                  disabled={!ready}
                  onChange={(event) => { setPreferences((current) => ({ ...current, language: event.target.value })); setSaved(false); }}
                  className="w-full rounded-xl border border-[#e1e5eb] bg-white px-3 py-3 text-sm outline-none focus:border-[#716bb0]"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-[#263446]">Timezone</span>
                <select
                  value={preferences.timezone}
                  disabled={!ready}
                  onChange={(event) => { setPreferences((current) => ({ ...current, timezone: event.target.value })); setSaved(false); }}
                  className="w-full rounded-xl border border-[#e1e5eb] bg-white px-3 py-3 text-sm outline-none focus:border-[#716bb0]"
                >
                  <option value="Asia/Kolkata">India Standard Time (Asia/Kolkata)</option>
                  <option value="UTC">UTC</option>
                </select>
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff6e8] text-[#d58a2a]"><Monitor size={19} /></span>
              <div>
                <h2 className="text-base font-bold text-[#263446]">Appearance</h2>
                <p className="mt-1 text-sm text-[#8b94a3]">Current portal appearance.</p>
              </div>
            </div>
            <div className="mt-5 rounded-xl border border-[#edf0f4] bg-[#fbfcfe] p-4">
              <p className="text-sm font-semibold text-[#263446]">Light theme</p>
              <p className="mt-1 text-xs text-[#8b94a3]">The teacher portal currently uses the light theme. Dark and system themes are not enabled yet.</p>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf8ef] text-[#4e9b6b]"><ShieldCheck size={19} /></span>
              <div>
                <h2 className="text-base font-bold text-[#263446]">Security</h2>
                <p className="mt-1 text-sm text-[#8b94a3]">Account security controls.</p>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-[#edf0f4] p-4">
                <p className="text-sm font-semibold text-[#263446]">Password management</p>
                <p className="mt-1 text-xs text-[#8b94a3]">Password changes must be handled through the configured authentication flow. No unsupported action is shown here.</p>
              </div>
              <div className="rounded-xl border border-[#edf0f4] p-4">
                <p className="text-sm font-semibold text-[#263446]">Two-factor authentication</p>
                <p className="mt-1 text-xs text-[#8b94a3]">Two-factor authentication is not currently exposed in the teacher portal.</p>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-3">
            {saved && <span className="inline-flex items-center gap-2 text-sm font-medium text-[#39845a]"><CheckCircle2 size={16} /> Preferences saved in this browser</span>}
            <button
              type="button"
              onClick={savePreferences}
              disabled={!ready}
              className="inline-flex items-center gap-2 rounded-xl bg-[#716bb0] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              <Save size={16} /> Save Preferences
            </button>
          </div>
        </div>
      </div>
    </TeacherLayout>
  );
}
