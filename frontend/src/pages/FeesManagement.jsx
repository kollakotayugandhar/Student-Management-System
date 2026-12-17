import { useEffect, useMemo, useState } from "react";
import {
    FaChartPie,
    FaCreditCard,
    FaFileInvoiceDollar,
    FaHistory,
    FaMoneyBillWave,
    FaReceipt,
    FaSave,
    FaUserGraduate
} from "react-icons/fa";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";
import api from "../api/axios";
import StudentPicker from "../components/StudentPicker";
import { useCollegeBranding } from "../context/BrandingContext";

const emptyAssignForm = {
    studentId: "",
    totalFees: "",
    dueDate: "",
    feeStructureId: ""
};

const emptyStructureForm = {
    name: "",
    department: "",
    semester: "",
    academicYear: "",
    amount: "",
    dueDate: ""
};

const statusStyles = {
    Paid: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
    Partial: "bg-amber-500/15 text-amber-300 border-amber-500/20",
    Pending: "bg-rose-500/15 text-rose-300 border-rose-500/20"
};

const chartColors = ["#22c55e", "#f43f5e", "#f59e0b"];

const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-IN")}`;

const formatDate = (date) => {
    if (!date) return "Not assigned";
    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const toDateInput = (date) => {
    if (!date) return "";
    return new Date(date).toISOString().split("T")[0];
};

const getStudentId = (fee) =>
    typeof fee?.studentId === "object" ? fee.studentId?._id : fee?.studentId;

const getStoredUser = () => {
    try {
        const raw = localStorage.getItem("user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

const loadRazorpayScript = () =>
    new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const existingScript = document.querySelector(
            'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
        );

        if (existingScript) {
            existingScript.addEventListener("load", () => resolve(true), { once: true });
            existingScript.addEventListener("error", () => resolve(false), { once: true });
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

function FeesManagement() {
    const { branding, logoSrc } = useCollegeBranding();
    const [user] = useState(getStoredUser);
    const [students, setStudents] = useState([]);
    const [feeRecords, setFeeRecords] = useState([]);
    const [feeStructures, setFeeStructures] = useState([]);
    const [studentProfile, setStudentProfile] = useState(null);
    const [studentFee, setStudentFee] = useState(null);
    const [history, setHistory] = useState([]);
    const [assignForm, setAssignForm] = useState(emptyAssignForm);
    const [structureForm, setStructureForm] = useState(emptyStructureForm);
    const [assignMessage, setAssignMessage] = useState("");
    const [payAmount, setPayAmount] = useState("");
    const [receipt, setReceipt] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [paying, setPaying] = useState(false);

    const isAdmin = ["super_admin", "admin", "accountant"].includes(user?.role);

    const adminSummary = useMemo(() => {
        const totalAssigned = feeRecords.reduce((sum, fee) => sum + Number(fee.totalFees || 0), 0);
        const totalPaid = feeRecords.reduce((sum, fee) => sum + Number(fee.paidAmount || 0), 0);
        const totalPending = feeRecords.reduce((sum, fee) => sum + Number(fee.pendingAmount || 0), 0);
        const paidCount = feeRecords.filter((fee) => fee.status === "Paid").length;
        const partialCount = feeRecords.filter((fee) => fee.status === "Partial").length;
        const pendingCount = feeRecords.filter((fee) => fee.status === "Pending").length;

        return {
            totalAssigned,
            totalPaid,
            totalPending,
            paidCount,
            partialCount,
            pendingCount
        };
    }, [feeRecords]);

    const pieData = useMemo(
        () => [
            { name: "Collected", value: adminSummary.totalPaid },
            { name: "Pending", value: adminSummary.totalPending }
        ].filter((item) => item.value > 0),
        [adminSummary.totalPaid, adminSummary.totalPending]
    );

    const barData = useMemo(
        () =>
            feeRecords.slice(0, 8).map((fee) => ({
                name: fee.studentId?.name || "Student",
                Paid: fee.paidAmount || 0,
                Pending: fee.pendingAmount || 0
            })),
        [feeRecords]
    );

    const latestPayments = useMemo(() => {
        return feeRecords
            .flatMap((fee) =>
                (fee.paymentHistory || []).map((payment) => ({
                    ...payment,
                    studentName: fee.studentId?.name || "Student",
                    rollNumber: fee.studentId?.rollNumber || "-"
                }))
            )
            .sort((a, b) => new Date(b.createdAt || b.paidAt) - new Date(a.createdAt || a.paidAt))
            .slice(0, 8);
    }, [feeRecords]);

    const loadAdminData = async () => {
        const [studentResponse, feeResponse, structureResponse] = await Promise.all([
            api.get("/students"),
            api.get("/fees"),
            api.get("/fees/structures")
        ]);

        setStudents(studentResponse.data || []);
        setFeeRecords(feeResponse.data || []);
        setFeeStructures(structureResponse.data || []);
    };

    const loadStudentFee = async () => {
        const response = await api.get("/fees/me");
        const data = response.data || {};
        setStudentProfile(data.student || null);
        setStudentFee(data.fee || null);
        setHistory(data.history || []);
        setPayAmount(data.fee?.pendingAmount ? String(data.fee.pendingAmount) : "");
    };

    const loadStudentData = async (currentUser) => {
        if (currentUser?.role !== "student") {
            setStudentProfile(null);
            setStudentFee(null);
            setHistory([]);
            return;
        }
        await loadStudentFee();
    };

    const loadData = async (currentUser) => {
        setLoading(true);
        setAssignMessage("");

        try {
            if (["super_admin", "admin", "accountant"].includes(currentUser?.role)) {
                await loadAdminData();
            } else {
                await loadStudentData(currentUser);
            }
        } catch (error) {
            console.error(error);
            setAssignMessage(error.response?.data?.message || "Unable to load fees data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadData(user);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleStudentSelect = (studentId) => {
        const existingFee = feeRecords.find((fee) => getStudentId(fee) === studentId);

        setAssignForm({
            studentId,
            totalFees: existingFee?.totalFees || "",
            dueDate: toDateInput(existingFee?.dueDate),
            feeStructureId: existingFee?.feeStructure?._id || ""
        });
    };

    const handleFeeStructureSelect = (feeStructureId) => {
        const structure = feeStructures.find((item) => item._id === feeStructureId);
        setAssignForm((previous) => ({
            ...previous,
            feeStructureId,
            totalFees: structure ? String(structure.amount) : previous.totalFees,
            dueDate: structure ? toDateInput(structure.dueDate) : previous.dueDate
        }));
    };

    const handleCreateFeeStructure = async (event) => {
        event.preventDefault();
        setAssignMessage("");
        setSaving(true);
        try {
            await api.post("/fees/structures", {
                ...structureForm,
                semester: Number(structureForm.semester),
                amount: Number(structureForm.amount)
            });
            setStructureForm(emptyStructureForm);
            setAssignMessage("Fee structure created.");
            await loadAdminData();
        } catch (error) {
            setAssignMessage(error.response?.data?.message || "Unable to create fee structure.");
        } finally {
            setSaving(false);
        }
    };

    const handleAssignFees = async (event) => {
        event.preventDefault();
        setAssignMessage("");

        if (!assignForm.studentId || !assignForm.totalFees || !assignForm.dueDate) {
            setAssignMessage("Select a student and fee structure, or enter a total and due date.");
            return;
        }

        setSaving(true);

        try {
            await api.post("/fees/assign", {
                studentId: assignForm.studentId,
                totalFees: Number(assignForm.totalFees),
                dueDate: assignForm.dueDate,
                feeStructureId: assignForm.feeStructureId || undefined
            });

            setAssignForm(emptyAssignForm);
            setAssignMessage("Fee assignment saved successfully.");
            await loadAdminData();
        } catch (error) {
            setAssignMessage(error.response?.data?.message || "Unable to assign fees.");
        } finally {
            setSaving(false);
        }
    };

    const handlePayNow = async () => {
        if (!studentProfile?._id || !studentFee) {
            alert("Fee record is not assigned yet.");
            return;
        }

        const amount = Number(payAmount);

        if (Number.isNaN(amount) || amount <= 0 || amount > studentFee.pendingAmount) {
            alert("Enter a valid amount up to the pending balance.");
            return;
        }

        setPaying(true);

        try {
            const orderResponse = await api.post("/fees/pay", {
                studentId: studentProfile._id,
                amount
            });

            const checkoutReady = await loadRazorpayScript();

            if (!checkoutReady) {
                throw new Error("Unable to load Razorpay Checkout.");
            }

            const checkout = new window.Razorpay({
                key: orderResponse.data.keyId,
                amount: orderResponse.data.order.amount,
                currency: orderResponse.data.order.currency,
                name: branding.collegeName,
                description: `Fee payment for ${studentProfile.name}`,
                order_id: orderResponse.data.order.id,
                prefill: {
                    name: user?.name || studentProfile.name,
                    email: user?.email || studentProfile.email || "",
                    contact: studentProfile.phone || ""
                },
                theme: {
                    color: "#06b6d4"
                },
                modal: {
                    ondismiss: () => setPaying(false)
                },
                handler: async (response) => {
                    try {
                        const verifyResponse = await api.post("/fees/verify", {
                            studentId: studentProfile._id,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        });

                        setReceipt(verifyResponse.data.receipt);
                        await loadStudentFee();
                    } catch (error) {
                        alert(error.response?.data?.message || "Payment verification failed.");
                    } finally {
                        setPaying(false);
                    }
                }
            });

            checkout.on("payment.failed", (response) => {
                setPaying(false);
                alert(response.error?.description || "Payment failed.");
            });

            checkout.open();
        } catch (error) {
            setPaying(false);
            alert(error.response?.data?.message || error.message || "Unable to start payment.");
        }
    };

    if (loading) {
        return (
            <div className="grid min-h-screen place-items-center bg-slate-950 text-white">
                <div className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 px-8 py-6 text-cyan-200 shadow-2xl shadow-cyan-500/10">
                    Loading fees...
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6 lg:px-10">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="rounded-3xl border border-cyan-500/20 bg-white/5 p-6 shadow-2xl shadow-cyan-500/10 backdrop-blur-xl lg:p-8">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">Fees Management</p>
                            <h1 className="mt-3 text-3xl font-bold text-white lg:text-4xl">
                                {isAdmin ? "Assign, track, and analyze student fees" : "Your fee dashboard"}
                            </h1>
                            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 lg:text-base">
                                {isAdmin
                                    ? "Manage assigned fees, collection status, due dates, and recent transactions from one responsive workspace."
                                    : "Review your total fees, pending balance, due date, transaction history, and online payment receipt."}
                            </p>
                        </div>
                        <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-slate-200">
                            <FaMoneyBillWave className="text-cyan-300" />
                            {isAdmin ? `${feeRecords.length} fee records` : studentProfile?.name || "Student"}
                        </div>
                    </div>
                </header>

                {assignMessage && (
                    <div className="rounded-3xl border border-cyan-500/20 bg-cyan-500/10 px-5 py-4 text-sm text-cyan-100">
                        {assignMessage}
                    </div>
                )}

                {isAdmin ? (
                    <>
                        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                            <StatCard icon={<FaFileInvoiceDollar />} label="Assigned Fees" value={formatCurrency(adminSummary.totalAssigned)} tone="cyan" />
                            <StatCard icon={<FaCreditCard />} label="Collected" value={formatCurrency(adminSummary.totalPaid)} tone="emerald" />
                            <StatCard icon={<FaHistory />} label="Pending" value={formatCurrency(adminSummary.totalPending)} tone="rose" />
                            <StatCard icon={<FaUserGraduate />} label="Paid Students" value={adminSummary.paidCount} tone="amber" />
                        </section>

                        <form onSubmit={handleCreateFeeStructure} className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/30">
                            <h2 className="text-2xl font-semibold">Create Fee Structure</h2>
                            <p className="mt-1 text-sm text-slate-400">Save a reusable class and academic-year fee template.</p>
                            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                <input
                                    value={structureForm.name}
                                    onChange={(event) => setStructureForm((previous) => ({ ...previous, name: event.target.value }))}
                                    placeholder="Structure name"
                                    maxLength={120}
                                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white"
                                    required
                                />
                                <input
                                    value={structureForm.department}
                                    onChange={(event) => setStructureForm((previous) => ({ ...previous, department: event.target.value }))}
                                    placeholder="Department / course"
                                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white"
                                    required
                                />
                                <input
                                    type="number"
                                    min="1"
                                    max="8"
                                    step="1"
                                    value={structureForm.semester}
                                    onChange={(event) => setStructureForm((previous) => ({ ...previous, semester: event.target.value }))}
                                    placeholder="Semester"
                                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white"
                                    required
                                />
                                <input
                                    value={structureForm.academicYear}
                                    onChange={(event) => setStructureForm((previous) => ({ ...previous, academicYear: event.target.value }))}
                                    placeholder="Academic year (e.g. 2026-27)"
                                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white"
                                    required
                                />
                                <input
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={structureForm.amount}
                                    onChange={(event) => setStructureForm((previous) => ({ ...previous, amount: event.target.value }))}
                                    placeholder="Total fee"
                                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white"
                                    required
                                />
                                <input
                                    type="date"
                                    value={structureForm.dueDate}
                                    onChange={(event) => setStructureForm((previous) => ({ ...previous, dueDate: event.target.value }))}
                                    className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={saving}
                                className="mt-4 rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60"
                            >
                                {saving ? "Saving..." : "Save Fee Structure"}
                            </button>
                        </form>

                        <section className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
                            <form onSubmit={handleAssignFees} className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/30">
                                <div className="flex items-center gap-3">
                                    <FaSave className="text-cyan-300" />
                                    <div>
                                        <h2 className="text-2xl font-semibold">Assign Fees</h2>
                                        <p className="mt-1 text-sm text-slate-400">Create or update a student's fee record.</p>
                                    </div>
                                </div>

                                <div className="mt-6 space-y-4">
                                    <StudentPicker
                                        students={students}
                                        value={assignForm.studentId}
                                        onChange={handleStudentSelect}
                                        placeholder="Search or choose a student"
                                    />

                                    <select
                                        value={assignForm.feeStructureId}
                                        onChange={(event) => handleFeeStructureSelect(event.target.value)}
                                        className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white"
                                    >
                                        <option value="">Manual fee assignment</option>
                                        {feeStructures.map((structure) => (
                                            <option key={structure._id} value={structure._id}>
                                                {structure.name} · {structure.department} Sem {structure.semester} · {structure.academicYear}
                                            </option>
                                        ))}
                                    </select>

                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={assignForm.totalFees}
                                        onChange={(event) => setAssignForm((prev) => ({ ...prev, totalFees: event.target.value }))}
                                        placeholder="Total fees"
                                        className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
                                        disabled={Boolean(assignForm.feeStructureId)}
                                    />

                                    <input
                                        type="date"
                                        value={assignForm.dueDate}
                                        onChange={(event) => setAssignForm((prev) => ({ ...prev, dueDate: event.target.value }))}
                                        className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
                                        disabled={Boolean(assignForm.feeStructureId)}
                                    />

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <FaSave />
                                        {saving ? "Saving..." : "Save Fee Assignment"}
                                    </button>
                                </div>
                            </form>

                            <div className="grid gap-6 lg:grid-cols-2">
                                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/30">
                                    <div className="mb-5 flex items-center gap-3">
                                        <FaChartPie className="text-emerald-300" />
                                        <h2 className="text-xl font-semibold">Collection Mix</h2>
                                    </div>
                                    <div className="h-64">
                                        {pieData.length ? (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={4}>
                                                        {pieData.map((entry, index) => (
                                                            <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip formatter={(value) => formatCurrency(value)} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        ) : (
                                            <EmptyState text="No collection data yet." />
                                        )}
                                    </div>
                                </section>

                                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/30">
                                    <div className="mb-5 flex items-center gap-3">
                                        <FaMoneyBillWave className="text-amber-300" />
                                        <h2 className="text-xl font-semibold">Status Count</h2>
                                    </div>
                                    <div className="grid gap-3">
                                        <StatusCount label="Paid" value={adminSummary.paidCount} />
                                        <StatusCount label="Partial" value={adminSummary.partialCount} />
                                        <StatusCount label="Pending" value={adminSummary.pendingCount} />
                                    </div>
                                </section>
                            </div>
                        </section>

                        <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/30">
                            <div className="mb-6 flex items-center gap-3">
                                <FaChartPie className="text-cyan-300" />
                                <h2 className="text-2xl font-semibold">Fee Collection Analytics</h2>
                            </div>
                            <div className="h-80">
                                {barData.length ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={barData}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                            <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                                            <YAxis stroke="#94a3b8" tickFormatter={(value) => `${Number(value) / 1000}k`} />
                                            <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ background: "#020617", border: "1px solid #1e293b", borderRadius: "12px" }} />
                                            <Bar dataKey="Paid" stackId="fees" fill="#22c55e" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="Pending" stackId="fees" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <EmptyState text="Assign fees to view analytics." />
                                )}
                            </div>
                        </section>

                        <FeeRecordsTable records={feeRecords} />
                        <HistoryTable rows={latestPayments} title="Recent Transactions" />
                    </>
                ) : (
                    <StudentFeesView
                        student={studentProfile}
                        fee={studentFee}
                        history={history}
                        payAmount={payAmount}
                        setPayAmount={setPayAmount}
                        paying={paying}
                        onPayNow={handlePayNow}
                    />
                )}
            </div>

            {receipt && (
                <ReceiptModal
                    branding={branding}
                    logoSrc={logoSrc}
                    receipt={receipt}
                    onClose={() => setReceipt(null)}
                    onPrint={() => window.print()}
                />
            )}
        </div>
    );
}

function StatCard({ icon, label, value, tone }) {
    const toneClass = {
        cyan: "text-cyan-300 bg-cyan-500/10 border-cyan-500/20",
        emerald: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
        rose: "text-rose-300 bg-rose-500/10 border-rose-500/20",
        amber: "text-amber-300 bg-amber-500/10 border-amber-500/20"
    }[tone];

    return (
        <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-xl shadow-slate-950/20">
            <div className="flex items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">{label}</p>
                <div className={`rounded-2xl border p-3 ${toneClass}`}>{icon}</div>
            </div>
            <p className="mt-5 text-2xl font-bold text-white lg:text-3xl">{value}</p>
        </div>
    );
}

function StatusCount({ label, value }) {
    return (
        <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${statusStyles[label]}`}>
            <span className="font-semibold">{label}</span>
            <span className="text-xl font-bold">{value}</span>
        </div>
    );
}

function StudentFeesView({ student, fee, history, payAmount, setPayAmount, paying, onPayNow }) {
    if (!student) {
        return (
            <section className="rounded-3xl border border-amber-500/20 bg-amber-500/10 p-6 text-amber-100">
                <h2 className="text-2xl font-semibold">No linked student record</h2>
                <p className="mt-2 text-sm text-amber-100/80">
                    Ask an admin to add your email to your student profile, then your fee dashboard will appear here.
                </p>
            </section>
        );
    }

    if (!fee) {
        return (
            <section className="rounded-3xl border border-cyan-500/20 bg-cyan-500/10 p-6 text-cyan-100">
                <h2 className="text-2xl font-semibold">Fees not assigned yet</h2>
                <p className="mt-2 text-sm text-cyan-100/80">
                    Your student profile is linked, but an admin has not assigned fees for this academic cycle.
                </p>
            </section>
        );
    }

    const progress = fee.totalFees ? Math.round((fee.paidAmount / fee.totalFees) * 100) : 0;

    return (
        <>
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                <StatCard icon={<FaFileInvoiceDollar />} label="Total Fees" value={formatCurrency(fee.totalFees)} tone="cyan" />
                <StatCard icon={<FaCreditCard />} label="Paid Amount" value={formatCurrency(fee.paidAmount)} tone="emerald" />
                <StatCard icon={<FaHistory />} label="Pending" value={formatCurrency(fee.pendingAmount)} tone="rose" />
                <StatCard icon={<FaReceipt />} label="Due Date" value={formatDate(fee.dueDate)} tone="amber" />
                <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-xl shadow-slate-950/20">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Status</p>
                    <span className={`mt-5 inline-flex rounded-full border px-4 py-2 text-sm font-semibold ${statusStyles[fee.status]}`}>
                        {fee.status}
                    </span>
                </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
                <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/30">
                    <div className="flex items-center gap-3">
                        <FaCreditCard className="text-cyan-300" />
                        <div>
                            <h2 className="text-2xl font-semibold">Online Payment</h2>
                            <p className="mt-1 text-sm text-slate-400">Pay all or part of your pending balance.</p>
                        </div>
                    </div>

                    <div className="mt-6 space-y-4">
                        <div className="h-3 overflow-hidden rounded-full bg-slate-950">
                            <div className="h-full rounded-full bg-cyan-400" style={{ width: `${Math.min(progress, 100)}%` }} />
                        </div>
                        <p className="text-sm text-slate-400">{progress}% fee collection completed</p>

                        <input
                            type="number"
                            min="1"
                            max={fee.pendingAmount}
                            value={payAmount}
                            onChange={(event) => setPayAmount(event.target.value)}
                            className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
                            placeholder="Amount to pay"
                            disabled={fee.pendingAmount <= 0}
                        />

                        <button
                            type="button"
                            onClick={onPayNow}
                            disabled={paying || fee.pendingAmount <= 0}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <FaCreditCard />
                            {paying ? "Opening Payment..." : fee.pendingAmount <= 0 ? "Fees Paid" : "Pay Now"}
                        </button>
                    </div>
                </div>

                <HistoryTable rows={history} title="Payment History" />
            </section>
        </>
    );
}

function FeeRecordsTable({ records }) {
    return (
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-2xl shadow-slate-950/30">
            <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
                <FaFileInvoiceDollar className="text-cyan-300" />
                <h2 className="text-2xl font-semibold">Paid and Pending Fees</h2>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm text-slate-200">
                    <thead className="bg-slate-950/90 text-xs uppercase tracking-[0.18em] text-slate-400">
                        <tr>
                            <th className="px-5 py-4">Student</th>
                            <th className="px-5 py-4">Roll</th>
                            <th className="px-5 py-4">Total</th>
                            <th className="px-5 py-4">Paid</th>
                            <th className="px-5 py-4">Pending</th>
                            <th className="px-5 py-4">Due Date</th>
                            <th className="px-5 py-4">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                        {records.length ? (
                            records.map((fee) => (
                                <tr key={fee._id} className="transition hover:bg-slate-950/70">
                                    <td className="px-5 py-4 font-semibold text-white">{fee.studentId?.name || "Student"}</td>
                                    <td className="px-5 py-4">{fee.studentId?.rollNumber || "-"}</td>
                                    <td className="px-5 py-4">{formatCurrency(fee.totalFees)}</td>
                                    <td className="px-5 py-4 text-emerald-300">{formatCurrency(fee.paidAmount)}</td>
                                    <td className="px-5 py-4 text-rose-300">{formatCurrency(fee.pendingAmount)}</td>
                                    <td className="px-5 py-4">{formatDate(fee.dueDate)}</td>
                                    <td className="px-5 py-4">
                                        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusStyles[fee.status]}`}>
                                            {fee.status}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="7" className="px-5 py-8 text-center text-slate-400">No fee records assigned yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function HistoryTable({ rows, title }) {
    return (
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-2xl shadow-slate-950/30">
            <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
                <FaHistory className="text-amber-300" />
                <h2 className="text-2xl font-semibold">{title}</h2>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm text-slate-200">
                    <thead className="bg-slate-950/90 text-xs uppercase tracking-[0.18em] text-slate-400">
                        <tr>
                            <th className="px-5 py-4">Receipt</th>
                            <th className="px-5 py-4">Student</th>
                            <th className="px-5 py-4">Amount</th>
                            <th className="px-5 py-4">Method</th>
                            <th className="px-5 py-4">Date</th>
                            <th className="px-5 py-4">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                        {rows.length ? (
                            rows.map((payment) => (
                                <tr key={payment._id || payment.receiptNo} className="transition hover:bg-slate-950/70">
                                    <td className="px-5 py-4 font-medium text-cyan-200">{payment.receiptNo || "-"}</td>
                                    <td className="px-5 py-4">{payment.studentName || "-"}</td>
                                    <td className="px-5 py-4">{formatCurrency(payment.amount)}</td>
                                    <td className="px-5 py-4">{payment.method || "Razorpay"}</td>
                                    <td className="px-5 py-4">{formatDate(payment.paidAt || payment.createdAt)}</td>
                                    <td className="px-5 py-4">
                                        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                                            payment.status === "Paid"
                                                ? "border-emerald-500/20 bg-emerald-500/15 text-emerald-300"
                                                : payment.status === "Failed"
                                                    ? "border-rose-500/20 bg-rose-500/15 text-rose-300"
                                                    : "border-amber-500/20 bg-amber-500/15 text-amber-300"
                                        }`}>
                                            {payment.status}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="6" className="px-5 py-8 text-center text-slate-400">No transactions yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function ReceiptModal({ branding, logoSrc, receipt, onClose, onPrint }) {
    return (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
            <div className="w-full max-w-lg rounded-3xl border border-cyan-500/20 bg-slate-950 p-6 text-white shadow-2xl shadow-cyan-500/10">
                <div className="mb-5 flex items-center gap-3 border-b border-white/10 pb-4">
                    {logoSrc && (
                        <img src={logoSrc} alt={`${branding.collegeName} logo`} className="h-12 w-12 rounded-2xl object-cover ring-1 ring-cyan-400/30" />
                    )}
                    <div>
                        <p className="text-sm font-semibold text-white">{branding.collegeName}</p>
                        <p className="text-xs text-slate-400">{branding.academicYear ? `Academic Year ${branding.academicYear}` : "Fee Receipt"}</p>
                    </div>
                </div>
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-emerald-500/15 p-3 text-emerald-300">
                            <FaReceipt />
                        </div>
                        <div>
                            <h2 className="text-2xl font-semibold">Payment Receipt</h2>
                            <p className="mt-1 text-sm text-slate-400">{receipt.receiptNo}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="rounded-full border border-white/10 px-3 py-1 text-sm text-slate-300 transition hover:bg-white/10">
                        Close
                    </button>
                </div>

                <div className="mt-6 space-y-3 rounded-3xl border border-white/10 bg-slate-900/80 p-5">
                    <ReceiptRow label="Student" value={receipt.studentName} />
                    <ReceiptRow label="Roll Number" value={receipt.rollNumber} />
                    <ReceiptRow label="Amount" value={formatCurrency(receipt.amount)} />
                    <ReceiptRow label="Paid At" value={formatDate(receipt.paidAt)} />
                    <ReceiptRow label="Payment ID" value={receipt.paymentId} />
                    <ReceiptRow label="Order ID" value={receipt.orderId} />
                    <ReceiptRow label="Status" value={receipt.status} />
                </div>

                <button
                    type="button"
                    onClick={onPrint}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                >
                    <FaReceipt />
                    Print Receipt
                </button>
            </div>
        </div>
    );
}

function ReceiptRow({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3 last:border-b-0 last:pb-0">
            <span className="text-sm text-slate-400">{label}</span>
            <span className="max-w-[65%] break-words text-right text-sm font-semibold text-white">{value || "-"}</span>
        </div>
    );
}

function EmptyState({ text }) {
    return (
        <div className="grid h-full place-items-center rounded-3xl border border-dashed border-white/10 bg-slate-950/60 text-sm text-slate-400">
            {text}
        </div>
    );
}

export default FeesManagement;
