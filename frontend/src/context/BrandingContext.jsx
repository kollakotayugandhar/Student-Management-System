import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { getCollegeSettings } from "../services/collegeSettingsService";

const currentYear = new Date().getFullYear();

export const DEFAULT_BRANDING = {
    collegeName: "Student Management System",
    logoUrl: "",
    bannerUrl: "",
    motto: "Smart campus operations for every learner.",
    principalName: "",
    address: "",
    phoneNumber: "",
    email: "",
    website: "",
    academicYear: `${currentYear}-${currentYear + 1}`
};

const BrandingContext = createContext({
    assetUrl: (url) => url || "",
    bannerSrc: "",
    branding: DEFAULT_BRANDING,
    loading: false,
    logoSrc: "",
    refreshBranding: async () => DEFAULT_BRANDING,
    setBranding: () => {}
});

export const resolveAssetUrl = (url) => {
    if (!url) {
        return "";
    }

    if (/^(https?:|data:|blob:)/i.test(url)) {
        return url;
    }

    const apiBase = api.defaults.baseURL || "";
    const backendOrigin = apiBase.replace(/\/api\/?$/i, "").replace(/\/$/, "");
    const normalizedPath = url.startsWith("/") ? url : `/${url}`;

    return `${backendOrigin}${normalizedPath}`;
};

const readStoredBranding = () => {
    try {
        const stored = window.localStorage.getItem("collegeBranding");
        return stored ? { ...DEFAULT_BRANDING, ...JSON.parse(stored) } : DEFAULT_BRANDING;
    } catch {
        return DEFAULT_BRANDING;
    }
};

export function BrandingProvider({ children }) {
    const [branding, setBranding] = useState(readStoredBranding);
    const [loading, setLoading] = useState(true);

    const refreshBranding = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getCollegeSettings();
            const nextBranding = { ...DEFAULT_BRANDING, ...data };
            setBranding(nextBranding);
            window.localStorage.setItem("collegeBranding", JSON.stringify(nextBranding));
            return nextBranding;
        } catch (error) {
            console.warn("Unable to load college branding:", error.message);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshBranding();
    }, [refreshBranding]);

    useEffect(() => {
        document.title = `${branding.collegeName || DEFAULT_BRANDING.collegeName} | College ERP`;
    }, [branding.collegeName]);

    const value = useMemo(() => {
        const logoSrc = resolveAssetUrl(branding.logoUrl);
        const bannerSrc = resolveAssetUrl(branding.bannerUrl);

        return {
            assetUrl: resolveAssetUrl,
            bannerSrc,
            branding,
            loading,
            logoSrc,
            refreshBranding,
            setBranding
        };
    }, [branding, loading, refreshBranding]);

    return (
        <BrandingContext.Provider value={value}>
            {children}
        </BrandingContext.Provider>
    );
}

export const useCollegeBranding = () => useContext(BrandingContext);
