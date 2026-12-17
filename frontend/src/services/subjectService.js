import api from "../api/axios";

// Subject Management
export const getAllSubjects = (page = 1, limit = 10, filters = {}) => {
    return api.get("/subjects", {
        params: {
            page,
            limit,
            ...filters
        }
    });
};

export const getSubjectById = (id) => {
    return api.get(`/subjects/${id}`);
};

export const createSubject = (data) => {
    return api.post("/subjects", data);
};

export const updateSubject = (id, data) => {
    return api.put(`/subjects/${id}`, data);
};

export const deleteSubject = (id) => {
    return api.delete(`/subjects/${id}`);
};

// Subject Allocation
export const allocateFacultyToSubject = (allocationData) => {
    return api.post("/subjects/allocate/faculty", allocationData);
};

export const assignSubjectToClass = (allocationData) => {
    return api.post("/subjects/allocate/class", allocationData);
};

export const getAllocationsByFaculty = (facultyId) => {
    return api.get(`/subjects/faculty/${facultyId}`);
};

export const getAllocationsByDepartment = (department) => {
    return api.get(`/subjects/department/${department}`);
};

export default {
    getAllSubjects,
    getSubjectById,
    createSubject,
    updateSubject,
    deleteSubject,
    allocateFacultyToSubject,
    assignSubjectToClass,
    getAllocationsByFaculty,
    getAllocationsByDepartment
};
