import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import BrandFooter from "../components/BrandFooter";
import { useCollegeBranding } from "../context/BrandingContext";

function Login() {
    const navigate = useNavigate();
    const { bannerSrc, branding, logoSrc } = useCollegeBranding();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);

            const res = await api.post("/auth/login", {
                email,
                password
            });

            if (!res.data || !res.data.token) {
                throw new Error("No token received from server");
            }

            localStorage.setItem("token", res.data.token);
            localStorage.setItem("user", JSON.stringify(res.data.user));

            alert("Login Successful");
            navigate("/home");
        } catch (error) {
            const errorMessage =
                error.response?.data?.message ||
                error.message ||
                "Login Failed - Please check your email and password";

            alert(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div
                className="min-h-screen bg-slate-950 bg-cover bg-center text-white"
                style={{
                    backgroundImage: bannerSrc
                        ? `linear-gradient(135deg, rgba(2, 6, 23, 0.92), rgba(8, 47, 73, 0.78)), url("${bannerSrc}")`
                        : "linear-gradient(135deg, #020617, #082f49)"
                }}
            >
                <div className="mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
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
                                <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">College ERP Portal</p>
                                <h1 className="mt-2 text-4xl font-bold md:text-5xl">{branding.collegeName}</h1>
                            </div>
                        </div>

                        <p className="max-w-2xl text-lg text-slate-200">{branding.motto}</p>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="border border-white/10 bg-white/10 p-5 backdrop-blur-xl">
                                <p className="text-sm text-slate-300">Academic Year</p>
                                <p className="mt-2 text-2xl font-semibold text-white">{branding.academicYear || "Active"}</p>
                            </div>
                            <div className="border border-white/10 bg-white/10 p-5 backdrop-blur-xl">
                                <p className="text-sm text-slate-300">Principal</p>
                                <p className="mt-2 text-2xl font-semibold text-white">{branding.principalName || "Office of the Principal"}</p>
                            </div>
                        </div>
                    </section>

                    <form
                        onSubmit={handleLogin}
                        className="border border-white/10 bg-slate-950/75 p-8 text-white shadow-2xl shadow-slate-950/40 backdrop-blur-xl"
                    >
                        <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Secure Login</p>
                        <h2 className="mt-3 text-3xl font-bold text-white">Welcome Back</h2>
                        <p className="mt-3 text-sm text-slate-400">Use your assigned ERP credentials to continue.</p>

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
                                disabled={loading}
                                className="w-full bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {loading ? "Logging in..." : "Login"}
                            </button>
                        </div>

                        <div className="mt-6 border-t border-white/10 pt-5 text-sm text-slate-400">
                            <p>{branding.address || "College administration portal"}</p>
                            {(branding.phoneNumber || branding.email) && (
                                <p className="mt-2">{[branding.phoneNumber, branding.email].filter(Boolean).join(" | ")}</p>
                            )}
                        </div>
                    </form>
                </div>
            </div>
            <BrandFooter />
        </>
    );
}

export default Login;
