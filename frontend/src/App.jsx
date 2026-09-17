
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

import { BrandingProvider } from "./context/BrandingContext";
import BrandFooter from "./components/BrandFooter";
import Navbar from "./components/Navbar";
import Landing from "./pages/Landing";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Notifications from "./pages/Notifications";
import FeesManagement from "./pages/FeesManagement";
import Placement from "./pages/Placement";
import Events from "./pages/Events";
import AIAssistant from "./pages/AIAssistant";
import IDCard from "./pages/IDCard";
import Timetable from "./pages/Timetable";
import ActivityLogs from "./pages/ActivityLogs";
import AdminPanel from "./pages/AdminPanel";
import StudentList from "./pages/StudentList";
import AddStudent from "./pages/AddStudent";
import Attendance from "./pages/Attendance";
import Results from "./pages/Results";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import RolePortalDashboard from "./pages/RolePortalDashboard";

// Faculty Routes
import FacultyManagement from "./pages/FacultyManagement";
import AddFaculty from "./pages/AddFaculty";
import EditFaculty from "./pages/EditFaculty";
import ViewFaculty from "./pages/ViewFaculty";

// Subject Routes
import SubjectManagement from "./pages/SubjectManagement";
import AddSubject from "./pages/AddSubject";

// HOD Routes
import HODDashboard from "./pages/HODDashboard";

// Leave Routes
import LeaveManagement from "./pages/LeaveManagement";
import ApplyLeave from "./pages/ApplyLeave";

// Salary Routes
import SalaryManagement from "./pages/SalaryManagement";

// Timetable Routes
import TimetableManagement from "./pages/TimetableManagement";

// Performance Routes
import PerformanceManagement from "./pages/PerformanceManagement";
import ERPModules from "./pages/ERPModules";
import ParentPortal from "./pages/ParentPortal";
import AcademicManagement from "./pages/AcademicManagement";
import AdmissionManagement from "./pages/AdmissionManagement";
import StudentPortal from "./pages/StudentPortal";
import FacultyPortal from "./pages/FacultyPortal";
import PrincipalDashboard from "./pages/PrincipalDashboard";
import EnterpriseModules from "./pages/EnterpriseModules";
import EnterprisePages from "./pages/EnterprisePages";
import Library from "./pages/Library";
import Transport from "./pages/Transport";
import {
    adminRoles,
    facultyAccessRoles,
    hodAccessRoles
} from "./config/rolePortals";

const ProtectedRoute = ({ children }) => {
    const location = useLocation();
    const token = localStorage.getItem("token");

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div key={location.pathname}>
            <Navbar />
            {children}
            <BrandFooter />
        </div>
    );
};

const AdminRoute = ({ children }) => {
    const location = useLocation();
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    const user = rawUser ? JSON.parse(rawUser) : null;

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!user || !adminRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div key={location.pathname}>
            <Navbar />
            {children}
            <BrandFooter />
        </div>
    );
};

const FacultyRoute = ({ children }) => {
    const location = useLocation();
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    const user = rawUser ? JSON.parse(rawUser) : null;

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!user || !facultyAccessRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div key={location.pathname}>
            <Navbar />
            {children}
            <BrandFooter />
        </div>
    );
};

const HODRoute = ({ children }) => {
    const location = useLocation();
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    const user = rawUser ? JSON.parse(rawUser) : null;

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!user || !hodAccessRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div key={location.pathname}>
            <Navbar />
            {children}
            <BrandFooter />
        </div>
    );
};

const RoleRoute = ({ allowedRoles, children }) => {
    const location = useLocation();
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    const user = rawUser ? JSON.parse(rawUser) : null;

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!user || !allowedRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div key={location.pathname}>
            <Navbar />
            {children}
            <BrandFooter />
        </div>
    );
};

function App() {
    return (
        <BrandingProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/login/:portalKey" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
                    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                    <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
                    <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
                    <Route path="/events" element={<ProtectedRoute><Events /></ProtectedRoute>} />
                    <Route path="/ai-assistant" element={<ProtectedRoute><AIAssistant /></ProtectedRoute>} />
                    <Route path="/timetable" element={<ProtectedRoute><Timetable /></ProtectedRoute>} />
                    <Route path="/activity-logs" element={<ProtectedRoute><ActivityLogs /></ProtectedRoute>} />
                    <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

                    <Route path="/fees" element={<ProtectedRoute><FeesManagement /></ProtectedRoute>} />
                    <Route path="/feesmanagement" element={<ProtectedRoute><FeesManagement /></ProtectedRoute>} />
                    <Route path="/placement" element={<ProtectedRoute><Placement /></ProtectedRoute>} />
                    <Route path="/id-card" element={<ProtectedRoute><IDCard /></ProtectedRoute>} />
                    <Route path="/attendance" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
                    <Route path="/results" element={<ProtectedRoute><Results /></ProtectedRoute>} />
                    <Route path="/admin-panel" element={<AdminRoute><AdminPanel /></AdminRoute>} />
                    <Route path="/modules" element={<ProtectedRoute><ERPModules /></ProtectedRoute>} />
                    <Route path="/reports" element={<ProtectedRoute><ERPModules /></ProtectedRoute>} />
                    <Route path="/parent-portal" element={<ProtectedRoute><ParentPortal /></ProtectedRoute>} />
                    <Route path="/student-portal" element={<ProtectedRoute><StudentPortal /></ProtectedRoute>} />
                    <Route path="/faculty-portal" element={<ProtectedRoute><FacultyPortal /></ProtectedRoute>} />
                    <Route path="/principal-dashboard" element={<ProtectedRoute><PrincipalDashboard /></ProtectedRoute>} />
                    <Route path="/academic-management" element={<ProtectedRoute><AcademicManagement /></ProtectedRoute>} />
                    <Route path="/admission-management" element={<ProtectedRoute><AdmissionManagement /></ProtectedRoute>} />
                    <Route path="/enterprise-modules" element={<ProtectedRoute><EnterpriseModules /></ProtectedRoute>} />
                    <Route path="/departments" element={<ProtectedRoute><ERPModules /></ProtectedRoute>} />
                    <Route path="/library" element={<ProtectedRoute><Library /></ProtectedRoute>}/>
                    <Route path="/transport"element={<ProtectedRoute><Transport /></ProtectedRoute>}/>
                    <Route path="/enterprise/:section" element={<ProtectedRoute><EnterprisePages /></ProtectedRoute>} />
                    <Route path="/alumni" element={<ProtectedRoute><EnterprisePages section="alumni" /></ProtectedRoute>} />
                    <Route path="/hr" element={<ProtectedRoute><EnterprisePages section="hr" /></ProtectedRoute>} />
                    <Route path="/students" element={<ProtectedRoute><StudentList /></ProtectedRoute>} />
                    <Route path="/add-student" element={<AdminRoute><AddStudent /></AdminRoute>} />

                    {/* ==================== FACULTY ROUTES (Phase 2+) ==================== */}
                    {/* Faculty Management */}
                    <Route path="/faculty/management" element={<AdminRoute><FacultyManagement /></AdminRoute>} />
                    <Route path="/faculty/add" element={<AdminRoute><AddFaculty /></AdminRoute>} />
                    <Route path="/faculty/:id/edit" element={<AdminRoute><EditFaculty /></AdminRoute>} />
                    <Route path="/faculty/:id/view" element={<FacultyRoute><ViewFaculty /></FacultyRoute>} />

                    {/* Subject Allocation */}
                    <Route path="/subjects/management" element={<AdminRoute><SubjectManagement /></AdminRoute>} />
                    <Route path="/subjects/add" element={<AdminRoute><AddSubject /></AdminRoute>} />

                    {/* HOD Dashboard */}
                    <Route path="/hod/dashboard" element={<HODRoute><HODDashboard /></HODRoute>} />

                    {/* Role Login Portal Dashboards */}
                    <Route path="/super-admin/dashboard" element={<RoleRoute allowedRoles={["super_admin"]}><RolePortalDashboard portalKey="super-admin" /></RoleRoute>} />
                    <Route path="/principal/dashboard" element={<RoleRoute allowedRoles={["principal"]}><RolePortalDashboard portalKey="principal" /></RoleRoute>} />
                    <Route path="/faculty/dashboard" element={<RoleRoute allowedRoles={["faculty"]}><RolePortalDashboard portalKey="faculty" /></RoleRoute>} />
                    <Route path="/language-teacher/dashboard" element={<RoleRoute allowedRoles={["language_teacher"]}><RolePortalDashboard portalKey="language-teacher" /></RoleRoute>} />
                    <Route path="/parent/dashboard" element={<RoleRoute allowedRoles={["parent"]}><RolePortalDashboard portalKey="parent" /></RoleRoute>} />
                    <Route path="/accountant/dashboard" element={<RoleRoute allowedRoles={["accountant"]}><RolePortalDashboard portalKey="accountant" /></RoleRoute>} />
                    <Route path="/librarian/dashboard" element={<RoleRoute allowedRoles={["librarian"]}><RolePortalDashboard portalKey="librarian" /></RoleRoute>} />
                    <Route path="/transport/dashboard" element={<RoleRoute allowedRoles={["transport_manager"]}><RolePortalDashboard portalKey="transport-manager" /></RoleRoute>} />

                    {/* Faculty Leave */}
                    <Route path="/leave-management" element={<FacultyRoute><LeaveManagement /></FacultyRoute>} />
                    <Route path="/apply-leave" element={<FacultyRoute><ApplyLeave /></FacultyRoute>} />

                    {/* Faculty Salary */}
                    <Route path="/salary-management" element={<FacultyRoute><SalaryManagement /></FacultyRoute>} />

                    {/* Faculty Timetable */}
                    <Route path="/timetable-management" element={<FacultyRoute><TimetableManagement /></FacultyRoute>} />

                    {/* Faculty Performance */}
                    <Route path="/performance-management" element={<FacultyRoute><PerformanceManagement /></FacultyRoute>} />
                </Routes>
            </BrowserRouter>
        </BrandingProvider>
    );
}

export default App;
