export const adminRoles = ["super_admin", "admin"];
export const facultyAccessRoles = ["faculty", "language_teacher", "lab_assistant", "hod", "principal", "admin", "super_admin"];
export const hodAccessRoles = ["hod", "principal", "admin", "super_admin"];

export const loginPortals = [
    {
        key: "super-admin",
        role: "super_admin",
        label: "Super Admin",
        eyebrow: "Institution Control",
        dashboardPath: "/super-admin/dashboard"
    },
    {
        key: "admin",
        role: "admin",
        label: "Admin",
        eyebrow: "ERP Administration",
        dashboardPath: "/dashboard"
    },
    {
        key: "principal",
        role: "principal",
        label: "Principal",
        eyebrow: "Academic Leadership",
        dashboardPath: "/principal/dashboard"
    },
    {
        key: "hod",
        role: "hod",
        label: "HOD",
        eyebrow: "Department Operations",
        dashboardPath: "/hod/dashboard"
    },
    {
        key: "faculty",
        role: "faculty",
        label: "Faculty",
        eyebrow: "Teaching Workspace",
        dashboardPath: "/faculty/dashboard",
        showOnLogin: false
    },
    {
        key: "language-teacher",
        role: "language_teacher",
        label: "Language Teacher",
        eyebrow: "Language Department",
        dashboardPath: "/language-teacher/dashboard"
    },
    {
        key: "student",
        role: "student",
        label: "Student",
        eyebrow: "Student Portal",
        dashboardPath: "/dashboard",
        showOnLogin: false
    },
    {
        key: "parent",
        role: "parent",
        label: "Parent",
        eyebrow: "Parent Portal",
        dashboardPath: "/parent/dashboard"
    },
    {
        key: "accountant",
        role: "accountant",
        label: "Accountant",
        eyebrow: "Finance Desk",
        dashboardPath: "/accountant/dashboard"
    },
    {
        key: "librarian",
        role: "librarian",
        label: "Librarian",
        eyebrow: "Library Desk",
        dashboardPath: "/librarian/dashboard"
    },
    {
        key: "transport-manager",
        role: "transport_manager",
        label: "Transport Manager",
        eyebrow: "Transport Desk",
        dashboardPath: "/transport/dashboard"
    }
];

export const portalByKey = (key) =>
    loginPortals.find((portal) => portal.key === key);

export const portalForRole = (role) =>
    loginPortals.find((portal) => portal.role === role);

export const dashboardPathForRole = (role) =>
    portalForRole(role)?.dashboardPath || "/home";

export const formatRoleLabel = (role) =>
    portalForRole(role)?.label || String(role || "Member").replace(/_/g, " ");
