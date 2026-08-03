import { useEffect, useState } from "react";
import api from "../api/axios";
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

function PrincipalDashboard() {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await api.get("/principal/summary");
                setSummary(res.data?.data || null);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        load();
    }, []);

    const attendanceData = [
        { name: "Present", value: summary?.present || 0 },
        { name: "Absent", value: summary?.absent || 0 }
    ];

    const departmentData = summary?.departmentPerformance || [];

    return (
        <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10">
                    <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Principal Dashboard</p>
                    <h1 className="mt-3 text-4xl font-bold">Executive overview for students, faculty, finance, placement, and departments</h1>
                </header>

                {loading ? (
                    <p className="text-slate-400">Loading analytics...</p>
                ) : summary && (
                    <div className="space-y-8">
                        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                            {[
                                { label: "Students", value: summary.students, color: "cyan" },
                                { label: "Faculty", value: summary.faculty, color: "emerald" },
                                { label: "Admissions", value: summary.admissions, color: "violet" },
                                { label: "Pending Fees", value: summary.pendingFees, color: "amber" }
                            ].map((card) => (
                                <div key={card.label} className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                                    <p className="text-sm uppercase tracking-[0.3em] text-slate-400">{card.label}</p>
                                    <p className="mt-4 text-4xl font-semibold text-cyan-300">{card.value}</p>
                                </div>
                            ))}
                        </div>

                        <div className="grid gap-6 xl:grid-cols-2">
                            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                                <h2 className="text-xl font-semibold">Attendance analytics</h2>
                                <div className="mt-6 h-72">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={attendanceData} dataKey="value" outerRadius={100} label>
                                                <Cell fill="#22d3ee" />
                                                <Cell fill="#f43f5e" />
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                                <h2 className="text-xl font-semibold">Department performance</h2>
                                <div className="mt-6 h-72">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={departmentData}>
                                            <XAxis dataKey="name" />
                                            <YAxis />
                                            <Tooltip />
                                            <Bar dataKey="facultyCount" fill="#38bdf8" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-3">
                            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                                <h2 className="text-xl font-semibold">Result stats</h2>
                                <p className="mt-4 text-slate-300">Pass: {summary.passCount}</p>
                                <p className="mt-2 text-slate-300">Fail: {summary.failCount}</p>
                            </div>
                            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                                <h2 className="text-xl font-semibold">Financial summary</h2>
                                <p className="mt-4 text-slate-300">Total fees: {summary.totalFees}</p>
                                <p className="mt-2 text-slate-300">Paid: {summary.paidFees}</p>
                                <p className="mt-2 text-slate-300">Pending: {summary.pendingFees}</p>
                            </div>
                            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                                <h2 className="text-xl font-semibold">Placement snapshot</h2>
                                <p className="mt-4 text-slate-300">Placed: {summary.placementStats?.[0]?.value || 0}</p>
                                <p className="mt-2 text-slate-300">In Progress: {summary.placementStats?.[1]?.value || 0}</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default PrincipalDashboard;
