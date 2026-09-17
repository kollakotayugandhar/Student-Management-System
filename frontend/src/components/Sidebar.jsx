import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
    FaTachometerAlt,
    FaUserGraduate,
    FaClipboardList,
    FaChartBar,
    FaMoneyBillWave,
    FaBook,
    FaBuilding,
    FaBus,
    FaSignOutAlt,
    FaCalendarAlt,
    FaUserPlus,
    FaUserGraduate as FaStudentPortalIcon,
    FaChalkboardTeacher as FaFacultyPortalIcon,
    FaChartPie as FaPrincipalIcon
} from "react-icons/fa";
import { useCollegeBranding } from "../context/BrandingContext";

function Sidebar() {
    const [user, setUser] = useState(null);
    const { branding, logoSrc } = useCollegeBranding();

    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        try {
            const stored = localStorage.getItem("user");
            setUser(stored ? JSON.parse(stored) : null);
        } catch {
            setUser(null);
        }
    }, []);

    const logout = () => {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        navigate("/login");
    };

    const isAdminRole = ["super_admin", "admin"].includes(user?.role);
    const isFacultyRole = ["faculty", "language_teacher", "hod", "principal"].includes(user?.role);
    const isStudentRole = user?.role === "student";
    const isParentRole = user?.role === "parent";
    const isAccountantRole = user?.role === "accountant";
    const isLibrarianRole = user?.role === "librarian";
    const isTransportRole = user?.role === "transport_manager";

    const isActive = (path) => location.pathname === path;

    const renderAdminNavigation = () => (
        <>
            <Link
                to="/dashboard"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/dashboard")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaTachometerAlt /> Dashboard
            </Link>

            <Link
                to="/students"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/students")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaUserGraduate /> Students
            </Link>

            <Link
                to="/attendance"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/attendance")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaClipboardList /> Attendance
            </Link>

            <Link
                to="/results"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/results")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaChartBar /> Results
            </Link>

            <Link
                to="/fees"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/fees") || isActive("/feesmanagement")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaMoneyBillWave /> Fees
            </Link>

            <Link
                to="/reports"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/reports")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaChartBar /> Reports
            </Link>

            <Link
                to="/student-portal"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/student-portal")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaStudentPortalIcon /> Student Portal
            </Link>

            <Link
                to="/faculty-portal"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/faculty-portal")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaFacultyPortalIcon /> Faculty Portal
            </Link>

            <Link
                to="/principal-dashboard"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/principal-dashboard")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaPrincipalIcon /> Principal Dashboard
            </Link>

            <Link
                to="/academic-management"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/academic-management")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaCalendarAlt /> Academic
            </Link>

            <Link
                to="/admission-management"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/admission-management")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaUserPlus /> Admissions
            </Link>

            <Link
                to="/departments"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/departments")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaBuilding /> Departments
            </Link>

            <Link
                to="/library"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/library")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaBook /> Library
            </Link>

            <Link
                to="/transport"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/transport")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaBus /> Transport
            </Link>

            <Link
                to="/enterprise-modules"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/enterprise-modules")
                        ? "bg-cyan-500/10 text-cyan-200 shadow-inner"
                        : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaBuilding /> Enterprise
            </Link>
        </>
    );

    const renderStudentNavigation = () => (
        <>
            <Link
                to="/dashboard"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/dashboard") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaTachometerAlt /> Dashboard
            </Link>

            <Link
                to="/attendance"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/attendance") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaClipboardList /> Attendance
            </Link>

            <Link
                to="/results"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/results") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaChartBar /> Results
            </Link>

            <Link
                to="/fees"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/fees") || isActive("/feesmanagement") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaMoneyBillWave /> Fees
            </Link>

            <Link
                to="/student-portal"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/student-portal") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaStudentPortalIcon /> Student Portal
            </Link>
        </>
    );

    const renderFacultyNavigation = () => (
        <>
            <Link
                to="/dashboard"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/dashboard") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaTachometerAlt /> Dashboard
            </Link>

            <Link
                to="/attendance"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/attendance") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaClipboardList /> Attendance
            </Link>

            <Link
                to="/results"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/results") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaChartBar /> Results
            </Link>

            <Link
                to="/timetable"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/timetable") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaCalendarAlt /> Timetable
            </Link>

            <Link
                to="/faculty-portal"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/faculty-portal") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaFacultyPortalIcon /> Faculty Portal
            </Link>

            <Link
                to="/apply-leave"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/apply-leave") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaCalendarAlt /> Leave
            </Link>
        </>
    );

    const renderParentNavigation = () => (
        <>
            <Link
                to="/dashboard"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/dashboard") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaTachometerAlt /> Dashboard
            </Link>

            <Link
                to="/fees"
                className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium transition ${
                    isActive("/fees") || isActive("/feesmanagement") ? "bg-cyan-500/10 text-cyan-200 shadow-inner" : "text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-100"
                }`}
            >
                <FaMoneyBillWave /> Fees
            </Link>
        </>
    );

    const navigation = isAdminRole
        ? renderAdminNavigation()
        : isFacultyRole
            ? renderFacultyNavigation()
            : isStudentRole
                ? renderStudentNavigation()
                : isParentRole
                    ? renderParentNavigation()
                    : renderStudentNavigation();

    return (

        <div className="w-64 bg-slate-900 text-white p-6 min-h-screen border-r border-white/10 shadow-xl shadow-slate-950/30">

            <div className="mb-10 rounded-[1.75rem] border border-cyan-500/15 bg-slate-950/80 p-5 shadow-lg shadow-cyan-500/10">
                <div className="flex items-center gap-3">
                    {logoSrc && (
                        <img src={logoSrc} alt={`${branding.collegeName} logo`} className="h-11 w-11 rounded-2xl object-cover ring-1 ring-cyan-400/30" />
                    )}
                    <div>
                        <h1 className="text-xl font-bold text-cyan-300">{["super_admin", "admin"].includes(user?.role) ? "Admin Panel" : "Student Panel"}</h1>
                        <p className="mt-1 text-sm text-slate-400">{branding.collegeName}</p>
                    </div>
                </div>
            </div>

            <div className="flex flex-col gap-3">
                {navigation}

                <button
                    onClick={logout}
                    className="mt-4 flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-red-500/20 hover:text-red-100"
                >
                    <FaSignOutAlt /> Logout
                </button>

            </div>

        </div>

    );
}

export default Sidebar;
