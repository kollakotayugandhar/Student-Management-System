import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    FaBook,
    FaBus,
    FaChalkboardTeacher,
    FaMoneyBillWave,
    FaSitemap,
    FaUserGraduate,
    FaUserShield,
    FaUserTie,
    FaUsers
} from "react-icons/fa";
import api from "../api/axios";
import BrandFooter from "../components/BrandFooter";
import { useCollegeBranding } from "../context/BrandingContext";
import {
    dashboardPathForRole,
    loginPortals,
    portalByKey
} from "../config/rolePortals";

const portalIcons = {
    "super-admin": FaUserShield,
    admin: FaSitemap,
    principal: FaUserTie,
    hod: FaUsers,
    faculty: FaChalkboardTeacher,
    "language-teacher": FaChalkboardTeacher,
    student: FaUserGraduate,
    parent: FaUsers,
    accountant: FaMoneyBillWave,
    librarian: FaBook,
    "transport-manager": FaBus
};

const mainPortalKeys = new Set(["admin", "faculty", "student"]);

function Login() {
    const navigate = useNavigate();
    const { portalKey } = useParams();
    const { bannerSrc, branding, logoSrc } = useCollegeBranding();
    const selectedPortal = portalByKey(portalKey);
    const invalidPortal = Boolean(portalKey && !selectedPortal);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        if (invalidPortal) {
            alert("Choose a valid login portal.");
            return;
        }

        try {
            setLoading(true);

            const endpoint = selectedPortal
                ? `/auth/login/${selectedPortal.key}`
                : "/auth/login";

            const res = await api.post(endpoint, {
                email,
                password,
                portal: selectedPortal?.key
            });

            if (!res.data || !res.data.token) {
                throw new Error("No token received from server");
            }

            localStorage.setItem("token", res.data.token);
            localStorage.setItem("user", JSON.stringify(res.data.user));

            const redirectPath = res.data.redirectPath || dashboardPathForRole(res.data.user?.role);
            navigate(redirectPath);
        } catch (error) {
            const errorMessage =
                error.response?.data?.message ||
                error.message ||
                "Login failed. Please check your email and password.";

            alert(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const title = selectedPortal ? `${selectedPortal.label} Login` : "ERP Login";

    return (
        <>
            <div
                className="min-h-screen bg-slate-950 bg-cover bg-center text-white"
                style={{
                    backgroundImage: bannerSrc
                        ? `linear-gradient(135deg, rgba(2, 6, 23, 0.94), rgba(8, 47, 73, 0.78)), url("${bannerSrc}")`
                        : "linear-gradient(135deg, #020617, #082f49)"
                }}
            >
                <div className="mx-auto grid min-h-screen max-w-7xl items-center gap-8 px-6 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
                    <section className="space-y-7">
                        <div className="flex items-center gap-4">
                            {logoSrc ? (
                                <img src={logoSrc} alt={`${branding.collegeName} logo`} className="h-16 w-16 rounded-2xl object-cover ring-1 ring-cyan-300/40" />
                            ) : (
                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-400 text-xl font-bold text-slate-950">
                                    ERP
                                </div>
                            )}
                            <div>
                                <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">Role Based Login</p>
                                <h1 className="mt-2 text-4xl font-bold md:text-5xl">{branding.collegeName}</h1>
                            </div>
                        </div>

                        <p className="max-w-2xl text-lg text-slate-200">{branding.motto}</p>

                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {loginPortals.filter((portal) => mainPortalKeys.has(portal.key)).map((portal) => {
                                const Icon = portalIcons[portal.key] || FaUserShield;
                                const active = selectedPortal?.key === portal.key;

                                return (
                                    <Link
                                        key={portal.key}
                                        to={`/login/${portal.key}`}
                                        className={`group border p-4 transition ${
                                            active
                                                ? "border-cyan-300 bg-cyan-400/15 text-white"
                                                : "border-white/10 bg-white/10 text-slate-200 hover:border-cyan-300/60 hover:bg-cyan-400/10"
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950/70 text-cyan-200">
                                                <Icon />
                                            </span>
                                            <div>
                                                <p className="text-sm font-semibold">{portal.label}</p>
                                                <p className="mt-1 text-xs text-slate-400">{portal.eyebrow}</p>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>

                    <form
                        onSubmit={handleLogin}
                        className="border border-white/10 bg-slate-950/75 p-8 text-white shadow-2xl shadow-slate-950/40 backdrop-blur-xl"
                    >
                        <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">
                            {selectedPortal?.eyebrow || "Secure Portal"}
                        </p>
                        <h2 className="mt-3 text-3xl font-bold text-white">{title}</h2>
                        <p className="mt-3 text-sm text-slate-400">
                            {selectedPortal
                                ? "Your assigned role determines which features you can access and where you are redirected."
                                : "Choose a portal for role-specific access, or use general login."}
                        </p>

                        {invalidPortal && (
                            <div className="mt-6 border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
                                Unknown portal: {portalKey}
                            </div>
                        )}

                        <div className="mt-8 space-y-4">
                            <input
                                type="email"
                                placeholder="Email"
                                className="w-full border border-slate-700 bg-slate-900/90 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />

                            <input
                                type="password"
                                placeholder="Password"
                                className="w-full border border-slate-700 bg-slate-900/90 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />

                            <button
                                type="submit"
                                disabled={loading || invalidPortal}
                                className="w-full bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {loading ? "Logging in..." : `Login${selectedPortal ? ` as ${selectedPortal.label}` : ""}`}
                            </button>
                        </div>

                        <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-5 text-sm">
                            <Link to="/login" className="text-cyan-200 transition hover:text-cyan-100">
                                General Login
                            </Link>
                            <Link to="/" className="text-slate-400 transition hover:text-slate-200">
                                Home
                            </Link>
                            <Link to="/register" className="text-slate-400 transition hover:text-slate-200">
                                Register
                            </Link>
                        </div>
                    </form>
                </div>
            </div>
            <BrandFooter />
        </>
    );
}

export default Login;
