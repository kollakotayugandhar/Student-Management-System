import { useEffect, useState } from "react";
import api from "../api/axios";

function Notifications() {
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const res = await api.get("/notifications");
                setNotifications(res.data?.data || []);
            } catch (error) {
                console.error(error);
            }
        };

        fetchNotifications();
        const interval = window.setInterval(fetchNotifications, 10000);

        return () => window.clearInterval(interval);
    }, []);

    return (
        <div className="min-h-screen bg-slate-950 text-white p-10">
            <h1 className="text-4xl font-bold text-cyan-400 mb-10">Notifications</h1>
            <div className="space-y-5">
                {notifications.length === 0 ? (
                    <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 text-slate-400">No notifications yet.</div>
                ) : notifications.map((item) => (
                    <div key={item._id} className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
                        <p className="font-semibold text-cyan-300">{item.title || item.activityType}</p>
                        <p className="mt-2 text-slate-300">{item.message}</p>
                        <p className="mt-3 text-sm text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default Notifications;