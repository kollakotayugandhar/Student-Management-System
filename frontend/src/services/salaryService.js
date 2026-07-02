import api from "../api/axios";

// Admin - Salary Management
export const getAllSalaries = (page = 1, limit = 10, status = "") => {
    return api.get("/salary", {
        params: { page, limit, status }
    });
};

export const addSalary = (salaryData) => {
    return api.post("/salary", salaryData);
};

export const updateSalary = (id, salaryData) => {
    return api.put(`/salary/${id}`, salaryData);
};

export const markAsPaid = (id, bankTransferId) => {
    return api.post(`/salary/${id}/mark-paid`, { bankTransferId });
};

// Faculty - View Own Salary
export const getFacultySalary = (facultyId) => {
    return api.get(`/salary/my-salary/${facultyId}`);
};

// Faculty - Salary History
export const getSalaryHistory = (facultyId) => {
    return api.get(`/salary/history/${facultyId}`);
};

export default {
    getAllSalaries,
    addSalary,
    updateSalary,
    markAsPaid,
    getFacultySalary,
    getSalaryHistory
};
