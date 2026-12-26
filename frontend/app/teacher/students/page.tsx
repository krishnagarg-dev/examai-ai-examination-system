
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Mail,
  RefreshCw,
  Search,
  Users,
  AlertCircle,
  X,
  UserRound,
  GraduationCap,
  ClipboardCopy,
  Check,
  Hash,
} from "lucide-react";
import TeacherLayout from "../../../components/teacher/TeacherLayout";

type Student = {
  id: string;
  name: string;
  email: string;
  rollNo: string;
  course: string;
  status: "active" | "inactive";
  exams: number;
};

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/users/teacher/students", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.message || `Request failed (${response.status})`,
        );
      }

      const data = await response.json();
      const records = Array.isArray(data) ? data : data.students || [];

      setStudents(
        records.map((student: Student) => ({
          ...student,
          rollNo: student.rollNo || "Not assigned",
          course: student.course || "Not assigned",
          status:
            student.status?.toLowerCase() === "inactive"
              ? "inactive"
              : "active",
          exams: Number(student.exams) || 0,
        })),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load student records.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch =
        student.name.toLowerCase().includes(term) ||
        student.email.toLowerCase().includes(term) ||
        student.rollNo.toLowerCase().includes(term) ||
        student.course.toLowerCase().includes(term);

      const matchesStatus =
        status === "All" || student.status === status.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [students, search, status]);

  const activeCount = students.filter(
    (student) => student.status === "active",
  ).length;

  const inactiveCount = students.length - activeCount;

  const totalExamAttempts = students.reduce(
    (total, student) => total + student.exams,
    0,
  );

  const copyStudentId = async () => {
    if (!selectedStudent) return;

    try {
      await navigator.clipboard.writeText(selectedStudent.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const closeDetails = () => {
    setSelectedStudent(null);
    setCopied(false);
  };

  return (
    <TeacherLayout
      title="Students"
      subtitle="View registered students and monitor their examination activity."
    >
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#716bb0]">
            STUDENT MANAGEMENT
          </p>
          <p className="mt-1 text-sm text-gray-500">
            View student academic details and examination activity.
            Account management remains under administrator control.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0eff9] text-[#716bb0]">
              <Users size={20} />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#263446]">
              {loading ? "—" : students.length}
            </p>
            <p className="mt-1 text-sm text-gray-500">Total students</p>
          </div>

          <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf8ef] text-[#4e9b6b]">
              <Users size={20} />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#263446]">
              {loading ? "—" : activeCount}
            </p>
            <p className="mt-1 text-sm text-gray-500">Active accounts</p>
          </div>

          <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
              <Users size={20} />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#263446]">
              {loading ? "—" : inactiveCount}
            </p>
            <p className="mt-1 text-sm text-gray-500">Inactive accounts</p>
          </div>

          <div className="rounded-2xl border border-[#e8eaf0] bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0eff9] text-[#716bb0]">
              <BookOpen size={20} />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#263446]">
              {loading ? "—" : totalExamAttempts}
            </p>
            <p className="mt-1 text-sm text-gray-500">Exams attempted</p>
          </div>
        </div>

        <section className="rounded-2xl border border-[#e8eaf0] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#263446]">
                Student Directory
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Search by name, email, roll number or course.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex items-center gap-2 rounded-xl border border-[#e1e5eb] px-3 sm:w-64">
                <Search size={16} className="shrink-0 text-gray-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search students..."
                  className="w-full bg-transparent py-3 text-sm outline-none"
                />
              </div>

              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="rounded-xl border border-[#e1e5eb] bg-white px-3 py-3 text-sm text-[#667386] outline-none"
              >
                <option value="All">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              <button
                type="button"
                onClick={fetchStudents}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e1e5eb] px-4 py-3 text-sm font-semibold text-[#526174] hover:bg-gray-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center">
              <RefreshCw
                size={26}
                className="mx-auto animate-spin text-[#716bb0]"
              />
              <p className="mt-3 text-sm text-gray-500">
                Loading student records...
              </p>
            </div>
          ) : error ? (
            <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-5 py-10 text-center">
              <AlertCircle
                size={28}
                className="mx-auto text-red-500"
              />
              <h3 className="mt-3 text-sm font-semibold text-red-700">
                Unable to load students
              </h3>
              <p className="mt-1 text-sm text-red-600">{error}</p>
              <button
                type="button"
                onClick={fetchStudents}
                className="mt-4 rounded-lg bg-[#716bb0] px-4 py-2 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-gray-200 px-5 py-14 text-center">
              <Users size={30} className="mx-auto text-gray-300" />
              <h3 className="mt-3 text-sm font-semibold text-[#263446]">
                {students.length === 0
                  ? "No students found"
                  : "No matching students"}
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
                {students.length === 0
                  ? "Registered student accounts will appear here."
                  : "Try changing your search or status filter."}
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[850px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#eef0f4]">
                    {[
                      "STUDENT",
                      "ROLL NUMBER",
                      "COURSE",
                      "EXAMS",
                      "ACCOUNT STATUS",
                    ].map((label) => (
                      <th
                        key={label}
                        className="px-3 pb-3 text-xs font-semibold tracking-wide text-gray-400 first:pl-0"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.id}
                      onClick={() => setSelectedStudent(student)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedStudent(student);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`View details for ${student.name}`}
                      className="cursor-pointer border-b border-[#f0f2f5] outline-none last:border-0 hover:bg-[#f8f7fc] focus-visible:bg-[#f8f7fc]"
                    >
                      <td className="py-4 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f0eff9] text-xs font-bold text-[#716bb0]">
                            {student.name
                              .split(" ")
                              .map((word) => word[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#263446]">
                              {student.name}
                            </p>
                            <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                              <Mail size={12} />
                              {student.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-4 text-sm text-gray-600">
                        {student.rollNo === "Not assigned" ? "—" : student.rollNo}
                      </td>

                      <td className="px-3 py-4 text-sm font-medium text-[#263446]">
                        {student.course === "Not assigned" ? "—" : student.course}
                      </td>

                      <td className="px-3 py-4 text-sm text-gray-600">
                        {student.exams}
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            student.status === "active"
                              ? "bg-[#eaf8ef] text-[#4e9b6b]"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {student.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {selectedStudent && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeDetails();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-details-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#716bb0]">
                  STUDENT PROFILE
                </p>
                <h2
                  id="student-details-title"
                  className="mt-1 text-lg font-bold text-[#263446]"
                >
                  Student Details
                </h2>
              </div>

              <button
                type="button"
                onClick={closeDetails}
                aria-label="Close student details"
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#f0eff9] text-xl font-bold text-[#716bb0]">
                  {selectedStudent.name
                    .split(" ")
                    .map((word) => word[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>

                <div className="min-w-0">
                  <h3 className="truncate text-lg font-bold text-[#263446]">
                    {selectedStudent.name}
                  </h3>
                  <p className="mt-1 break-all text-sm text-gray-500">
                    {selectedStudent.email}
                  </p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                      selectedStudent.status === "active"
                        ? "bg-[#eaf8ef] text-[#4e9b6b]"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {selectedStudent.status === "active"
                      ? "Active Account"
                      : "Inactive Account"}
                  </span>
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                    <Hash size={14} />
                    ROLL NUMBER
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#263446]">
                    {selectedStudent.rollNo === "Not assigned"
                      ? "Not assigned"
                      : selectedStudent.rollNo}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                    <GraduationCap size={15} />
                    COURSE
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#263446]">
                    {selectedStudent.course === "Not assigned"
                      ? "Not assigned"
                      : selectedStudent.course}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                    <BookOpen size={15} />
                    EXAMS ATTEMPTED
                  </div>
                  <p className="mt-2 text-xl font-bold text-[#263446]">
                    {selectedStudent.exams}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                    <UserRound size={15} />
                    ACCOUNT STATUS
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#263446]">
                    {selectedStudent.status === "active"
                      ? "Active"
                      : "Inactive"}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-gray-100 p-4">
                <p className="text-xs font-semibold text-gray-400">
                  STUDENT ID
                </p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="break-all font-mono text-xs text-gray-600">
                    {selectedStudent.id}
                  </p>
                  <button
                    type="button"
                    onClick={copyStudentId}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-[#526174] hover:bg-gray-50"
                  >
                    {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <p className="mt-4 text-xs text-gray-400">
                Student account details are read-only in the Teacher Portal.
                Contact the administrator for account changes.
              </p>
            </div>

            <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-6 py-4">
              <button
                type="button"
                onClick={closeDetails}
                className="rounded-xl bg-[#716bb0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#625c9e]"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </TeacherLayout>
  );
}
