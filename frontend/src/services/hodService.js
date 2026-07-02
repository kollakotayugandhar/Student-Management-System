import api from "../api/axios";

// HOD Dashboard
export const getHODDashboard = (hodId) => {
    return api.get(`/hod/dashboard/${hodId}`);
};

// Department Management
export const getDepartmentFaculty = (department) => {
    return api.get(`/hod/faculty/${department}`);
};

export const getDepartmentStudents = (department) => {
    return api.get(`/hod/students/${department}`);
};

// Department Reports
export const getDepartmentAttendance = (month, year) => {
    return api.get("/hod/attendance", {
        params: { month, year }
    });
};

export const getPendingLeaves = () => {
    return api.get("/hod/leaves/pending");
};

export default {
    getHODDashboard,
    getDepartmentFaculty,
    getDepartmentStudents,
    getDepartmentAttendance,
    getPendingLeaves
};
