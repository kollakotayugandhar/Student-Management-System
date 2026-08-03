import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function EnterpriseModules() {
    const navigate = useNavigate();
    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchOverview = async () => {
            try {
                const { data } = await api.get("/enterprise/overview");
                setOverview(data?.data || null);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        fetchOverview();
    }, []);

    const cards = useMemo(() => [
        { title: "Placements", value: overview?.summary?.totalPlacements ?? 0, description: "Placement drives and outcomes", path: "/enterprise/placements" },
        { title: "Events", value: overview?.summary?.totalEvents ?? 0, description: "Campus events and activities", path: "/enterprise/events" },
        { title: "Alumni", value: overview?.summary?.totalAlumni ?? 0, description: "Alumni engagement and records", path: "/enterprise/alumni" },
        { title: "HR", value: overview?.summary?.totalEmployees ?? 0, description: "HR employee records", path: "/enterprise/hr" },
        { title: "Library", value: overview?.summary?.totalBooks ?? 0, description: "Asset and book inventory", path: "/library" },
        { title: "Hostel & Transport", value: (overview?.summary?.totalRooms ?? 0) + (overview?.summary?.totalVehicles ?? 0), description: "Hostel occupancy and transport vehicles", path: "/transport" }
    ], [overview]);

    return (
        <div className="min-h-screen bg-slate-950 text-white px-6 py-10">
            <div className="mx-auto max-w-7xl space-y-8">
                <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Enterprise Modules</p>
                            <h1 className="mt-2 text-4xl font-bold text-white">Campus-wide operations overview</h1>
                            <p className="mt-3 max-w-2xl text-slate-300">Track placements, events, alumni, human resources, library, hostel, and transport from one place.</p>
                        </div>
                        <button onClick={() => navigate("/dashboard")} className="rounded-3xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Go to dashboard</button>
                    </div>
                </section>

                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {cards.map((card) => (
                        <button key={card.title} onClick={() => navigate(card.path)} className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 text-left shadow-xl shadow-slate-950/20 transition hover:border-cyan-400">
                            <p className="text-sm uppercase tracking-[0.2em] text-slate-400">{card.title}</p>
                            <p className="mt-4 text-4xl font-bold text-cyan-300">{loading ? "—" : card.value}</p>
                            <p className="mt-3 text-sm text-slate-400">{card.description}</p>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default EnterpriseModules;
