import { useEffect, useRef, useState } from "react";
import api from "../api/axios";

const today = () => new Date().toISOString().slice(0, 10);

function FacultyPortal() {
    const [user] = useState(() => {
        try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
    });
    const isFacultyUser = ["faculty", "language_teacher", "lab_assistant", "hod", "principal"].includes(user?.role);
    const [facultyId, setFacultyId] = useState(user?.facultyId || "");
    const [facultyOptions, setFacultyOptions] = useState([]);
    const [dashboard, setDashboard] = useState(null);
    const [departmentSubjects, setDepartmentSubjects] = useState([]);
    const [subjectsLoaded, setSubjectsLoaded] = useState(false);
    const [form, setForm] = useState({ studentId: "", subject: "", status: "Present", date: today() });
    const [marksForm, setMarksForm] = useState({ studentId: "", studentName: "", semester: "", subject: "", marks: "" });
    const [assignmentForm, setAssignmentForm] = useState({ title: "", description: "", dueDate: "", department: "", semester: "" });
    const [noteForm, setNoteForm] = useState({ title: "", description: "", department: "", semester: "" });
    const [examForm, setExamForm] = useState({ title: "", subject: "", examDate: "", totalMarks: "100" });
    const [leaveForm, setLeaveForm] = useState({ leaveType: "casual", startDate: today(), endDate: today(), reason: "" });
    const [leaveRecords, setLeaveRecords] = useState([]);
    const [leaveMessage, setLeaveMessage] = useState("");
    const [toast, setToast] = useState(null);
    const toastTimer = useRef(null);
    const [loading, setLoading] = useState(false);
    const [facultyError, setFacultyError] = useState("");

    const showToast = (message, type = "success") => {
        if (toastTimer.current) window.clearTimeout(toastTimer.current);
        setToast({ message, type });
        toastTimer.current = window.setTimeout(() => setToast(null), 3500);
    };

    useEffect(() => () => {
        if (toastTimer.current) window.clearTimeout(toastTimer.current);
    }, []);

    useEffect(() => {
        api.get("/faculty?limit=100")
            .then((res) => {
                const records = Array.isArray(res.data) ? res.data : res.data?.data || [];
                setFacultyOptions(records);
                setFacultyError("");
            })
            .catch((error) => {
                console.error(error);
                setFacultyError(error.response?.data?.message || "Unable to load faculty list.");
            });

        const stored = localStorage.getItem("facultyPortalId");
        if (!isFacultyUser && stored) {
            setFacultyId(stored);
        }
    }, [isFacultyUser]);

    useEffect(() => {
        if (isFacultyUser && user?.facultyId) {
            setFacultyId(user.facultyId);
            localStorage.setItem("facultyPortalId", user.facultyId);
        }
    }, [isFacultyUser, user?.facultyId]);

    const loadDashboard = async (selectedFacultyId = facultyId) => {
        if (!selectedFacultyId) return;
        setLoading(true);
        try {
            const res = await api.get(`/faculty-portal/${selectedFacultyId}`);
            const data = res.data?.data || null;
            setDashboard(data);
            const department = data?.faculty?.department;
            if (department) {
                const subjectsResponse = await api.get("/subjects", { params: { limit: 1000 } });
                const subjects = subjectsResponse.data?.data || [];
                const normalizedDepartment = String(department).trim().toLowerCase();
                const namedSubjects = subjects.filter((subject) => {
                    const subjectName = String(subject.subjectName || "").trim().toLowerCase();
                    return subjectName && subjectName !== normalizedDepartment;
                });
                setDepartmentSubjects(namedSubjects);
                setSubjectsLoaded(true);
            } else {
                setDepartmentSubjects([]);
                setSubjectsLoaded(false);
            }
        } catch (error) {
            console.error(error);
            setDepartmentSubjects([]);
            setSubjectsLoaded(false);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (facultyId) loadDashboard(facultyId);
    }, [facultyId]);

    const subjectOptions = Array.from(new Map(
        [...(dashboard?.allocations || []).map((allocation) => {
            const name = allocation.subject?.subjectName || allocation.subject?.subjectCode || allocation.subjectName || allocation.subjectCode;
            return name ? String(name).trim() : "";
        }), ...(subjectsLoaded ? departmentSubjects.map((subject) => {
            const name = subject.subjectName || subject.subjectCode;
            return name ? String(name).trim() : "";
        }) : [])]
            .filter((name) => name && String(name).trim().toLowerCase() !== String(dashboard?.faculty?.department || "").trim().toLowerCase())
            .map((name) => [name, { id: name, name }]))
    .values());

    useEffect(() => {
        if (!isFacultyUser || !user?.facultyId) return;
        api.get(`/leave/my-leaves/${user.facultyId}`)
            .then((res) => setLeaveRecords(res.data?.data || []))
            .catch((error) => setLeaveMessage(error.response?.data?.message || "Unable to load leave requests."));
    }, [isFacultyUser, user?.facultyId]);

    const handleAttendanceSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/attendance`, form);
            setForm({ studentId: "", subject: "", status: "Present", date: today() });
            showToast("Attendance saved successfully.");
            await loadDashboard();
        } catch (error) {
            console.error(error);
            showToast(error.response?.data?.message || "Attendance could not be saved.", "error");
        }
    };

    const handleMarksSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/marks`, marksForm);
            setMarksForm({ studentId: "", studentName: "", semester: "", subject: "", marks: "" });
            showToast("Marks uploaded successfully.");
            await loadDashboard();
        } catch (error) {
            console.error(error);
            showToast(error.response?.data?.message || "Marks could not be uploaded.", "error");
        }
    };

    const handleAssignmentSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/assignments`, assignmentForm);
            setAssignmentForm({ title: "", description: "", dueDate: "", department: "", semester: "" });
            showToast("Assignment created successfully.");
            await loadDashboard();
        } catch (error) {
            console.error(error);
            showToast(error.response?.data?.message || "Assignment could not be created.", "error");
        }
    };

    const handleNotesSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/notes`, noteForm);
            setNoteForm({ title: "", description: "", department: "", semester: "" });
            showToast("Notes created successfully.");
            await loadDashboard();
        } catch (error) {
            console.error(error);
            showToast(error.response?.data?.message || "Notes could not be created.", "error");
        }
    };

    const handleExamSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/exams`, examForm);
            setExamForm({ title: "", subject: "", examDate: "", totalMarks: "100" });
            showToast("Exam created successfully.");
            await loadDashboard();
        } catch (error) {
            console.error(error);
            showToast(error.response?.data?.message || "Exam could not be created.", "error");
        }
    };

    const handleLeaveSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post("/leave/apply", { ...leaveForm, facultyId: user?.facultyId || facultyId });
            setLeaveForm({ leaveType: "casual", startDate: today(), endDate: today(), reason: "" });
            setLeaveMessage("Leave request sent to the HOD and principal for approval.");
            showToast("Leave request submitted successfully.");
            if (user?.facultyId) {
                const response = await api.get(`/leave/my-leaves/${user.facultyId}`);
                setLeaveRecords(response.data?.data || []);
            }
        } catch (error) {
            setLeaveMessage(error.response?.data?.message || "Unable to submit leave request.");
            showToast(error.response?.data?.message || "Leave request could not be submitted.", "error");
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 px-6 py-10 text-white [&_input]:text-white [&_select]:text-white [&_textarea]:text-white [&_input::placeholder]:text-slate-500 [&_textarea::placeholder]:text-slate-500">
            <div className="mx-auto max-w-7xl space-y-8">
                {toast && (
                    <div className={`fixed right-6 top-6 z-50 max-w-sm rounded-2xl border px-5 py-4 text-sm font-semibold shadow-2xl ${toast.type === "error" ? "border-rose-400/40 bg-rose-950 text-rose-100" : "border-emerald-400/40 bg-emerald-950 text-emerald-100"}`} role="status">
                        {toast.message}
                    </div>
                )}
                <header className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10">
                    <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Faculty Portal</p>
                    <h1 className="mt-3 text-4xl font-bold">Attendance, marks, assignments, notes, exams, leave, and salary at a glance</h1>
                    <p className="mt-4 max-w-3xl text-slate-300">This workspace gives faculty a single place to manage daily academic operations.</p>
                </header>

                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                    <div className="flex flex-col gap-4 md:flex-row">
                        <select value={facultyId} onChange={(e) => setFacultyId(e.target.value)} disabled={isFacultyUser} className="flex-1 rounded-3xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none disabled:cursor-not-allowed disabled:opacity-70">
                            <option value="">Choose faculty or demo faculty ID</option>
                            {facultyOptions.map((faculty) => (
                                <option key={faculty._id} value={faculty.employeeId || faculty._id}>
                                    {faculty.fullName} - {faculty.employeeId} - {faculty.subject || "No subject"}
                                </option>
                            ))}
                        </select>
                        <input value={facultyId} onChange={(e) => setFacultyId(e.target.value)} placeholder="Employee ID, e.g. FAC-DEMO-001" disabled={isFacultyUser} className="flex-1 rounded-3xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-70" />
                        <button onClick={() => { localStorage.setItem("facultyPortalId", facultyId); loadDashboard(); }} className="rounded-3xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Load dashboard</button>
                    </div>

                    {facultyError && <p className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-200">{facultyError}</p>}

                    {loading && <p className="mt-6 text-slate-400">Loading faculty dashboard...</p>}

                    {dashboard && (
                        <div className="mt-8 space-y-8">
                            <div className="grid gap-6 lg:grid-cols-2">
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Faculty overview</h2>
                                    <div className="mt-4 space-y-2 text-slate-300">
                                        <p><span className="text-slate-500">Name:</span> {dashboard.faculty?.fullName}</p>
                                        <p><span className="text-slate-500">Department:</span> {dashboard.faculty?.department}</p>
                                        <p><span className="text-slate-500">Designation:</span> {dashboard.faculty?.designation}</p>
                                        <p><span className="text-slate-500">Employee ID:</span> {dashboard.faculty?.employeeId}</p>
                                        <p><span className="text-slate-500">Assigned subjects:</span> {(dashboard.allocations || []).map((allocation) => allocation.subject?.subjectName || allocation.subject?.subjectCode).filter(Boolean).join(", ") || "No subjects assigned"}</p>
                                    </div>
                                </div>
                                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Recent activity</h2>
                                    <div className="mt-4 space-y-3">
                                        {(dashboard.attendance || []).slice(0, 4).map((item) => (
                                            <div key={item._id} className="rounded-2xl border border-cyan-500/20 bg-slate-900/80 p-3">
                                                <p>{item.subject || "Class"} — {item.status}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-6 xl:grid-cols-2">
                                <form onSubmit={handleAttendanceSubmit} className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Mark attendance</h2>
                                    <div className="mt-4 space-y-3">
                                        <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white" required>
                                            <option value="">Choose assigned student</option>
                                            {(dashboard.students || []).map((student) => <option key={student._id} value={student._id}>{student.name} - {student.rollNumber}</option>)}
                                        </select>
                                        <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white" required>
                                            <option value="">Choose assigned subject</option>
                                            {subjectOptions.map((subject) => <option key={subject.id} value={subject.name}>{subject.name}</option>)}
                                        </select>
                                        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white">
                                            <option value="Present">Present</option>
                                            <option value="Absent">Absent</option>
                                            <option value="Leave">Leave</option>
                                        </select>
                                        <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white" />
                                        <button type="submit" className="rounded-2xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Save attendance</button>
                                    </div>
                                </form>

                                <form onSubmit={handleMarksSubmit} className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Upload marks</h2>
                                    <div className="mt-4 space-y-3">
                                        <input value={marksForm.studentId} onChange={(e) => setMarksForm({ ...marksForm, studentId: e.target.value })} placeholder="Student ID" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
                                        <input value={marksForm.studentName} onChange={(e) => setMarksForm({ ...marksForm, studentName: e.target.value })} placeholder="Student Name" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <input value={marksForm.semester} onChange={(e) => setMarksForm({ ...marksForm, semester: e.target.value })} placeholder="Semester" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <select value={marksForm.subject} onChange={(e) => setMarksForm({ ...marksForm, subject: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white" required>
                                            <option value="">Choose assigned subject</option>
                                            {subjectOptions.map((subject) => <option key={subject.id} value={subject.name}>{subject.name}</option>)}
                                        </select>
                                        <input type="number" value={marksForm.marks} onChange={(e) => setMarksForm({ ...marksForm, marks: e.target.value })} placeholder="Marks" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
                                        <button type="submit" className="rounded-2xl bg-emerald-500 px-5 py-3 font-semibold text-slate-950">Save marks</button>
                                    </div>
                                </form>
                            </div>

                            <div className="grid gap-6 xl:grid-cols-2">
                                <form onSubmit={handleAssignmentSubmit} className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Upload assignment</h2>
                                    <div className="mt-4 space-y-3">
                                        <input value={assignmentForm.title} onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })} placeholder="Title" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
                                        <textarea value={assignmentForm.description} onChange={(e) => setAssignmentForm({ ...assignmentForm, description: e.target.value })} placeholder="Description" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <input type="date" value={assignmentForm.dueDate} onChange={(e) => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <input value={assignmentForm.department} onChange={(e) => setAssignmentForm({ ...assignmentForm, department: e.target.value })} placeholder="Department" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <input value={assignmentForm.semester} onChange={(e) => setAssignmentForm({ ...assignmentForm, semester: e.target.value })} placeholder="Semester" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <button type="submit" className="rounded-2xl bg-amber-500 px-5 py-3 font-semibold text-slate-950">Create assignment</button>
                                    </div>
                                </form>

                                <form onSubmit={handleNotesSubmit} className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Upload notes</h2>
                                    <div className="mt-4 space-y-3">
                                        <input value={noteForm.title} onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })} placeholder="Title" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
                                        <textarea value={noteForm.description} onChange={(e) => setNoteForm({ ...noteForm, description: e.target.value })} placeholder="Description" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <input value={noteForm.department} onChange={(e) => setNoteForm({ ...noteForm, department: e.target.value })} placeholder="Department" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <input value={noteForm.semester} onChange={(e) => setNoteForm({ ...noteForm, semester: e.target.value })} placeholder="Semester" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <button type="submit" className="rounded-2xl bg-violet-500 px-5 py-3 font-semibold text-slate-950">Create notes</button>
                                    </div>
                                </form>
                            </div>

                            <form onSubmit={handleExamSubmit} className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                <h2 className="text-xl font-semibold">Create exam</h2>
                                <div className="mt-4 grid gap-4 md:grid-cols-2">
                                    <input value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })} placeholder="Exam title" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
                                    <input value={examForm.subject} onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })} placeholder="Subject" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
                                    <input type="date" value={examForm.examDate} onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                    <input type="number" value={examForm.totalMarks} onChange={(e) => setExamForm({ ...examForm, totalMarks: e.target.value })} placeholder="Total marks" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                </div>
                                <button type="submit" className="mt-4 rounded-2xl bg-pink-500 px-5 py-3 font-semibold text-slate-950">Create exam</button>
                            </form>

                            <div className="grid gap-6 xl:grid-cols-2">
                                <form onSubmit={handleLeaveSubmit} className="rounded-3xl border border-orange-500/20 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Request leave</h2>
                                    <p className="mt-2 text-sm text-slate-400">Your request will be available to the HOD and principal.</p>
                                    <div className="mt-4 space-y-3">
                                        <select value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white"><option value="casual">Casual Leave</option><option value="sick">Sick Leave</option><option value="earned">Earned Leave</option><option value="other">Other</option></select>
                                        <div className="grid gap-3 sm:grid-cols-2"><input type="date" value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white" required /><input type="date" value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white" required /></div>
                                        <textarea value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Reason for leave" className="min-h-28 w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white placeholder:text-slate-500" required />
                                        <button type="submit" className="rounded-2xl bg-orange-500 px-5 py-3 font-semibold text-slate-950">Send leave request</button>
                                    </div>
                                    {leaveMessage && <p className="mt-4 text-sm text-orange-200">{leaveMessage}</p>}
                                </form>
                                <section className="rounded-3xl border border-white/10 bg-slate-950/80 p-6"><h2 className="text-xl font-semibold">My leave requests</h2><div className="mt-4 space-y-3">{leaveRecords.map((leave) => <div key={leave._id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/80 p-3"><span>{leave.leaveType} · {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}</span><span className={leave.status === "approved" ? "text-emerald-300" : leave.status === "rejected" ? "text-rose-300" : "text-amber-300"}>{leave.status}</span></div>)}{!leaveRecords.length && <p className="text-sm text-slate-400">No leave requests yet.</p>}</div></section>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default FacultyPortal;
