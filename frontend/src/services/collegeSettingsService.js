import api from "../api/axios";

export const getCollegeSettings = async () => {
    const res = await api.get("/college-settings");
    return res.data?.data || res.data;
};

export const updateCollegeSettings = async (settings, files = {}) => {
    const formData = new FormData();

    Object.entries(settings || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            formData.append(key, value);
        }
    });

    if (files.logo) {
        formData.append("collegeLogo", files.logo);
    }

    if (files.banner) {
        formData.append("collegeBanner", files.banner);
    }

    const res = await api.put("/college-settings", formData);
    return res.data?.data || res.data;
};

export default {
    getCollegeSettings,
    updateCollegeSettings
};
