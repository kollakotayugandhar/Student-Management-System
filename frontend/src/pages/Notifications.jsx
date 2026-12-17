import { useEffect, useState } from "react";
import api from "../api/axios";

function Notifications() {
    const [notifications, setNotifications] = useState([]);

    const markAllRead = async () => {
        try {
            await api.put("/notifications/read-all");
            setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
        } catch (error) {
            console.error(error);
        }
    };

    const markRead = async (id) => {
        try {
            await api.put(`/notifications/${id}/read`);
            setNotifications((current) => current.map((item) => item._id === id ? { ...item, isRead: true } : item));
        } catch (error) {
            console.error(error);
        }
    };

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
            <div className="mb-10 flex items-center justify-between gap-4">
                <h1 className="text-4xl font-bold text-cyan-400">Notifications</h1>
                <button onClick={markAllRead} className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm text-cyan-200">
                    Mark all read
                </button>
            </div>
            <div className="space-y-5">
                {notifications.length === 0 ? (
                    <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 text-slate-400">No notifications yet.</div>
                ) : notifications.map((item) => (
                    <button
                        type="button"
                        key={item._id}
                        onClick={() => markRead(item._id)}
                        className={`w-full text-left rounded-3xl border p-5 ${item.isRead ? "border-white/10 bg-slate-900/80" : "border-cyan-500/30 bg-cyan-500/10"}`}
                    >
                        <p className="font-semibold text-cyan-300">{item.title || item.activityType}</p>
                        <p className="mt-2 text-slate-300">{item.message}</p>
                        <p className="mt-3 text-sm text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
                    </button>
                ))}
            </div>
        </div>
    );
}

export default Notifications;