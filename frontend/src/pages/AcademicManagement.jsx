import { useEffect, useState } from "react";
import api from "../api/axios";

function AcademicManagement() {
    const [overview, setOverview] = useState({ years: [], semesters: [], regulations: [], electives: [], calendar: [] });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await api.get("/academic/overview");
                setOverview(res.data?.data || { years: [], semesters: [], regulations: [], electives: [], calendar: [] });
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        load();
    }, []);

    return (
        <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10">
                    <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Academic Management</p>
                    <h1 className="mt-3 text-4xl font-bold">Multiple academic years, semesters, regulations, electives, and calendar events</h1>
                    <p className="mt-4 max-w-3xl text-slate-300">This section now supports a lightweight academic administration workflow for the existing ERP portal.</p>
                </header>

                {loading ? (
                    <p className="text-slate-400">Loading academic data...</p>
                ) : (
                    <div className="grid gap-6 xl:grid-cols-2">
                        <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                            <h2 className="text-2xl font-semibold">Academic years</h2>
                            <div className="mt-4 space-y-3">
                                {overview.years.map((item) => (
                                    <div key={item._id} className="rounded-2xl border border-cyan-500/20 bg-slate-950/80 p-4">
                                        <div className="flex items-center justify-between">
                                            <strong>{item.name}</strong>
                                            <span className="text-sm text-cyan-200">{item.status}</span>
                                        </div>
                                        <p className="mt-2 text-sm text-slate-400">{item.startYear} - {item.endYear}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                            <h2 className="text-2xl font-semibold">Semesters</h2>
                            <div className="mt-4 space-y-3">
                                {overview.semesters.map((item) => (
                                    <div key={item._id} className="rounded-2xl border border-emerald-500/20 bg-slate-950/80 p-4">
                                        <div className="flex items-center justify-between">
                                            <strong>{item.title}</strong>
                                            <span className="text-sm text-emerald-200">{item.status}</span>
                                        </div>
                                        <p className="mt-2 text-sm text-slate-400">Year: {item.academicYear} • Semester {item.semesterNumber}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                            <h2 className="text-2xl font-semibold">Regulations</h2>
                            <div className="mt-4 space-y-3">
                                {overview.regulations.map((item) => (
                                    <div key={item._id} className="rounded-2xl border border-violet-500/20 bg-slate-950/80 p-4">
                                        <strong>{item.name}</strong>
                                        <p className="mt-2 text-sm text-slate-400">Code: {item.code}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                            <h2 className="text-2xl font-semibold">Electives</h2>
                            <div className="mt-4 space-y-3">
                                {overview.electives.map((item) => (
                                    <div key={item._id} className="rounded-2xl border border-amber-500/20 bg-slate-950/80 p-4">
                                        <div className="flex items-center justify-between">
                                            <strong>{item.subjectName}</strong>
                                            <span className="text-sm text-amber-200">{item.credits} credits</span>
                                        </div>
                                        <p className="mt-2 text-sm text-slate-400">{item.department} • Semester {item.semester}</p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                )}
            </div>
        </div>
    );
}

export default AcademicManagement;
