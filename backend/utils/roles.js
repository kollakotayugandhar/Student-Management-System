const USER_ROLES = [
    "super_admin",
    "admin",
    "principal",
    "hod",
    "faculty",
    "language_teacher",
    "lab_assistant",
    "student",
    "parent",
    "accountant",
    "librarian",
    "transport_manager",
    "warden"
];

const ADMIN_ROLES = ["super_admin", "admin"];

const FACULTY_ROLES = [
    "faculty",
    "language_teacher",
    "lab_assistant",
    "hod",
    "principal"
];

const FACULTY_ACCESS_ROLES = [
    ...FACULTY_ROLES,
    ...ADMIN_ROLES
];

const HOD_ACCESS_ROLES = [
    "hod",
    "principal",
    ...ADMIN_ROLES
];

const COLLEGE_SETTINGS_MANAGER_ROLES = [
    "super_admin",
    "admin",
    "principal"
];

const FEE_MANAGER_ROLES = [
    "super_admin",
    "admin",
    "accountant"
];

const STUDENT_RECORD_VIEW_ROLES = [
    "super_admin",
    "admin",
    "principal",
    "accountant",
    "librarian",
    "transport_manager"
];

const NOTIFICATION_RECIPIENT_ROLES = [
    ...USER_ROLES,
    "all"
];

const LOGIN_PORTALS = [
    {
        key: "super-admin",
        label: "Super Admin",
        role: "super_admin",
        allowedRoles: ["super_admin"],
        redirectPath: "/super-admin/dashboard"
    },
    {
        key: "admin",
        label: "Admin",
        role: "admin",
        allowedRoles: ["admin"],
        redirectPath: "/dashboard"
    },
    {
        key: "principal",
        label: "Principal",
        role: "principal",
        allowedRoles: ["principal"],
        redirectPath: "/principal/dashboard"
    },
    {
        key: "hod",
        label: "HOD",
        role: "hod",
        allowedRoles: ["hod"],
        redirectPath: "/hod/dashboard"
    },
    {
        key: "faculty",
        label: "Faculty",
        role: "faculty",
        allowedRoles: ["faculty"],
        redirectPath: "/faculty/dashboard"
    },
    {
        key: "language-teacher",
        label: "Language Teacher",
        role: "language_teacher",
        allowedRoles: ["language_teacher"],
        redirectPath: "/language-teacher/dashboard"
    },
    {
        key: "student",
        label: "Student",
        role: "student",
        allowedRoles: ["student"],
        redirectPath: "/student-portal"
    },
    {
        key: "parent",
        label: "Parent",
        role: "parent",
        allowedRoles: ["parent"],
        redirectPath: "/parent/dashboard"
    },
    {
        key: "accountant",
        label: "Accountant",
        role: "accountant",
        allowedRoles: ["accountant"],
        redirectPath: "/accountant/dashboard"
    },
    {
        key: "librarian",
        label: "Librarian",
        role: "librarian",
        allowedRoles: ["librarian"],
        redirectPath: "/librarian/dashboard"
    },
    {
        key: "transport-manager",
        label: "Transport Manager",
        role: "transport_manager",
        allowedRoles: ["transport_manager"],
        redirectPath: "/transport/dashboard"
    }
];

const normalizeRoleOrPortal = (value) =>
    String(value || "")
        .trim()
        .toLowerCase()
        .replace(/_/g, "-")
        .replace(/\s+/g, "-");

const getLoginPortal = (value) => {
    const normalized = normalizeRoleOrPortal(value);

    if (!normalized) {
        return null;
    }

    return LOGIN_PORTALS.find((portal) =>
        portal.key === normalized || normalizeRoleOrPortal(portal.role) === normalized
    ) || null;
};

const getPortalForRole = (role) =>
    LOGIN_PORTALS.find((portal) => portal.role === role) || null;

const isAdminRole = (role) => ADMIN_ROLES.includes(role);
const isFacultyAccessRole = (role) => FACULTY_ACCESS_ROLES.includes(role);
const isHodAccessRole = (role) => HOD_ACCESS_ROLES.includes(role);

module.exports = {
    ADMIN_ROLES,
    COLLEGE_SETTINGS_MANAGER_ROLES,
    FACULTY_ACCESS_ROLES,
    FACULTY_ROLES,
    FEE_MANAGER_ROLES,
    HOD_ACCESS_ROLES,
    LOGIN_PORTALS,
    NOTIFICATION_RECIPIENT_ROLES,
    STUDENT_RECORD_VIEW_ROLES,
    USER_ROLES,
    getLoginPortal,
    getPortalForRole,
    isAdminRole,
    isFacultyAccessRole,
    isHodAccessRole
};
