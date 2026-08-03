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

const NOTIFICATION_RECIPIENT_ROLES = [
    ...USER_ROLES,
    "all"
];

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
    NOTIFICATION_RECIPIENT_ROLES,
    USER_ROLES,
    isAdminRole,
    isFacultyAccessRole,
    isHodAccessRole
};
