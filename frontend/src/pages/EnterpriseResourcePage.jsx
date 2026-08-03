import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

function formatDisplayValue(value) {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    if (typeof value === "number") {
        return value;
    }

    if (typeof value === "boolean") {
        return value ? "Yes" : "No";
    }

    if (typeof value === "string" && value.length > 10 && !Number.isNaN(Date.parse(value))) {
        return new Date(value).toLocaleDateString();
    }

    return String(value);
}

function EnterpriseResourcePage({
    title,
    description,
    endpoint,
    fields,
    emptyMessage,
    primaryField = "name",
    accent = "cyan"
}) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState(() => Object.fromEntries((fields || []).map((field) => [field.name, field.defaultValue ?? ""])));

    useEffect(() => {
        const fetchItems = async () => {
            try {
                const { data } = await api.get(endpoint);
                setItems(data?.data || []);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        fetchItems();
    }, [endpoint]);

    const accentClasses = useMemo(() => ({
        cyan: {
            text: "text-cyan-300",
            bg: "bg-cyan-500/10",
            border: "border-cyan-500/20"
        },
        emerald: {
            text: "text-emerald-300",
            bg: "bg-emerald-500/10",
            border: "border-emerald-500/20"
        },
        fuchsia: {
            text: "text-fuchsia-300",
            bg: "bg-fuchsia-500/10",
            border: "border-fuchsia-500/20"
        }
    }[accent] || {
        text: "text-cyan-300",
        bg: "bg-cyan-500/10",
        border: "border-cyan-500/20"
    }), [accent]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitting(true);

        try {
            const { data } = await api.post(endpoint, formData);
            if (data?.data) {
                setItems((prev) => [data.data, ...prev]);
            }
            setFormData(Object.fromEntries((fields || []).map((field) => [field.name, field.defaultValue ?? ""])));
        } catch (error) {
            console.error(error);
            alert(error?.response?.data?.message || "Unable to save record");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white p-6 lg:p-10">
            <div className="mx-auto max-w-7xl space-y-8">
                <section className={`rounded-3xl border ${accentClasses.border} bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10 backdrop-blur-xl`}>
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Enterprise Module</p>
                            <h1 className="mt-3 text-4xl font-bold text-white">{title}</h1>
                            <p className="mt-3 max-w-2xl text-slate-300">{description}</p>
                        </div>
                        <div className={`inline-flex items-center rounded-full border border-white/10 px-4 py-3 text-slate-200 ${accentClasses.bg}`}>
                            <span className={`mr-2 text-sm font-semibold ${accentClasses.text}`}>{items.length}</span>
                            Records
                        </div>
                    </div>
                </section>

                <div className="grid gap-6 xl:grid-cols-[0.8fr_0.55fr]">
                    <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-semibold text-white">Existing records</h2>
                                <p className="mt-2 text-slate-400">Recent entries are listed here for quick review.</p>
                            </div>
                        </div>

                        <div className="mt-6 space-y-4">
                            {loading ? (
                                <div className="rounded-3xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
                                    Loading records...
                                </div>
                            ) : items.length === 0 ? (
                                <div className="rounded-3xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
                                    {emptyMessage}
                                </div>
                            ) : (
                                items.map((item, index) => (
                                    <div key={item._id || `${item[primaryField]}-${index}`} className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-inner shadow-slate-950/20">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                            <div>
                                                <h3 className="text-xl font-semibold text-white">
                                                    {formatDisplayValue(item[primaryField])}
                                                </h3>
                                                <p className="mt-2 text-sm text-slate-400">{item.description || "Managed through the enterprise module"}</p>
                                            </div>
                                            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${accentClasses.bg} ${accentClasses.text}`}>
                                                Active
                                            </span>
                                        </div>

                                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                            {fields.filter((field) => field.list !== false).map((field) => (
                                                <div key={field.name} className="rounded-2xl bg-slate-900/70 p-4">
                                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{field.label}</p>
                                                    <p className="mt-2 font-semibold text-white">{formatDisplayValue(item[field.name])}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>

                    <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/20">
                        <h2 className="text-2xl font-semibold text-white">Add new record</h2>
                        <p className="mt-2 text-slate-400">Enter the details for a new {title.toLowerCase()} entry.</p>

                        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                            {fields.map((field) => {
                                if (field.type === "select") {
                                    return (
                                        <select
                                            key={field.name}
                                            name={field.name}
                                            value={formData[field.name] ?? ""}
                                            onChange={handleChange}
                                            className="w-full rounded-3xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none"
                                            required={field.required}
                                        >
                                            {field.options?.map((option) => (
                                                <option key={option.value} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    );
                                }

                                if (field.type === "textarea") {
                                    return (
                                        <textarea
                                            key={field.name}
                                            name={field.name}
                                            value={formData[field.name] ?? ""}
                                            onChange={handleChange}
                                            rows="4"
                                            placeholder={field.placeholder}
                                            className="w-full rounded-3xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none resize-none"
                                            required={field.required}
                                        />
                                    );
                                }

                                return (
                                    <input
                                        key={field.name}
                                        type={field.type || "text"}
                                        name={field.name}
                                        value={formData[field.name] ?? ""}
                                        onChange={handleChange}
                                        placeholder={field.placeholder}
                                        className="w-full rounded-3xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-white outline-none"
                                        required={field.required}
                                    />
                                );
                            })}

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full rounded-3xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
                            >
                                {submitting ? "Saving..." : `Add ${title}`}
                            </button>
                        </form>
                    </section>
                </div>
            </div>
        </div>
    );
}

export default EnterpriseResourcePage;
