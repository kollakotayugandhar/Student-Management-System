import { useEffect, useState } from "react";
import timetableService from "../services/timetableService";

const FACULTY_ROLES = ["faculty", "language_teacher", "lab_assistant", "hod", "principal"];

function Timetable() {
    const [timetable, setTimetable] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        const loadTimetable = async () => {
            try {
                const user = JSON.parse(localStorage.getItem("user") || "{}");
                let response;
                if (user.role === "student") {
                    response = await timetableService.getMyStudentTimetable();
                } else if (FACULTY_ROLES.includes(user.role) && user.facultyId) {
                    response = await timetableService.getFacultyTimetable(user.facultyId);
                } else {
                    throw new Error("A student or faculty account is required to view a personal timetable.");
                }
                if (active) setTimetable(response.data?.data || []);
            } catch (requestError) {
                if (active) {
                    setError(
                        requestError.response?.data?.message ||
                        requestError.message ||
                        "Unable to load the timetable."
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadTimetable();
        return () => {
            active = false;
        };
    }, []);

    const daysOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const sortedTimetable = [...timetable].sort((a, b) => {
        const dayDifference = daysOrder.indexOf(a.dayOfWeek) - daysOrder.indexOf(b.dayOfWeek);
        return dayDifference || a.startTime.localeCompare(b.startTime);
    });

    return (
        <main className="min-h-screen bg-slate-950 p-6 text-white md:p-10">
            <h1 className="mb-8 text-3xl font-bold text-cyan-400">Class Timetable</h1>
            <div className="overflow-x-auto rounded-2xl bg-white/10">
                <table className="w-full min-w-[720px] text-left">
                    <thead className="bg-cyan-500 text-slate-950">
                        <tr>
                            <th className="p-4">Day</th>
                            <th className="p-4">Subject</th>
                            <th className="p-4">Time</th>
                            <th className="p-4">Faculty</th>
                            <th className="p-4">Classroom</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="5" className="p-6 text-center">Loading timetable...</td></tr>
                        ) : error ? (
                            <tr><td colSpan="5" role="alert" className="p-6 text-center text-red-300">{error}</td></tr>
                        ) : sortedTimetable.length ? (
                            sortedTimetable.map((slot) => (
                                <tr key={slot._id} className="border-b border-white/10">
                                    <td className="p-4">{slot.dayOfWeek}</td>
                                    <td className="p-4">{slot.subject?.subjectName || "Subject unavailable"}</td>
                                    <td className="p-4">{slot.startTime} - {slot.endTime}</td>
                                    <td className="p-4">{slot.faculty?.fullName || "Faculty unavailable"}</td>
                                    <td className="p-4">{slot.classroom}</td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="5" className="p-6 text-center text-slate-300">No classes are scheduled for your account.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </main>
    );
}

export default Timetable;
