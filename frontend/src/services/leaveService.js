import api from "../api/axios";

// Apply Leave
export const applyLeave = (leaveData) => {
    const isStudent = (() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null")?.role === "student";
        } catch {
            return false;
        }
    })();
    const endpoint = isStudent ? "/leave/student/apply" : "/leave/apply";
    return api.post(endpoint, leaveData);
};

// Get Leave History
export const getMyLeaves = (facultyId) => {
    return api.get(`/leave/my-leaves/${facultyId}`);
};

// Get Leave Stats
export const getLeaveStats = (facultyId) => {
    return api.get(`/leave/stats/${facultyId}`);
};

// HOD - Get Pending Leaves
export const getPendingLeaves = () => {
    return api.get("/leave/pending");
};

// HOD - Approve/Reject Leave
export const approveLeave = (leaveId, approverId, remarks = "") => {
    return api.post("/leave/approve", {
        leaveId,
        approverId,
        remarks
    });
};

export const rejectLeave = (leaveId, approverId, remarks = "") => {
    return api.post("/leave/reject", {
        leaveId,
        approverId,
        remarks
    });
};

export default {
    applyLeave,
    getMyLeaves,
    getLeaveStats,
    getPendingLeaves,
    approveLeave,
    rejectLeave
};
