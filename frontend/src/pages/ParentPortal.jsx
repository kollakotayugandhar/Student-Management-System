import { useEffect, useState } from "react";
import api from "../api/axios";
import StudentPicker from "../components/StudentPicker";
import { useCollegeBranding } from "../context/BrandingContext";

function ParentPortal() {
    const [studentId, setStudentId] = useState("");
    const [students, setStudents] = useState([]);
    const [portalData, setPortalData] = useState(null);
    const [loading, setLoading] = useState(false);
    const { branding, logoSrc } = useCollegeBranding();

    useEffect(() => {
        api.get("/students")
            .then((response) => setStudents((Array.isArray(response.data) ? response.data : []).filter((student) => student.status === "active")))
            .catch((error) => console.error(error));
    }, []);

    const handleFetch = async () => {
        if (!studentId) return;
        setLoading(true);
        try {
            const res = await api.get(`/erp/parent-portal/${studentId}`);
            setPortalData(res.data?.data || null);
        } catch (error) {
            console.error(error);
            setPortalData(null);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white px-6 py-10">
            <div className="mx-auto max-w-6xl space-y-8">
                <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10 backdrop-blur-xl">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4">
                            {logoSrc && <img src={logoSrc} alt={`${branding.collegeName} logo`} className="h-16 w-16 rounded-2xl object-cover" />}
                            <div>
                                <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Parent Portal</p>
                                <h1 className="mt-2 text-4xl font-bold text-white">Track student progress</h1>
                                <p className="mt-3 max-w-2xl text-slate-300">Access the latest attendance, fee status, and exam results for a student record.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/20">
                    <div className="flex flex-col gap-4 md:flex-row">
                        <StudentPicker
                            students={students}
                            value={studentId}
                            onChange={setStudentId}
                            placeholder="Search or choose a student"
                            className="flex-1"
                        />
                        <button onClick={handleFetch} className="rounded-3xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Load portal</button>
                    </div>

                    {loading && <p className="mt-6 text-slate-400">Loading student portal data…</p>}

                    {!loading && portalData && (
                        <div className="mt-8 grid gap-6 lg:grid-cols-2">
                            <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                <h2 className="text-xl font-semibold text-white">Student Overview</h2>
                                <div className="mt-4 space-y-3 text-slate-300">
                                    <p><span className="text-slate-500">Name:</span> {portalData.student?.name}</p>
                                    <p><span className="text-slate-500">Roll:</span> {portalData.student?.rollNumber}</p>
                                    <p><span className="text-slate-500">Course:</span> {portalData.student?.course}</p>
                                    <p><span className="text-slate-500">Phone:</span> {portalData.student?.phone || "—"}</p>
                                </div>
                            </div>
                            <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                <h2 className="text-xl font-semibold text-white">Fee Status</h2>
                                <div className="mt-4 space-y-3 text-slate-300">
                                    <p><span className="text-slate-500">Total:</span> {portalData.fee?.totalFees ?? 0}</p>
                                    <p><span className="text-slate-500">Paid:</span> {portalData.fee?.paidFees ?? 0}</p>
                                    <p><span className="text-slate-500">Pending:</span> {portalData.fee?.pendingFees ?? 0}</p>
                                    <p><span className="text-slate-500">Status:</span> {portalData.fee?.status || "Pending"}</p>
                                </div>
                            </div>
                            <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                <h2 className="text-xl font-semibold text-white">Recent Attendance</h2>
                                <div className="mt-4 space-y-3 text-slate-300">
                                    {(portalData.attendance || []).slice(0, 4).map((entry) => (
                                        <div key={entry._id} className="rounded-2xl border border-white/10 bg-slate-900/80 p-3">
                                            <p>{entry.subject || "General"} — {entry.status}</p>
                                            <p className="mt-1 text-sm text-slate-500">{new Date(entry.date).toLocaleDateString()}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6">
                                <h2 className="text-xl font-semibold text-white">Latest Results</h2>
                                <div className="mt-4 space-y-3 text-slate-300">
                                    {(portalData.results || []).slice(0, 4).map((entry) => (
                                        <div key={entry._id} className="rounded-2xl border border-white/10 bg-slate-900/80 p-3">
                                            <p>{entry.subject || "Subject"}: {entry.marks}</p>
                                            <p className="mt-1 text-sm text-slate-500">{entry.semester}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default ParentPortal;
