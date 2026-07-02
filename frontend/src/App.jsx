
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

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

    if (!user || user.role !== "admin") {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div key={location.pathname}>
            <Navbar />
            {children}
        </div>
    );
};

const FacultyRoute = ({ children }) => {
    const location = useLocation();
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    const user = rawUser ? JSON.parse(rawUser) : null;

    const facultyRoles = ["faculty", "language_teacher", "lab_assistant", "hod", "principal", "admin"];

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!user || !facultyRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div key={location.pathname}>
            <Navbar />
            {children}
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

    if (!user || (user.role !== "hod" && user.role !== "principal" && user.role !== "admin")) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div key={location.pathname}>
            <Navbar />
            {children}
        </div>
    );
};

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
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
    );
}

export default App;
