import api from "../api/axios";

// Faculty API Service

// Get all faculty with filters
export const getAllFaculty = async (page = 1, limit = 10, filters = {}) => {
    try {
        const query = new URLSearchParams({
            page,
            limit,
            ...filters
        });
        const response = await api.get(`/faculty?${query}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
};

// Get single faculty
export const getFacultyById = async (id) => {
    try {
        const response = await api.get(`/faculty/${id}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
};

// Create faculty
export const createFaculty = async (facultyData) => {
    try {
        const response = await api.post("/faculty", facultyData);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
};

// Update faculty
export const updateFaculty = async (id, facultyData) => {
    try {
        const response = await api.put(`/faculty/${id}`, facultyData);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
};

// Delete faculty
export const deleteFaculty = async (id) => {
    try {
        const response = await api.delete(`/faculty/${id}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
};

// Get faculty by department
export const getFacultyByDepartment = async (department) => {
    try {
        const response = await api.get(`/faculty/department/${department}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
};

// Get language teachers
export const getLanguageTeachers = async (language) => {
    try {
        const query = language ? `?language=${language}` : "";
        const response = await api.get(`/faculty/list/language-teachers${query}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
};

export default {
    getAllFaculty,
    getFacultyById,
    createFaculty,
    updateFaculty,
    deleteFaculty,
    getFacultyByDepartment,
    getLanguageTeachers
};
