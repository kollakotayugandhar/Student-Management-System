import api from "../api/axios";

// Create Timetable
export const createTimetable = (timetableData) => {
    return api.post("/timetable", timetableData);
};

export const getMyStudentTimetable = () => {
    return api.get("/timetable/my");
};

// Get Faculty Timetable
export const getFacultyTimetable = (facultyId) => {
    return api.get(`/timetable/faculty/${facultyId}`);
};

// Get Department Timetable
export const getDepartmentTimetable = (department, semester) => {
    return api.get(`/timetable/department/${department}/${semester}`);
};

// Update Timetable
export const updateTimetable = (id, data) => {
    return api.put(`/timetable/${id}`, data);
};

// Delete Timetable
export const deleteTimetable = (id) => {
    return api.delete(`/timetable/${id}`);
};

export default {
    createTimetable,
    getMyStudentTimetable,
    getFacultyTimetable,
    getDepartmentTimetable,
    updateTimetable,
    deleteTimetable
};
