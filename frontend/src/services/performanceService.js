import api from "../api/axios";

// Create Performance Record
export const createPerformance = (performanceData) => {
    return api.post("/performance", performanceData);
};

// Get Faculty Performance
export const getFacultyPerformance = (facultyId) => {
    return api.get(`/performance/faculty/${facultyId}`);
};

// Get Performance by Academic Year
export const getPerformanceByYear = (academicYear) => {
    return api.get(`/performance/year/${academicYear}`);
};

// Get Top Performers
export const getTopPerformers = (academicYear, limit = 10) => {
    return api.get("/performance/top-performers", {
        params: { academicYear, limit }
    });
};

// Update Performance
export const updatePerformance = (id, data) => {
    return api.put(`/performance/${id}`, data);
};

export default {
    createPerformance,
    getFacultyPerformance,
    getPerformanceByYear,
    getTopPerformers,
    updatePerformance
};
