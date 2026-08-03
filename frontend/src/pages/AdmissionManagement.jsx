import { useEffect, useState } from "react";
import api from "../api/axios";

function AdmissionManagement() {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ applicantName: "", email: "", phone: "", course: "", academicYear: "" });

    const loadApplications = async () => {
        try {
            const res = await api.get("/admission/applications");
            setApplications(res.data?.data || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadApplications();
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        try {
            await api.post("/admission/apply", form);
            setForm({ applicantName: "", email: "", phone: "", course: "", academicYear: "" });
            await loadApplications();
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10">
                    <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Admission Management</p>
                    <h1 className="mt-3 text-4xl font-bold">Online admissions, approval workflow, merit list, and payment tracking</h1>
                    <p className="mt-4 max-w-3xl text-slate-300">The portal now supports application intake and a basic approval pipeline for admissions.</p>
                </header>

                <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
                    <form onSubmit={handleSubmit} className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                        <h2 className="text-2xl font-semibold">Apply for admission</h2>
                        <div className="mt-5 space-y-4">
                            <input value={form.applicantName} onChange={(e) => setForm({ ...form, applicantName: e.target.value })} placeholder="Applicant name" className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 px-4 py-3" required />
                            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 px-4 py-3" required />
                            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 px-4 py-3" />
                            <input value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} placeholder="Course" className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 px-4 py-3" required />
                            <input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} placeholder="Academic year" className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 px-4 py-3" />
                            <button type="submit" className="rounded-2xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Submit application</button>
                        </div>
                    </form>

                    <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                        <h2 className="text-2xl font-semibold">Admission pipeline</h2>
                        {loading ? (
                            <p className="mt-4 text-slate-400">Loading applications...</p>
                        ) : (
                            <div className="mt-5 space-y-3">
                                {applications.map((item) => (
                                    <div key={item._id} className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4">
                                        <div className="flex items-center justify-between">
                                            <strong>{item.applicantName}</strong>
                                            <span className="text-sm text-cyan-200">{item.status}</span>
                                        </div>
                                        <p className="mt-2 text-sm text-slate-400">{item.course} • {item.academicYear || "N/A"}</p>
                                        <p className="mt-1 text-sm text-slate-400">Email: {item.email}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

export default AdmissionManagement;
