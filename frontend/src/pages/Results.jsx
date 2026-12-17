import { useEffect, useState } from "react";
import api from "../api/axios";
import StudentPicker from "../components/StudentPicker";

function Results() {
    const [user] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    });
    const isAdmin = ["admin", "super_admin"].includes(user?.role);
    const [allocations, setAllocations] = useState([]);
    const [examinations, setExaminations] = useState([]);
    const [results, setResults] = useState([]);
    const [selectedExamId, setSelectedExamId] = useState("");
    const [studentId, setStudentId] = useState("");
    const [marks, setMarks] = useState("");
    const [examForm, setExamForm] = useState({ title: "", allocationId: "", examDate: "", maxMarks: "100" });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let active = true;
        const requests = [
            api.get("/results"),
            api.get("/examinations")
        ];
        if (isAdmin) {
            requests.push(api.get("/subjects/allocations/list"));
        }

        Promise.all(requests)
            .then(([resultsResponse, examinationsResponse, allocationsResponse]) => {
                if (!active) return;
                setResults(Array.isArray(resultsResponse.data) ? resultsResponse.data : []);
                setExaminations(examinationsResponse.data?.data || []);
                if (isAdmin) {
                    setAllocations(allocationsResponse?.data?.data || []);
                }
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || "Unable to load examination results.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [isAdmin]);

    const selectedExam = examinations.find((exam) => exam._id === selectedExamId);
    const examStudents = selectedExam?.allocation?.assignedStudents || [];
    const markableExaminations = examinations.filter((exam) => !exam.resultsPublished && exam.status !== "cancelled");

    const refreshResults = async () => {
        const response = await api.get("/results");
        setResults(Array.isArray(response.data) ? response.data : []);
    };

    const refreshExaminations = async () => {
        const response = await api.get("/examinations");
        setExaminations(response.data?.data || []);
    };

    const createExamination = async (event) => {
        event.preventDefault();
        try {
            setSubmitting(true);
            setError("");
            setMessage("");
            await api.post("/examinations", {
                ...examForm,
                maxMarks: Number(examForm.maxMarks)
            });
            setExamForm({ title: "", allocationId: "", examDate: "", maxMarks: "100" });
            await refreshExaminations();
            setMessage("Examination scheduled.");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to schedule the examination.");
        } finally {
            setSubmitting(false);
        }
    };

    const submitMarks = async (event) => {
        event.preventDefault();
        try {
            setSubmitting(true);
            setError("");
            setMessage("");
            await api.post("/results", { studentId, examId: selectedExamId, marks: Number(marks) });
            setStudentId("");
            setMarks("");
            await refreshResults();
            setMessage("Marks saved. Students will see them after an administrator publishes the results.");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to save these marks.");
        } finally {
            setSubmitting(false);
        }
    };

    const publishResults = async (examId) => {
        try {
            setSubmitting(true);
            setError("");
            setMessage("");
            await api.post(`/results/examinations/${examId}/publish`);
            await Promise.all([refreshResults(), refreshExaminations()]);
            setMessage("Examination results published.");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Unable to publish results.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen bg-slate-950 p-6 text-white md:p-10">
            <h1 className="mb-8 text-3xl font-bold text-cyan-400">Examinations and Results</h1>

            {error && <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-200">{error}</p>}
            {message && <p role="status" className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-200">{message}</p>}
            {loading ? (
                <p className="rounded-2xl bg-white/5 p-6 text-slate-300">Loading examinations and results...</p>
            ) : (
                <>
                    {isAdmin && (
                        <div className="mb-8 grid gap-6 xl:grid-cols-2">
                            <form onSubmit={createExamination} className="space-y-4 rounded-2xl bg-white/5 p-6">
                                <h2 className="text-xl font-semibold">Schedule an examination</h2>
                                <input
                                    value={examForm.title}
                                    onChange={(event) => setExamForm({ ...examForm, title: event.target.value })}
                                    placeholder="Examination title"
                                    className="w-full rounded-xl bg-slate-900 p-3"
                                    required
                                />
                                <select
                                    value={examForm.allocationId}
                                    onChange={(event) => setExamForm({ ...examForm, allocationId: event.target.value })}
                                    className="w-full rounded-xl bg-slate-900 p-3"
                                    required
                                >
                                    <option value="">Select an active class allocation</option>
                                    {allocations.map((allocation) => (
                                        <option key={allocation._id} value={allocation._id}>
                                            {(allocation.subject?.subjectName || allocation.subject?.subjectCode || "Subject")} - {allocation.department} Sem {allocation.semester}-{allocation.section} ({allocation.faculty?.fullName || "Faculty"})
                                        </option>
                                    ))}
                                </select>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <input
                                        type="date"
                                        value={examForm.examDate}
                                        onChange={(event) => setExamForm({ ...examForm, examDate: event.target.value })}
                                        className="w-full rounded-xl bg-slate-900 p-3"
                                        required
                                    />
                                    <input
                                        type="number"
                                        min="1"
                                        max="1000"
                                        step="0.01"
                                        value={examForm.maxMarks}
                                        onChange={(event) => setExamForm({ ...examForm, maxMarks: event.target.value })}
                                        placeholder="Maximum marks"
                                        className="w-full rounded-xl bg-slate-900 p-3"
                                        required
                                    />
                                </div>
                                <button disabled={submitting || !allocations.length} className="rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50">
                                    {submitting ? "Saving..." : "Schedule exam"}
                                </button>
                                {!allocations.length && <p className="text-sm text-slate-400">Create a subject allocation before scheduling an exam.</p>}
                            </form>

                            <form onSubmit={submitMarks} className="space-y-4 rounded-2xl bg-white/5 p-6">
                                <h2 className="text-xl font-semibold">Enter examination marks</h2>
                                <select
                                    value={selectedExamId}
                                    onChange={(event) => {
                                        setSelectedExamId(event.target.value);
                                        setStudentId("");
                                        setMarks("");
                                    }}
                                    className="w-full rounded-xl bg-slate-900 p-3"
                                    required
                                >
                                    <option value="">Select an unpublished examination</option>
                                    {markableExaminations.map((exam) => (
                                        <option key={exam._id} value={exam._id}>
                                            {exam.title} - {exam.subject?.subjectName || "Subject"} ({exam.department} Sem {exam.semester}-{exam.section})
                                        </option>
                                    ))}
                                </select>
                                <StudentPicker
                                    students={examStudents}
                                    value={studentId}
                                    onChange={setStudentId}
                                    placeholder="Choose a student enrolled in the selected class"
                                    required
                                    className="w-full"
                                />
                                <input
                                    type="number"
                                    min="0"
                                    max={selectedExam?.maxMarks || 100}
                                    step="0.01"
                                    value={marks}
                                    onChange={(event) => setMarks(event.target.value)}
                                    placeholder={`Marks out of ${selectedExam?.maxMarks || 100}`}
                                    className="w-full rounded-xl bg-slate-900 p-3"
                                    required
                                />
                                <button disabled={submitting || !selectedExam} className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50">
                                    {submitting ? "Saving..." : "Save marks"}
                                </button>
                            </form>
                        </div>
                    )}

                    <section className="mb-8 overflow-x-auto rounded-2xl bg-white/5 p-5">
                        <h2 className="mb-4 text-xl font-semibold">Scheduled examinations</h2>
                        {examinations.length ? (
                            <table className="w-full min-w-[700px] text-left">
                                <thead className="border-b border-white/10 text-slate-400">
                                    <tr>
                                        <th className="p-3">Exam</th>
                                        <th className="p-3">Subject / Class</th>
                                        <th className="p-3">Date</th>
                                        <th className="p-3">Maximum</th>
                                        <th className="p-3">Results</th>
                                        {isAdmin && <th className="p-3">Action</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {examinations.map((exam) => (
                                        <tr key={exam._id} className="border-b border-white/10">
                                            <td className="p-3">{exam.title}</td>
                                            <td className="p-3">{exam.subject?.subjectName || "Subject"} - {exam.department} Sem {exam.semester}-{exam.section}</td>
                                            <td className="p-3">{new Date(exam.examDate).toLocaleDateString()}</td>
                                            <td className="p-3">{exam.maxMarks}</td>
                                            <td className="p-3">{exam.resultsPublished ? "Published" : "Pending"}</td>
                                            {isAdmin && (
                                                <td className="p-3">
                                                    <button
                                                        onClick={() => publishResults(exam._id)}
                                                        disabled={submitting || exam.resultsPublished}
                                                        className="rounded-lg bg-cyan-500 px-3 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
                                                    >
                                                        Publish
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="text-slate-400">No examinations are scheduled for this account.</p>
                        )}
                    </section>

                    <section className="overflow-x-auto rounded-2xl bg-white/5 p-5">
                        <h2 className="mb-4 text-xl font-semibold">Results</h2>
                        {results.length ? (
                            <table className="w-full min-w-[760px] text-left">
                                <thead className="border-b border-white/10 text-slate-400">
                                    <tr>
                                        <th className="p-3">Student</th>
                                        <th className="p-3">Examination</th>
                                        <th className="p-3">Subject</th>
                                        <th className="p-3">Marks</th>
                                        <th className="p-3">Grade</th>
                                        <th className="p-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.map((result) => (
                                        <tr key={result._id} className="border-b border-white/10">
                                            <td className="p-3">
                                                {result.studentId?.name || result.studentName || "Student"}
                                                <span className="block text-sm text-slate-400">{result.studentId?.rollNumber || result.rollNumber || "-"}</span>
                                            </td>
                                            <td className="p-3">{result.examination?.title || "Legacy result"}</td>
                                            <td className="p-3">{result.subject}</td>
                                            <td className="p-3">{result.marks} / {result.maxMarks || 100} ({result.percentage ?? result.marks}%)</td>
                                            <td className="p-3 font-semibold">{result.grade}</td>
                                            <td className="p-3">{result.isPublished || !result.examination ? "Published" : "Pending publication"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="text-slate-400">No results are available.</p>
                        )}
                    </section>
                </>
            )}
        </main>
    );
}

export default Results;
