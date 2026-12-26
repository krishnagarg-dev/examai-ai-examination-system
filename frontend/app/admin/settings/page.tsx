"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Tab = "General" | "Notifications" | "AI Proctoring" | "Security";

export default function AdminSettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("General");
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState({
    institution: "KIET Deemed-to-be University",
    session: "2026-2028",
    semester: "Semester III",
    timezone: "Asia/Kolkata (IST)",
    autoSave: true,
    emailAlerts: true,
    examAlerts: true,
    securityAlerts: true,
    soundAlerts: false,
    faceVerification: true,
    multipleFaceDetection: true,
    phoneDetection: true,
    tabSwitchDetection: true,
    fullscreenEnforcement: true,
    twoFactor: true,
  });

  const navItems = [
    ["Dashboard", "/admin/dashboard", "▦"],
    ["Exams", "/admin/exams", "▤"],
    ["Students", "/admin/students", "♙"],
    ["Teachers", "/admin/teachers", "♧"],
    ["Live Proctoring", "/admin/live-proctoring", "◉"],
    ["Results", "/admin/results", "▣"],
    ["Analytics", "/admin/analytics", "▥"],
    ["Profile", "/admin/profile", "◎"],
    ["Settings", "/admin/settings", "⚙"],
  ];

  const update = (key: keyof typeof settings, value: string | boolean) => {
    setSettings((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } finally {
      router.replace("/login");
    }
  };

  const tabs: { name: Tab; icon: string; description: string }[] = [
    { name: "General", icon: "⚙", description: "System Preferences" },
    { name: "Notifications", icon: "🔔", description: "Alert preferences" },
    { name: "AI Proctoring", icon: "◉", description: "Monitoring configuration" },
    { name: "Security", icon: "🔒", description: "Account protection" },
  ];

  const Toggle = ({
    checked,
    onChange,
  }: {
    checked: boolean;
    onChange: (value: boolean) => void;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: "46px",
        height: "26px",
        border: 0,
        borderRadius: "20px",
        padding: "3px",
        cursor: "pointer",
        background: checked ? "#5f97a8" : "#cbd5df",
        display: "flex",
        justifyContent: checked ? "flex-end" : "flex-start",
        transition: "background .2s",
        flexShrink: 0,
      }}
    >
      <span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#fff" }} />
    </button>
  );

  const Field = ({
    label,
    children,
  }: {
    label: string;
    children: React.ReactNode;
  }) => (
    <label style={{ display: "block" }}>
      <span style={{ display: "block", marginBottom: "8px", fontSize: "12px", fontWeight: 600, color: "#516274" }}>
        {label}
      </span>
      {children}
    </label>
  );

  const selectStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px 14px",
    border: "1px solid #d9e0e6",
    borderRadius: "11px",
    background: "#fff",
    color: "#435466",
    outline: "none",
    fontSize: "13px",
  };

  const SettingRow = ({
    title,
    description,
    checked,
    onChange,
  }: {
    title: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
  }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "20px", padding: "17px 0", borderBottom: "1px solid #e8ecef" }}>
      <div>
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#435466" }}>{title}</div>
        <div style={{ marginTop: "5px", fontSize: "11px", color: "#758394" }}>{description}</div>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#f7f8fb" }}>
      <aside className="settings-sidebar" style={{
        position: "fixed", inset: "0 auto 0 0", width: "250px", zIndex: 20,
        display: "flex", flexDirection: "column", background: "#fff",
        borderRight: "1px solid #e2e8f0", fontFamily: "Arial, sans-serif",
      }}>
        <div style={{ height: "76px", display: "flex", alignItems: "center", gap: "12px", padding: "0 24px", borderBottom: "1px solid #eef2f6" }}>
          <div style={{ width: "40px", height: "40px", display: "grid", placeItems: "center", borderRadius: "12px", background: "#5f97a8", color: "#fff", fontWeight: 700, fontSize: "18px" }}>E</div>
          <div><div style={{ fontSize: "17px", fontWeight: 700, color: "#34465a" }}>ExamAI</div><div style={{ fontSize: "10px", letterSpacing: "2px", color: "#8a98a8" }}>ADMIN PORTAL</div></div>
        </div>
        <div style={{ padding: "28px 20px 10px", fontSize: "10px", letterSpacing: "2px", fontWeight: 700, color: "#94a3b8" }}>WORKSPACE</div>
        <nav style={{ padding: "0 12px", flex: 1 }}>
          {navItems.map(([label, href, icon]) => {
            const active = label === "Settings";
            return <Link key={label} href={href} style={{
              display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px",
              marginBottom: "4px", borderRadius: "10px", textDecoration: "none",
              fontSize: "13px", fontWeight: 600,
              color: active ? "#456d7b" : "#718093",
              background: active ? "#eaf2f4" : "transparent",
            }}><span style={{ width: "20px", textAlign: "center" }}>{icon}</span>{label}</Link>;
          })}
        </nav>
        <div style={{ borderTop: "1px solid #eef2f6", padding: "18px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px", background: "#f7f8fb", borderRadius: "12px", marginBottom: "10px" }}>
            <div style={{ width: "36px", height: "36px", display: "grid", placeItems: "center", borderRadius: "50%", background: "#e4e6f2", color: "#6f6b9d", fontWeight: 700 }}>KG</div>
            <div><div style={{ fontSize: "12px", fontWeight: 700, color: "#34465a" }}>Krishna Garg</div><div style={{ fontSize: "10px", color: "#718093" }}>Administrator</div></div>
          </div>
          <button onClick={logout} style={{ width: "100%", border: 0, background: "transparent", padding: "10px", textAlign: "left", color: "#718093", cursor: "pointer", fontSize: "12px" }}>↪ Log out</button>
        </div>
      </aside>

      <main className="settings-main" style={{ marginLeft: "250px", minHeight: "100vh", padding: "28px 30px 40px", background: "#f7f8fb", color: "#34465a", fontFamily: "Arial, sans-serif" }}>
        <header className="settings-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "18px", marginBottom: "26px" }}>
          <div>
            <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "3px", color: "#5c7185", marginBottom: "8px" }}>SYSTEM SETTINGS</div>
            <h1 style={{ fontFamily: "Georgia, serif", fontSize: "34px", margin: 0, color: "#34465a" }}>Settings</h1>
            <p style={{ margin: "8px 0 0", fontSize: "14px", color: "#6c7b8c" }}>Manage your system preferences, notifications and security settings.</p>
          </div>
          <button onClick={() => setSaved(true)} style={{ border: 0, borderRadius: "14px", padding: "15px 22px", fontSize: "14px", fontWeight: 600, color: "#fff", background: "#5f97a8", boxShadow: "0 10px 25px rgba(95,151,168,0.22)", cursor: "pointer" }}>💾 Save Changes</button>
        </header>

        {saved && <div role="status" style={{ marginBottom: "18px", padding: "12px 16px", borderRadius: "12px", background: "#eef7f3", border: "1px solid #d8e9e0", color: "#4d7c68", fontSize: "12px" }}>Settings updated in this session. Connect the settings API to persist them permanently.</div>}

        <section className="settings-summary-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "18px", marginBottom: "24px" }}>
          {[
            { icon: "⚙", value: "General", title: "System Preferences", sub: "System configuration", bg: "#c2c3d8", tab: "General" as Tab },
            { icon: "🔔", value: "4", title: "Notifications", sub: "Alerts currently enabled", bg: "#fff1c8", tab: "Notifications" as Tab },
            { icon: "◉", value: "Active", title: "AI Monitoring", sub: "Real-time protection", bg: "#c5dde4", tab: "AI Proctoring" as Tab },
            { icon: "🔒", value: "Secure", title: "Account Security", sub: "Protection enabled", bg: "#f3f5f8", tab: "Security" as Tab },
          ].map((item) => (
            <button key={item.title} onClick={() => setActiveTab(item.tab)} style={{ minHeight: "150px", textAlign: "left", borderRadius: "20px", padding: "19px", background: item.bg, border: "1px solid rgba(130,150,170,0.2)", boxShadow: "0 8px 25px rgba(60,80,100,0.04)", cursor: "pointer", color: "#34465a" }}>
              <div style={{ width: "40px", height: "40px", borderRadius: "13px", background: "rgba(255,255,255,0.55)", display: "grid", placeItems: "center", color: "#557e8d", marginBottom: "13px" }}>{item.icon}</div>
              <div style={{ fontFamily: "Georgia, serif", fontSize: "23px", fontWeight: 700 }}>{item.value}</div>
              <div style={{ fontSize: "13px", marginTop: "4px" }}>{item.title}</div>
              <div style={{ fontSize: "11px", color: "#6d7b8b", marginTop: "6px" }}>{item.sub}</div>
            </button>
          ))}
        </section>

        <section style={{ background: "#fff", border: "1px solid #dce2e8", borderRadius: "20px", overflow: "hidden", boxShadow: "0 8px 25px rgba(60,80,100,0.04)" }}>
          <div className="settings-tabs" style={{ display: "flex", gap: "28px", padding: "0 28px", borderBottom: "1px solid #e7ebef", overflowX: "auto" }}>
            {tabs.map((tab) => (
              <button key={tab.name} onClick={() => setActiveTab(tab.name)} style={{ display: "flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", background: "transparent", border: 0, borderBottom: activeTab === tab.name ? "3px solid #5f97a8" : "3px solid transparent", padding: "18px 2px", color: activeTab === tab.name ? "#456d7b" : "#718093", fontWeight: activeTab === tab.name ? 700 : 500, cursor: "pointer", fontSize: "13px" }}>
                <span>{tab.icon}</span>{tab.name}
              </button>
            ))}
          </div>

          {activeTab === "General" && <div style={{ padding: "28px" }}>
            <h2 style={{ fontSize: "18px", margin: "0 0 6px", color: "#34465a" }}>General Preferences</h2>
            <p style={{ fontSize: "12px", color: "#758394", margin: "0 0 24px" }}>Configure your general examination system preferences.</p>
            <div className="settings-fields-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              <Field label="Institution Name"><input value={settings.institution} onChange={(e) => update("institution", e.target.value)} style={selectStyle} /></Field>
              <Field label="Academic Session"><select value={settings.session} onChange={(e) => update("session", e.target.value)} style={selectStyle}><option>2025-2027</option><option>2026-2028</option><option>2027-2029</option></select></Field>
              <Field label="Default Semester"><select value={settings.semester} onChange={(e) => update("semester", e.target.value)} style={selectStyle}><option>Semester I</option><option>Semester II</option><option>Semester III</option><option>Semester IV</option></select></Field>
              <Field label="Time Zone"><select value={settings.timezone} onChange={(e) => update("timezone", e.target.value)} style={selectStyle}><option>Asia/Kolkata (IST)</option><option>UTC</option></select></Field>
            </div>
            <div style={{ marginTop: "26px", borderTop: "1px solid #e8ecef", paddingTop: "8px" }}>
              <SettingRow title="Automatic Save" description="Automatically save changes while managing examinations." checked={settings.autoSave} onChange={(v) => update("autoSave", v)} />
            </div>
          </div>}

          {activeTab === "Notifications" && <div style={{ padding: "28px" }}>
            <h2 style={{ fontSize: "18px", margin: "0 0 6px", color: "#34465a" }}>Notification Preferences</h2>
            <p style={{ fontSize: "12px", color: "#758394", margin: "0 0 18px" }}>Choose which system alerts you want to receive.</p>
            <SettingRow title="Email Notifications" description="Receive important system updates by email." checked={settings.emailAlerts} onChange={(v) => update("emailAlerts", v)} />
            <SettingRow title="Examination Alerts" description="Notifications for exam schedules, starts and submissions." checked={settings.examAlerts} onChange={(v) => update("examAlerts", v)} />
            <SettingRow title="Security Alerts" description="Alerts for suspicious activity and account security events." checked={settings.securityAlerts} onChange={(v) => update("securityAlerts", v)} />
            <SettingRow title="Sound Notifications" description="Play a sound when a new alert is received." checked={settings.soundAlerts} onChange={(v) => update("soundAlerts", v)} />
          </div>}

          {activeTab === "AI Proctoring" && <div style={{ padding: "28px" }}>
            <h2 style={{ fontSize: "18px", margin: "0 0 6px", color: "#34465a" }}>AI Proctoring Settings</h2>
            <p style={{ fontSize: "12px", color: "#758394", margin: "0 0 18px" }}>Configure automated examination monitoring features.</p>
            <SettingRow title="Face Verification" description="Verify the registered student before the examination begins." checked={settings.faceVerification} onChange={(v) => update("faceVerification", v)} />
            <SettingRow title="Multiple Face Detection" description="Flag when more than one face appears in the camera frame." checked={settings.multipleFaceDetection} onChange={(v) => update("multipleFaceDetection", v)} />
            <SettingRow title="Mobile Phone Detection" description="Flag possible mobile phone presence during an examination." checked={settings.phoneDetection} onChange={(v) => update("phoneDetection", v)} />
            <SettingRow title="Tab Switch Detection" description="Record when a student leaves the examination tab." checked={settings.tabSwitchDetection} onChange={(v) => update("tabSwitchDetection", v)} />
            <SettingRow title="Fullscreen Enforcement" description="Require fullscreen mode during an active examination." checked={settings.fullscreenEnforcement} onChange={(v) => update("fullscreenEnforcement", v)} />
          </div>}

          {activeTab === "Security" && <div style={{ padding: "28px" }}>
            <h2 style={{ fontSize: "18px", margin: "0 0 6px", color: "#34465a" }}>Security Settings</h2>
            <p style={{ fontSize: "12px", color: "#758394", margin: "0 0 18px" }}>Manage account protection preferences.</p>
            <SettingRow title="Two-Factor Authentication" description="Require an additional verification step when signing in." checked={settings.twoFactor} onChange={(v) => update("twoFactor", v)} />
            <div style={{ marginTop: "24px", padding: "20px", border: "1px solid #e1e6eb", borderRadius: "16px" }}>
              <h3 style={{ margin: "0 0 8px", fontSize: "15px", color: "#34465a" }}>Password</h3>
              <p style={{ margin: "0 0 14px", color: "#718093", fontSize: "12px" }}>Keep your administrator account secure with a strong password.</p>
              <button type="button" onClick={() => router.push("/admin/profile")} style={{ border: "1px solid #cfd9df", background: "#fff", padding: "11px 16px", borderRadius: "10px", cursor: "pointer", color: "#52697a" }}>Manage Account</button>
            </div>
          </div>}
        </section>
      </main>

      <style jsx>{`
        @media (max-width: 1000px) {
          .settings-summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
        }
        @media (max-width: 680px) {
          .settings-sidebar { display: none !important; }
          .settings-main { margin-left: 0 !important; padding: 20px 16px 30px !important; }
          .settings-header { flex-direction: column !important; }
          .settings-fields-grid { grid-template-columns: 1fr !important; }
          .settings-tabs { gap: 18px !important; padding: 0 16px !important; }
        }
      `}</style>
    </div>
  );
}
