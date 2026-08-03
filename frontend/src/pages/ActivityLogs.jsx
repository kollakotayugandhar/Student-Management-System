import { useEffect, useState } from "react";
import api from "../api/axios";

function ActivityLogs() {
    const [logs, setLogs] = useState([]);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const res = await api.get("/erp/activity-logs");
                setLogs(res.data?.data || []);
            } catch (error) {
                console.error(error);
            }
        };

        fetchLogs();
    }, []);

    return (
        <div className="min-h-screen bg-slate-950 text-white p-10">
            <h1 className="text-4xl font-bold text-cyan-400 mb-10">Activity Logs</h1>
            <div className="space-y-5">
                {logs.length === 0 ? (
                    <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 text-slate-400">No activity recorded yet.</div>
                ) : logs.map((item) => (
                    <div key={item._id || `${item.activityType}-${item.createdAt}`} className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
                        <p className="font-semibold text-cyan-300">{item.activityType || item.title || "System Activity"}</p>
                        <p className="mt-2 text-slate-300">{item.message || item.title}</p>
                        <p className="mt-3 text-sm text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default ActivityLogs;