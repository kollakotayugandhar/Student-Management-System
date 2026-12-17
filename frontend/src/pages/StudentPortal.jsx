import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function StudentPortal() {
    const [user] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    });
    const isStudent = user?.role === "student";
    const [studentId, setStudentId] = useState(() => {
        if (isStudent) return user.studentId || "";
        return localStorage.getItem("studentPortalId") || "";
    });
    const [portalData, setPortalData] = useState(null);
    const [loading, setLoading] = useState(Boolean(isStudent && studentId));
    const [submissionMessage, setSubmissionMessage] = useState("");
    const [submissionNotes, setSubmissionNotes] = useState({});
    const [submittingAssignmentId, setSubmittingAssignmentId] = useState("");

    const loadPortal = async () => {
        if (!studentId) return;
        try {
            const res = await api.get(`/student-portal/${studentId}`);
            setPortalData(res.data?.data || null);
        } catch (error) {
            console.error(error);
            setPortalData(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isStudent || !studentId) return undefined;
        let cancelled = false;
        api.get(`/student-portal/${studentId}`)
            .then((res) => {
                if (!cancelled) setPortalData(res.data?.data || null);
            })
            .catch((error) => {
                console.error(error);
                if (!cancelled) setPortalData(null);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isStudent, studentId]);

    const handleSubmit = async () => {
        localStorage.setItem("studentPortalId", studentId);
        setLoading(true);
        await loadPortal();
    };

    const submitAssignment = async (assignmentId) => {
        try {
            setSubmittingAssignmentId(assignmentId);
            const response = await api.post(`/assignments/${assignmentId}/submissions`, {
                note: submissionNotes[assignmentId] || ""
            });
            setSubmissionMessage(response.data?.message || "Assignment submitted.");
            await loadPortal();
        } catch (error) {
            setSubmissionMessage(error.response?.data?.message || "Unable to submit assignment.");
        } finally {
            setSubmittingAssignmentId("");
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10">
                    <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Student Portal</p>
                    <h1 className="mt-3 text-4xl font-bold">View your profile, attendance, results, fees, notices, assignments, and timetable</h1>
                    <p className="mt-4 max-w-3xl text-slate-300">This self-service view brings the most useful student workflows into a single dashboard.</p>
                </header>

                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                    {isStudent ? (
                        <p className="text-slate-300">Your attendance, marks, fees, assignments, and timetable are shown below.</p>
                    ) : (
                        <div className="flex flex-col gap-4 md:flex-row">
                            <input value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="Enter student ID or object ID" className="flex-1 rounded-3xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none" />
                            <button onClick={handleSubmit} className="rounded-3xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Load portal</button>
                        </div>
                    )}

                    {loading && <p className="mt-6 text-slate-400">Loading portal data...</p>}

                    {portalData && (
                        <div className="mt-8 space-y-6">
                            <div className="grid gap-6 lg:grid-cols-2">
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Student overview</h2>
                                    <div className="mt-4 space-y-2 text-slate-300">
                                        <p><span className="text-slate-500">Name:</span> {portalData.student?.name}</p>
                                        <p><span className="text-slate-500">Course:</span> {portalData.student?.course}</p>
                                        <p><span className="text-slate-500">Roll:</span> {portalData.student?.rollNumber}</p>
                                        <p><span className="text-slate-500">Attendance:</span> {portalData.summary?.attendancePercentage}%</p>
                                        <p><span className="text-slate-500">Pending fees:</span> {portalData.summary?.pendingFees}</p>
                                    </div>
                                </div>
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Latest notices</h2>
                                    <div className="mt-4 space-y-3">
                                        {(portalData.announcements || []).slice(0, 4).map((item) => (
                                            <div key={item._id} className="rounded-2xl border border-white/10 bg-slate-900/80 p-3">
                                                <strong>{item.title}</strong>
                                                <p className="mt-1 text-sm text-slate-400">{item.message}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                                <div className="rounded-2xl border border-cyan-500/20 bg-slate-950/80 p-4"><p className="text-sm text-slate-400">Overall attendance</p><p className="mt-2 text-3xl font-bold text-cyan-300">{portalData.summary?.attendancePercentage || 0}%</p></div>
                                <div className="rounded-2xl border border-emerald-500/20 bg-slate-950/80 p-4"><p className="text-sm text-slate-400">Present</p><p className="mt-2 text-3xl font-bold text-emerald-300">{portalData.summary?.presentCount || 0}</p></div>
                                <div className="rounded-2xl border border-rose-500/20 bg-slate-950/80 p-4"><p className="text-sm text-slate-400">Absent</p><p className="mt-2 text-3xl font-bold text-rose-300">{portalData.summary?.absentCount || 0}</p></div>
                                <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-4"><p className="text-sm text-slate-400">Total classes</p><p className="mt-2 text-3xl font-bold">{portalData.summary?.totalClasses || 0}</p></div>
                                <div className={`rounded-2xl border p-4 ${portalData.summary?.attendanceWarning ? "border-amber-500/40 bg-amber-500/10" : "border-white/10 bg-slate-950/80"}`}><p className="text-sm text-slate-400">Attendance status</p><p className="mt-2 font-semibold">{portalData.summary?.attendanceWarning ? "Below 70%" : "On track"}</p></div>
                            </div>

                            {portalData.summary?.attendanceWarning && <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-amber-200">Your attendance is below 70%. Please attend upcoming classes regularly.</p>}
                            {submissionMessage && <p className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3 text-cyan-200">{submissionMessage}</p>}

                            <section className="rounded-3xl border border-pink-500/20 bg-slate-950/80 p-6">
                                <h2 className="text-xl font-semibold">Upcoming examinations</h2>
                                <div className="mt-4 grid gap-3 md:grid-cols-2">
                                    {(portalData.examinations || []).map((exam) => (
                                        <div key={exam._id} className="rounded-2xl border border-white/10 bg-slate-900/80 p-4">
                                            <p className="font-semibold">{exam.title}</p>
                                            <p className="mt-1 text-sm text-slate-300">{exam.subject?.subjectName || "Subject"} - {exam.maxMarks} marks</p>
                                            <p className="mt-1 text-sm text-slate-400">{new Date(exam.examDate).toLocaleDateString()} · {exam.faculty?.fullName || "Faculty not assigned"}</p>
                                        </div>
                                    ))}
                                    {!portalData.examinations?.length && <p className="text-slate-400">No upcoming examinations are scheduled for your class.</p>}
                                </div>
                            </section>

                            <div className="grid gap-6 lg:grid-cols-2">
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Subject-wise attendance</h2>
                                    <div className="mt-4 space-y-3">
                                        {(portalData.summary?.subjectAttendance || []).map((item) => <div key={item.subject} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/80 p-3"><span>{item.subject}</span><span className="text-cyan-300">{item.presentCount}/{item.totalClasses} ({item.percentage}%)</span></div>)}
                                    </div>
                                </div>
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Attendance history</h2>
                                    <div className="mt-4 space-y-3">{(portalData.attendance || []).map((item) => <div key={item._id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/80 p-3"><span>{item.dateKey || new Date(item.date).toLocaleDateString()} · {item.subject}</span><span className={item.status === "Present" ? "text-emerald-300" : "text-rose-300"}>{item.status}</span></div>)}</div>
                                </div>
                            </div>

                            <div className="grid gap-6 xl:grid-cols-3">
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Attendance</h2>
                                    <div className="mt-4 space-y-3">
                                        {(portalData.attendance || []).slice(0, 5).map((item) => (
                                            <div key={item._id} className="rounded-2xl border border-cyan-500/20 bg-slate-900/80 p-3">
                                                <p>{item.subject || "Class"} — {item.status}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Results</h2>
                                    <div className="mt-4 space-y-3">
                                        {(portalData.results || []).slice(0, 5).map((item) => (
                                            <div key={item._id} className="rounded-2xl border border-emerald-500/20 bg-slate-900/80 p-3">
                                                <p>{item.subject || "Subject"}: {item.marks} / {item.maxMarks || 100} ({item.percentage ?? item.marks}%)</p>
                                                <p className="mt-1 text-sm text-slate-400">{item.grade || "Grade pending"}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Assignments</h2>
                                    <div className="mt-4 space-y-3">
                                        {(portalData.assignments || []).slice(0, 5).map((item) => (
                                            <div key={item._id} className="rounded-2xl border border-amber-500/20 bg-slate-900/80 p-3">
                                                <p>{item.title}</p>
                                                <p className="mt-1 text-sm text-slate-400">
                                                    Due: {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : "No deadline"}
                                                    {item.allocation?.subject?.subjectName ? ` · ${item.allocation.subject.subjectName}` : ""}
                                                </p>
                                                {item.submission && (
                                                    <p className={`mt-2 text-sm font-medium ${item.submission.isLate ? "text-rose-300" : "text-emerald-300"}`}>
                                                        {item.submission.status === "reviewed" ? "Reviewed" : "Submitted"}
                                                        {item.submission.isLate ? " · Late" : ""}
                                                        {item.submission.feedback ? ` · Feedback: ${item.submission.feedback}` : ""}
                                                    </p>
                                                )}
                                                {isStudent && (
                                                    <>
                                                        <textarea
                                                            value={submissionNotes[item._id] ?? item.submission?.note ?? ""}
                                                            onChange={(event) => setSubmissionNotes({ ...submissionNotes, [item._id]: event.target.value })}
                                                            maxLength={2000}
                                                            placeholder="Add your submission text or a note"
                                                            className="mt-3 min-h-20 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
                                                        />
                                                        <button
                                                            onClick={() => submitAssignment(item._id)}
                                                            disabled={submittingAssignmentId === item._id}
                                                            className="mt-3 rounded-xl bg-amber-400 px-3 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
                                                        >
                                                            {submittingAssignmentId === item._id ? "Submitting..." : item.submission ? "Resubmit" : "Submit assignment"}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                        {!portalData.assignments?.length && <p className="text-sm text-slate-400">No assignments have been assigned to your classes.</p>}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Transport</h2>
                                    {portalData.transport?.vehicleId ? <div className="mt-4 space-y-2 text-slate-300"><p>{portalData.transport.vehicleId.vehicleNumber}</p><p>{portalData.transport.vehicleId.route}</p><p>Driver: {portalData.transport.vehicleId.driverName}</p></div> : <p className="mt-4 text-slate-400">No vehicle assigned</p>}
                                </div>
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Library</h2>
                                    <div className="mt-4 space-y-3">{(portalData.libraryLoans || []).map((loan) => <div key={loan._id} className="rounded-xl border border-white/10 bg-slate-900/80 p-3"><p>{loan.bookId?.title || "Book"}</p><p className="mt-1 text-sm text-slate-400">Due {loan.dueAt ? new Date(loan.dueAt).toLocaleDateString() : "-"}</p></div>)}{!portalData.libraryLoans?.length && <p className="text-slate-400">No books currently issued</p>}</div>
                                </div>
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Timetable</h2>
                                    <div className="mt-4 space-y-3">{(portalData.timetable || []).map((item) => <div key={item._id} className="rounded-xl border border-white/10 bg-slate-900/80 p-3"><p>{item.dayOfWeek} · {item.startTime}-{item.endTime}</p><p className="mt-1 text-sm text-slate-400">{item.classroom}</p></div>)}{!portalData.timetable?.length && <p className="text-slate-400">No classes scheduled</p>}</div>
                                </div>
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">Leave requests</h2>{isStudent && <Link to="/apply-leave" className="text-sm font-semibold text-cyan-300 hover:text-cyan-100">Apply</Link>}</div>
                                    <div className="mt-4 space-y-3">{(portalData.leaves || []).slice(0, 5).map((leave) => <div key={leave._id} className="rounded-xl border border-white/10 bg-slate-900/80 p-3"><p>{leave.leaveType} · {leave.status}</p><p className="mt-1 text-sm text-slate-400">{new Date(leave.startDate).toLocaleDateString()} – {new Date(leave.endDate).toLocaleDateString()}</p></div>)}{!portalData.leaves?.length && <p className="text-slate-400">No leave requests</p>}</div>
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default StudentPortal;
