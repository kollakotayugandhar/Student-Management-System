import { useEffect, useState } from "react";
import api from "../api/axios";

function FacultyPortal() {
    const [facultyId, setFacultyId] = useState("");
    const [facultyOptions, setFacultyOptions] = useState([]);
    const [dashboard, setDashboard] = useState(null);
    const [form, setForm] = useState({ studentId: "", subject: "", status: "Present", date: "" });
    const [marksForm, setMarksForm] = useState({ studentId: "", studentName: "", semester: "", subject: "", marks: "" });
    const [assignmentForm, setAssignmentForm] = useState({ title: "", description: "", dueDate: "", department: "", semester: "" });
    const [noteForm, setNoteForm] = useState({ title: "", description: "", department: "", semester: "" });
    const [examForm, setExamForm] = useState({ title: "", subject: "", examDate: "", totalMarks: "100" });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        api.get("/faculty?limit=100")
            .then((res) => setFacultyOptions(res.data?.data || []))
            .catch((error) => console.error(error));

        const stored = localStorage.getItem("facultyPortalId");
        if (stored) {
            setFacultyId(stored);
        }
    }, []);

    const loadDashboard = async () => {
        if (!facultyId) return;
        setLoading(true);
        try {
            const res = await api.get(`/faculty-portal/${facultyId}`);
            setDashboard(res.data?.data || null);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleAttendanceSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/attendance`, form);
            setForm({ studentId: "", subject: "", status: "Present", date: "" });
            await loadDashboard();
        } catch (error) {
            console.error(error);
        }
    };

    const handleMarksSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/marks`, marksForm);
            setMarksForm({ studentId: "", studentName: "", semester: "", subject: "", marks: "" });
            await loadDashboard();
        } catch (error) {
            console.error(error);
        }
    };

    const handleAssignmentSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/assignments`, assignmentForm);
            setAssignmentForm({ title: "", description: "", dueDate: "", department: "", semester: "" });
            await loadDashboard();
        } catch (error) {
            console.error(error);
        }
    };

    const handleNotesSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/notes`, noteForm);
            setNoteForm({ title: "", description: "", department: "", semester: "" });
            await loadDashboard();
        } catch (error) {
            console.error(error);
        }
    };

    const handleExamSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post(`/faculty-portal/${facultyId}/exams`, examForm);
            setExamForm({ title: "", subject: "", examDate: "", totalMarks: "100" });
            await loadDashboard();
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10">
                    <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Faculty Portal</p>
                    <h1 className="mt-3 text-4xl font-bold">Attendance, marks, assignments, notes, exams, leave, and salary at a glance</h1>
                    <p className="mt-4 max-w-3xl text-slate-300">This workspace gives faculty a single place to manage daily academic operations.</p>
                </header>

                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                    <div className="flex flex-col gap-4 md:flex-row">
                        <select value={facultyId} onChange={(e) => setFacultyId(e.target.value)} className="flex-1 rounded-3xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none">
                            <option value="">Choose faculty or demo faculty ID</option>
                            {facultyOptions.map((faculty) => (
                                <option key={faculty._id} value={faculty.employeeId || faculty._id}>
                                    {faculty.fullName} - {faculty.employeeId} - {faculty.subject || "No subject"}
                                </option>
                            ))}
                        </select>
                        <input value={facultyId} onChange={(e) => setFacultyId(e.target.value)} placeholder="Employee ID, e.g. FAC-DEMO-001" className="flex-1 rounded-3xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none" />
                        <button onClick={() => { localStorage.setItem("facultyPortalId", facultyId); loadDashboard(); }} className="rounded-3xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Load dashboard</button>
                    </div>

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
                                        <p><span className="text-slate-500">Assigned subjects:</span> {(dashboard.allocations || []).map((allocation) => allocation.subject?.subjectName || allocation.subject).join(", ") || dashboard.faculty?.subject || "None"}</p>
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
                                        <input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} placeholder="Student ID" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
                                        <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3">
                                            <option value="Present">Present</option>
                                            <option value="Absent">Absent</option>
                                            <option value="Leave">Leave</option>
                                        </select>
                                        <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <button type="submit" className="rounded-2xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Save attendance</button>
                                    </div>
                                </form>

                                <form onSubmit={handleMarksSubmit} className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                    <h2 className="text-xl font-semibold">Upload marks</h2>
                                    <div className="mt-4 space-y-3">
                                        <input value={marksForm.studentId} onChange={(e) => setMarksForm({ ...marksForm, studentId: e.target.value })} placeholder="Student ID" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
                                        <input value={marksForm.studentName} onChange={(e) => setMarksForm({ ...marksForm, studentName: e.target.value })} placeholder="Student Name" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <input value={marksForm.semester} onChange={(e) => setMarksForm({ ...marksForm, semester: e.target.value })} placeholder="Semester" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" />
                                        <input value={marksForm.subject} onChange={(e) => setMarksForm({ ...marksForm, subject: e.target.value })} placeholder="Subject" className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3" required />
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
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default FacultyPortal;
