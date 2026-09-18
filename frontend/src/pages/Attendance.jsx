import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

const today = () => {
    const date = new Date();
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

function Attendance() {
    const [user] = useState(() => {
        try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
    });
    const [facultyId, setFacultyId] = useState(user?.facultyId || localStorage.getItem("facultyPortalId") || "");
    const [roster, setRoster] = useState({ allocations: [], students: [], attendance: [] });
    const [history, setHistory] = useState([]);
    const [selectedDate, setSelectedDate] = useState(today);
    const [allocationId, setAllocationId] = useState("");
    const [statusByStudent, setStatusByStudent] = useState({});
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const selectedAllocation = useMemo(
        () => roster.allocations.find((allocation) => allocation._id === allocationId),
        [roster.allocations, allocationId]
    );

    const loadRoster = async () => {
        if (!facultyId) return;
        setLoading(true);
        try {
            const response = await api.get("/attendance/roster", { params: { facultyId, allocationId, date: selectedDate } });
            const data = response.data || {};
            setRoster(data);
            setStatusByStudent(Object.fromEntries((data.students || []).map((student) => {
                const saved = (data.attendance || []).find((record) => String(record.studentId) === String(student._id));
                return [student._id, saved?.status || "Present"];
            })));
            if (!allocationId && data.allocations?.length) setAllocationId(data.allocations[0]._id);
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to load attendance roster.");
        } finally { setLoading(false); }
    };

    const loadHistory = async () => {
        if (!facultyId) return;
        try {
            const response = await api.get("/attendance", { params: { facultyId } });
            setHistory(response.data || []);
        } catch (error) { setMessage(error.response?.data?.message || "Unable to load attendance history."); }
    };

    useEffect(() => { loadRoster(); loadHistory(); }, [facultyId, selectedDate, allocationId]);

    useEffect(() => {
        const timer = setInterval(() => setSelectedDate((current) => {
            const currentDay = today();
            return current === currentDay ? current : currentDay;
        }), 60000);
        return () => clearInterval(timer);
    }, []);

    const saveAttendance = async () => {
        if (!selectedAllocation || !roster.students.length) return;
        setLoading(true);
        setMessage("");
        try {
            await api.post("/attendance/bulk", {
                facultyId,
                allocationId: selectedAllocation._id,
                subject: selectedAllocation.subject?.subjectName || selectedAllocation.subject?.subjectCode,
                className: selectedAllocation.className,
                section: selectedAllocation.section,
                date: selectedDate,
                records: roster.students.map((student) => ({ studentId: student._id, status: statusByStudent[student._id] || "Present" }))
            });
            setMessage(`Attendance saved for ${selectedDate}.`);
            await loadRoster();
            await loadHistory();
        } catch (error) { setMessage(error.response?.data?.message || "Unable to save attendance."); }
        finally { setLoading(false); }
    };

    return (
        <div className="min-h-screen bg-slate-950 p-6 text-white md:p-10">
            <div className="mx-auto max-w-7xl space-y-8">
                <header><p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Attendance</p><h1 className="mt-2 text-4xl font-bold">Daily class attendance</h1><p className="mt-3 text-slate-400">Previous dates remain stored. Select a date to load or edit its records.</p></header>
                <section className="grid gap-4 rounded-3xl border border-white/10 bg-slate-900/80 p-6 md:grid-cols-4">
                    <input value={facultyId} onChange={(event) => setFacultyId(event.target.value)} placeholder="Faculty ID" className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />
                    <select value={allocationId} onChange={(event) => setAllocationId(event.target.value)} className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3"><option value="">Select class and subject</option>{roster.allocations.map((allocation) => <option key={allocation._id} value={allocation._id}>{allocation.className || allocation.department} / Section {allocation.section} / {allocation.subject?.subjectName || allocation.subject?.subjectCode}</option>)}</select>
                    <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />
                    <button onClick={saveAttendance} disabled={loading || !selectedAllocation} className="rounded-2xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50">{loading ? "Saving..." : "Save attendance"}</button>
                </section>
                {message && <p className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-cyan-200">{message}</p>}
                <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80"><div className="border-b border-white/10 p-6"><h2 className="text-xl font-semibold">{selectedAllocation ? `${selectedAllocation.className || selectedAllocation.department} / Section ${selectedAllocation.section}` : "Select a class"}</h2><p className="mt-1 text-sm text-slate-400">{selectedAllocation?.subject?.subjectName || "Students assigned to the selected subject"} on {selectedDate}</p></div><div className="divide-y divide-white/10">{roster.students.map((student) => <div key={student._id} className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between"><div><p className="font-semibold">{student.name}</p><p className="text-sm text-slate-400">{student.rollNumber} · {student.section || selectedAllocation?.section}</p></div><select value={statusByStudent[student._id] || "Present"} onChange={(event) => setStatusByStudent((current) => ({ ...current, [student._id]: event.target.value }))} className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2"><option value="Present">Present</option><option value="Absent">Absent</option></select></div>)}{!roster.students.length && <p className="p-6 text-slate-400">No students are assigned to this class and subject.</p>}</div></section>
                <section className="overflow-auto rounded-3xl border border-white/10 bg-slate-900/80 p-6"><h2 className="mb-4 text-xl font-semibold">Attendance history</h2><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b border-white/10 text-slate-400"><th className="p-3">Date</th><th className="p-3">Student</th><th className="p-3">Subject</th><th className="p-3">Class</th><th className="p-3">Status</th></tr></thead><tbody>{history.map((record) => <tr key={record._id} className="border-b border-white/5"><td className="p-3">{record.dateKey || new Date(record.date).toLocaleDateString()}</td><td className="p-3">{record.studentId?.name || record.studentId}</td><td className="p-3">{record.subject}</td><td className="p-3">{record.className || "-"} / {record.section || "-"}</td><td className="p-3">{record.status}</td></tr>)}</tbody></table></section>
            </div>
        </div>
    );
}

export default Attendance;