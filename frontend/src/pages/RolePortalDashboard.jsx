import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    FaBell,
    FaBook,
    FaBus,
    FaCalendarAlt,
    FaChartBar,
    FaClipboardList,
    FaCog,
    FaFileInvoiceDollar,
    FaIdCard,
    FaMoneyBillWave,
    FaSitemap,
    FaUserGraduate,
    FaUsers
} from "react-icons/fa";
import { useCollegeBranding } from "../context/BrandingContext";
import { portalByKey } from "../config/rolePortals";
import api from "../api/axios";

const actionIcons = {
    admin: FaSitemap,
    analytics: FaChartBar,
    attendance: FaClipboardList,
    books: FaBook,
    finance: FaMoneyBillWave,
    identity: FaIdCard,
    notices: FaBell,
    settings: FaCog,
    students: FaUserGraduate,
    timetable: FaCalendarAlt,
    transport: FaBus,
    users: FaUsers
};

const portalActions = {
    "super-admin": [
        { label: "Admin Panel", path: "/admin-panel", icon: "admin" },
        { label: "Students", path: "/students", icon: "students" },
        { label: "Faculty", path: "/faculty/management", icon: "users" },
        { label: "College Settings", path: "/settings", icon: "settings" },
        { label: "Activity Logs", path: "/activity-logs", icon: "analytics" },
        { label: "ERP Modules", path: "/modules", icon: "admin" }
    ],
    principal: [
        { label: "Principal Overview", path: "/principal-dashboard", icon: "admin" },
        { label: "Faculty", path: "/faculty/management", icon: "users" },
        { label: "Performance", path: "/performance-management", icon: "analytics" },
        { label: "Leave Approvals", path: "/leave-management", icon: "attendance" },
        { label: "Analytics", path: "/analytics", icon: "analytics" },
        { label: "Notifications", path: "/notifications", icon: "notices" }
    ],
    faculty: [
        { label: "Faculty Portal", path: "/faculty-portal", icon: "users" },
        { label: "Attendance", path: "/attendance", icon: "attendance" },
        { label: "Results", path: "/results", icon: "analytics" },
        { label: "Timetable", path: "/timetable", icon: "timetable" },
        { label: "Apply Leave", path: "/apply-leave", icon: "attendance" },
        { label: "Notifications", path: "/notifications", icon: "notices" }
    ],
    "language-teacher": [
        { label: "Faculty Portal", path: "/faculty-portal", icon: "users" },
        { label: "Attendance", path: "/attendance", icon: "attendance" },
        { label: "Results", path: "/results", icon: "analytics" },
        { label: "Timetable", path: "/timetable", icon: "timetable" },
        { label: "Subjects", path: "/subjects/management", icon: "books" },
        { label: "Notifications", path: "/notifications", icon: "notices" }
    ],
    parent: [
        { label: "Parent Portal", path: "/parent-portal", icon: "users" },
        { label: "Attendance", path: "/attendance", icon: "attendance" },
        { label: "Results", path: "/results", icon: "analytics" },
        { label: "Fees", path: "/fees", icon: "finance" },
        { label: "Notifications", path: "/notifications", icon: "notices" },
        { label: "Profile", path: "/profile", icon: "users" }
    ],
    accountant: [
        { label: "Fees", path: "/fees", icon: "finance" },
        { label: "Reports", path: "/reports", icon: "analytics" },
        { label: "Students", path: "/students", icon: "students" },
        { label: "Notifications", path: "/notifications", icon: "notices" },
        { label: "Settings", path: "/settings", icon: "settings" },
        { label: "Profile", path: "/profile", icon: "users" }
    ],
    librarian: [
        { label: "Library", path: "/library", icon: "books" },
        { label: "Students", path: "/students", icon: "students" },
        { label: "Reports", path: "/reports", icon: "analytics" },
        { label: "Notifications", path: "/notifications", icon: "notices" },
        { label: "Settings", path: "/settings", icon: "settings" },
        { label: "Profile", path: "/profile", icon: "users" }
    ],
    "transport-manager": [
        { label: "Transport", path: "/transport", icon: "transport" },
        { label: "Students", path: "/students", icon: "students" },
        { label: "Reports", path: "/reports", icon: "analytics" },
        { label: "Notifications", path: "/notifications", icon: "notices" },
        { label: "Settings", path: "/settings", icon: "settings" },
        { label: "Profile", path: "/profile", icon: "users" }
    ]
};

function RolePortalDashboard({ portalKey }) {
    const { bannerSrc, branding, logoSrc } = useCollegeBranding();
    const portal = portalByKey(portalKey);
    const actions = portalActions[portalKey] || [];
    const [facultyUpdates, setFacultyUpdates] = useState({ timetable: [], notifications: [] });

    useEffect(() => {
        if (portalKey !== "faculty") return;

        let active = true;
        const loadFacultyUpdates = async () => {
            try {
                const user = JSON.parse(localStorage.getItem("user") || "null");
                const requests = [api.get("/notifications?limit=5")];

                if (user?.facultyId) {
                    requests.push(api.get(`/timetable/faculty/${user.facultyId}`));
                }

                const [notificationsResponse, timetableResponse] = await Promise.all(requests);
                if (active) {
                    setFacultyUpdates({
                        notifications: notificationsResponse.data?.data || [],
                        timetable: timetableResponse?.data?.data || []
                    });
                }
            } catch (error) {
                console.error(error);
            }
        };

        loadFacultyUpdates();
        return () => { active = false; };
    }, [portalKey]);

    return (
        <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl space-y-8">
                <section
                    className="overflow-hidden rounded-3xl border border-cyan-500/20 bg-slate-900/85 bg-cover bg-center p-8 shadow-2xl shadow-cyan-500/10"
                    style={{
                        backgroundImage: bannerSrc
                            ? `linear-gradient(135deg, rgba(15, 23, 42, 0.96), rgba(8, 47, 73, 0.8)), url("${bannerSrc}")`
                            : undefined
                    }}
                >
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                            {logoSrc && (
                                <img src={logoSrc} alt={`${branding.collegeName} logo`} className="h-20 w-20 rounded-3xl object-cover ring-1 ring-cyan-300/40" />
                            )}
                            <div>
                                <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">
                                    {portal?.eyebrow || "Role Portal"}
                                </p>
                                <h1 className="mt-3 text-4xl font-bold text-white">{portal?.label || "ERP"} Dashboard</h1>
                                <p className="mt-3 max-w-2xl text-slate-300">
                                    {branding.collegeName} | {branding.academicYear || "College ERP"}
                                </p>
                            </div>
                        </div>
                        <div className="rounded-3xl border border-white/10 bg-slate-950/70 px-5 py-4 text-sm text-slate-300">
                            <p className="font-semibold text-cyan-200">{branding.motto}</p>
                            {branding.principalName && <p className="mt-2">Principal: {branding.principalName}</p>}
                        </div>
                    </div>
                </section>

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {actions.map((action) => {
                        const Icon = actionIcons[action.icon] || FaFileInvoiceDollar;

                        return (
                            <Link
                                key={`${action.label}-${action.path}`}
                                to={action.path}
                                className="group rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-xl shadow-slate-950/20 transition hover:-translate-y-1 hover:border-cyan-400/40 hover:bg-slate-900"
                            >
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <p className="text-lg font-semibold text-white">{action.label}</p>
                                        <p className="mt-2 text-sm text-slate-400">{portal?.label || "ERP"} workspace</p>
                                    </div>
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300 transition group-hover:bg-cyan-400 group-hover:text-slate-950">
                                        <Icon />
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </section>

                {portalKey === "faculty" && (
                    <section className="grid gap-6 lg:grid-cols-3">
                        <div className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-6 shadow-xl shadow-cyan-950/20">
                            <div className="flex items-center justify-between gap-3">
                                <div><p className="text-sm uppercase tracking-[0.25em] text-cyan-300/80">Daily work</p><h2 className="mt-2 text-2xl font-semibold">Attendance</h2></div>
                                <Link to="/attendance" className="text-sm font-semibold text-cyan-300">Open</Link>
                            </div>
                            <p className="mt-5 text-slate-300">Mark Present, Absent, or Leave records for assigned students.</p>
                            <div className="mt-5 rounded-2xl bg-cyan-500/10 p-4 text-cyan-200">Attendance workspace ready</div>
                        </div>

                        <div className="rounded-3xl border border-emerald-500/20 bg-slate-900/80 p-6 shadow-xl shadow-emerald-950/20">
                            <div className="flex items-center justify-between gap-3">
                                <div><p className="text-sm uppercase tracking-[0.25em] text-emerald-300/80">Teaching schedule</p><h2 className="mt-2 text-2xl font-semibold">Timetable</h2></div>
                                <Link to="/timetable" className="text-sm font-semibold text-emerald-300">Open</Link>
                            </div>
                            <div className="mt-5 space-y-3">
                                {facultyUpdates.timetable.length === 0 ? <p className="text-slate-400">No timetable entries assigned yet.</p> : facultyUpdates.timetable.slice(0, 3).map((entry) => <div key={entry._id} className="rounded-2xl bg-emerald-500/10 p-3"><p className="font-semibold">{entry.subject?.subjectName || "Assigned class"}</p><p className="mt-1 text-sm text-slate-400">{entry.dayOfWeek || "Scheduled"} | {entry.startTime || "Time pending"}</p></div>)}
                            </div>
                        </div>

                        <div className="rounded-3xl border border-amber-500/20 bg-slate-900/80 p-6 shadow-xl shadow-amber-950/20">
                            <div className="flex items-center justify-between gap-3">
                                <div><p className="text-sm uppercase tracking-[0.25em] text-amber-300/80">Updates</p><h2 className="mt-2 text-2xl font-semibold">Notifications</h2></div>
                                <Link to="/notifications" className="text-sm font-semibold text-amber-300">Open</Link>
                            </div>
                            <div className="mt-5 space-y-3">
                                {facultyUpdates.notifications.length === 0 ? <p className="text-slate-400">No new notifications.</p> : facultyUpdates.notifications.slice(0, 3).map((notification) => <div key={notification._id} className="rounded-2xl bg-amber-500/10 p-3"><p className="font-semibold">{notification.title || notification.activityType}</p><p className="mt-1 line-clamp-2 text-sm text-slate-400">{notification.message}</p></div>)}
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
}

export default RolePortalDashboard;
