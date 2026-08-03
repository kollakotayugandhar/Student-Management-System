import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useCollegeBranding } from "../context/BrandingContext";

function ERPModules() {
    const navigate = useNavigate();
    const { branding, logoSrc } = useCollegeBranding();
    const [summary, setSummary] = useState(null);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [summaryRes, departmentsRes] = await Promise.all([
                    api.get("/erp/module-summary"),
                    api.get("/erp/departments")
                ]);
                setSummary(summaryRes.data?.data || null);
                setDepartments(departmentsRes.data?.data || []);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const cards = useMemo(() => [
        { title: "Student Management", description: "Admissions, profiles, and academic records", path: "/students" },
        { title: "Parent Portal", description: "Student milestones, fee status, and attendance", path: "/parent-portal" },
        { title: "Faculty Management", description: "Faculty directory, assignments, and roles", path: "/faculty/management" },
        { title: "Attendance & Results", description: "Classroom and exam tracking", path: "/attendance" },
        { title: "Reports", description: "PDF and CSV reports for stakeholders", path: "/reports" },
        { title: "Library & Transport", description: "Library activity and transport movement", path: "/library" }
    ], []);

    return (
        <div className="min-h-screen bg-slate-950 text-white px-6 py-10">
            <div className="mx-auto max-w-7xl space-y-8">
                <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10 backdrop-blur-xl">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4">
                            {logoSrc && <img src={logoSrc} alt={`${branding.collegeName} logo`} className="h-16 w-16 rounded-2xl object-cover" />}
                            <div>
                                <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">ERP Modules</p>
                                <h1 className="mt-2 text-4xl font-bold text-white">Campus operations at a glance</h1>
                                <p className="mt-3 max-w-2xl text-slate-300">This consolidated view keeps the most important modules accessible from one dashboard.</p>
                            </div>
                        </div>
                        <button onClick={() => navigate("/dashboard")} className="rounded-3xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Go to dashboard</button>
                    </div>
                </section>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-xl shadow-slate-950/20">
                        <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Active Students</p>
                        <p className="mt-4 text-4xl font-bold text-cyan-300">{loading ? "—" : summary?.students ?? 0}</p>
                    </div>
                    <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-xl shadow-slate-950/20">
                        <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Attendance Entries</p>
                        <p className="mt-4 text-4xl font-bold text-emerald-300">{loading ? "—" : summary?.attendance ?? 0}</p>
                    </div>
                    <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-xl shadow-slate-950/20">
                        <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Assignments</p>
                        <p className="mt-4 text-4xl font-bold text-fuchsia-300">{loading ? "—" : summary?.assignments ?? 0}</p>
                    </div>
                </div>

                <div className="grid gap-6 xl:grid-cols-[0.9fr_0.65fr]">
                    <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-semibold text-white">Core modules</h2>
                                <p className="mt-2 text-slate-400">Jump into the most used college workflows.</p>
                            </div>
                        </div>
                        <div className="mt-6 grid gap-4 md:grid-cols-2">
                            {cards.map((card) => (
                                <button key={card.title} onClick={() => navigate(card.path)} className="rounded-3xl border border-white/10 bg-slate-950/80 p-5 text-left transition hover:border-cyan-400 hover:bg-slate-900">
                                    <p className="text-lg font-semibold text-white">{card.title}</p>
                                    <p className="mt-2 text-sm text-slate-400">{card.description}</p>
                                </button>
                            ))}
                        </div>
                    </section>

                    <aside className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/20">
                        <h2 className="text-2xl font-semibold text-white">Department snapshot</h2>
                        <div className="mt-6 space-y-4">
                            {departments.map((department) => (
                                <div key={department.name} className="rounded-3xl border border-white/10 bg-slate-950/80 p-4">
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <p className="font-semibold text-white">{department.name}</p>
                                            <p className="mt-1 text-sm text-slate-400">{department.subjectCount} subjects • {department.facultyCount} faculty</p>
                                        </div>
                                        <div className="rounded-full bg-cyan-500/10 px-3 py-1 text-sm text-cyan-200">{department.heads?.join(", ") || "Ready"}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}

export default ERPModules;
