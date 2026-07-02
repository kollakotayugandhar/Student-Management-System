import api from "../api/axios";

// Check-in/Check-out
export const checkIn = (facultyId) => {
    return api.post("/faculty-attendance/check-in", { facultyId });
};

export const checkOut = (facultyId) => {
    return api.post("/faculty-attendance/check-out", { facultyId });
};

// Get Reports
export const getAttendanceReport = (month, year) => {
    return api.get("/faculty-attendance/report", {
        params: { month, year }
    });
};

export const getDailyAttendance = (date) => {
    return api.get("/faculty-attendance/daily", {
        params: { date }
    });
};

export default {
    checkIn,
    checkOut,
    getAttendanceReport,
    getDailyAttendance
};
