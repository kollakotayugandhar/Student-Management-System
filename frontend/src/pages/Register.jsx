import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

const roleOptions = [
    { key: "admin", label: "Admin Register" },
    { key: "student", label: "Student Register" },
    { key: "faculty", label: "Faculty / Teacher Register" }
];

const initialForm = {
    role: "student",
    name: "",
    email: "",
    phone: "",
    password: "",
    adminCode: "",
    rollNumber: "",
    department: "",
    course: "",
    year: "1",
    semester: "1",
    section: "A",
    facultyId: "",
    designation: ""
};

const fieldClass = "w-full rounded-2xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none transition focus:border-cyan-400";

function Register() {
    const navigate = useNavigate();
    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleRegister = async (event) => {
        event.preventDefault();
        setLoading(true);

        try {
            const payload = { ...form };

            if (form.role === "admin") {
                payload.role = "admin";
            } else if (form.role === "faculty") {
                payload.role = "faculty";
            } else {
                payload.role = "student";
            }

            const response = await api.post("/users/register", payload);

            if (response.data?.token) {
                localStorage.setItem("token", response.data.token);
                localStorage.setItem("user", JSON.stringify(response.data.user));
            }

            const rollDetails = payload.role === "student" && response.data?.user?.rollNumber
                ? ` Roll Number: ${response.data.user.rollNumber}`
                : "";
            alert(`Registration successful.${rollDetails}`);
            navigate("/login");
        } catch (error) {
            const message = error.response?.data?.message || error.message || "Registration failed";
            alert(message);
        } finally {
            setLoading(false);
        }
    };

    const renderStudentFields = () => (
        <div className="grid gap-4 md:grid-cols-2">
            <input name="name" value={form.name} onChange={handleChange} placeholder="Name" className={fieldClass} required />
            <input name="rollNumber" value={form.rollNumber} onChange={handleChange} placeholder="Roll Number (leave blank to generate)" className={fieldClass} />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" className={`${fieldClass} md:col-span-2`} required />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className={fieldClass} required />
            <input name="department" value={form.department} onChange={handleChange} placeholder="Department" className={fieldClass} required />
            <input name="course" value={form.course} onChange={handleChange} placeholder="Course" className={fieldClass} required />
            <input name="year" type="number" min="1" max="8" value={form.year} onChange={handleChange} placeholder="Year" className={fieldClass} required />
            <input name="semester" type="number" min="1" max="8" value={form.semester} onChange={handleChange} placeholder="Semester" className={fieldClass} required />
            <input name="section" value={form.section} onChange={handleChange} placeholder="Section" className={fieldClass} required />
            <input name="password" type="password" minLength="8" value={form.password} onChange={handleChange} placeholder="Password" className={`${fieldClass} md:col-span-2`} required />
        </div>
    );

    const renderFacultyFields = () => (
        <div className="grid gap-4 md:grid-cols-2">
            <input name="name" value={form.name} onChange={handleChange} placeholder="Name" className={fieldClass} required />
            <input name="facultyId" value={form.facultyId} onChange={handleChange} placeholder="Faculty ID" className={fieldClass} required />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" className={`${fieldClass} md:col-span-2`} required />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className={fieldClass} required />
            <input name="department" value={form.department} onChange={handleChange} placeholder="Department" className={fieldClass} required />
            <input name="designation" value={form.designation} onChange={handleChange} placeholder="Designation" className={fieldClass} required />
            <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Password" className={`${fieldClass} md:col-span-2`} required />
        </div>
    );

    const renderAdminFields = () => (
        <div className="grid gap-4 md:grid-cols-2">
            <input name="name" value={form.name} onChange={handleChange} placeholder="Name" className={fieldClass} required />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" className={fieldClass} required />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className={`${fieldClass} md:col-span-2`} />
            <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Password" className={`${fieldClass} md:col-span-2`} required />
            <input name="adminCode" type="password" value={form.adminCode} onChange={handleChange} placeholder="Admin code" className={`${fieldClass} md:col-span-2`} required />
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
            <div className="mx-auto max-w-4xl rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-cyan-950/30 md:p-8">
                <div className="mb-6 text-center">
                    <p className="text-sm uppercase tracking-[0.2em] text-cyan-400">Create account</p>
                    <h1 className="mt-2 text-3xl font-bold text-white">Register</h1>
                </div>

                <div className="mb-6 grid gap-3 md:grid-cols-3">
                    {roleOptions.map((option) => (
                        <button
                            key={option.key}
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, role: option.key }))}
                            className={`rounded-2xl border px-4 py-3 text-sm font-medium transition ${
                                form.role === option.key
                                    ? "border-cyan-500 bg-cyan-500/10 text-cyan-300"
                                    : "border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-500"
                            }`}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleRegister} className="space-y-5">
                    {form.role === "student" && renderStudentFields()}
                    {form.role === "faculty" && renderFacultyFields()}
                    {form.role === "admin" && renderAdminFields()}

                    <div className="flex items-center justify-between gap-4 pt-2">
                        <Link to="/login" className="text-sm text-slate-400 transition hover:text-slate-200">
                            Already have an account? Login
                        </Link>

                        <button
                            type="submit"
                            disabled={loading}
                            className="rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-500 px-6 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? "Registering..." : "Register"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Register;
