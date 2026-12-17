import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import timetableService from '../services/timetableService';
import { FaArrowLeft } from 'react-icons/fa';

export default function TimetableManagement() {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const facultyId = user.facultyId;
    const [timetable, setTimetable] = useState([]);
    const [loading, setLoading] = useState(Boolean(facultyId));
    const [error, setError] = useState(facultyId ? "" : "Faculty profile is not linked to this account.");
    const navigate = useNavigate();

    useEffect(() => {
        if (!facultyId) return undefined;

        let active = true;
        timetableService.getFacultyTimetable(facultyId)
            .then((response) => {
                if (active) setTimetable(response.data?.data || []);
            })
            .catch((requestError) => {
                if (active) {
                    setError(
                        requestError.response?.data?.message ||
                        requestError.message ||
                        "Unable to load your timetable."
                    );
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [facultyId]);

    const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const sortedTimetable = [...timetable].sort((a, b) => {
        const dayDifference = daysOrder.indexOf(a.dayOfWeek) - daysOrder.indexOf(b.dayOfWeek);
        return dayDifference || a.startTime.localeCompare(b.startTime);
    });

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <button onClick={() => navigate(-1)} className="mr-4 text-blue-600">
                        <FaArrowLeft size={24} />
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800">My Timetable</h1>
                </div>
            </div>
            {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}

            {/* Weekly Timetable View */}
            <div className="bg-white rounded-lg shadow overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gray-100 border-b">
                        <tr>
                            <th className="px-6 py-3 text-left">Day</th>
                            <th className="px-6 py-3 text-left">Subject</th>
                            <th className="px-6 py-3 text-left">Time</th>
                            <th className="px-6 py-3 text-left">Department</th>
                            <th className="px-6 py-3 text-left">Semester</th>
                            <th className="px-6 py-3 text-left">Section</th>
                            <th className="px-6 py-3 text-left">Classroom</th>
                            <th className="px-6 py-3 text-left">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="8" className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : sortedTimetable.length > 0 ? (
                            sortedTimetable.map(slot => (
                                <tr key={slot._id} className="border-b hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium">{slot.dayOfWeek}</td>
                                    <td className="px-6 py-4">{slot.subject?.subjectName}</td>
                                    <td className="px-6 py-4">{slot.startTime} - {slot.endTime}</td>
                                    <td className="px-6 py-4">{slot.department}</td>
                                    <td className="px-6 py-4">Sem {slot.semester}</td>
                                    <td className="px-6 py-4">{slot.section}</td>
                                    <td className="px-6 py-4">{slot.classroom}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-3 py-1 rounded-full text-sm ${
                                            slot.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                        }`}>
                                            {slot.status}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="8" className="px-6 py-4 text-center text-gray-500">No classes scheduled</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-white p-4 rounded-lg shadow">
                    <div className="text-gray-600 text-sm">Total Classes</div>
                    <div className="text-3xl font-bold">{sortedTimetable.length}</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow">
                    <div className="text-gray-600 text-sm">Working Days</div>
                    <div className="text-3xl font-bold">{new Set(sortedTimetable.map(s => s.dayOfWeek)).size}</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow">
                    <div className="text-gray-600 text-sm">Departments</div>
                    <div className="text-3xl font-bold">{new Set(sortedTimetable.map(s => s.department)).size}</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow">
                    <div className="text-gray-600 text-sm">Active</div>
                    <div className="text-3xl font-bold text-green-600">{sortedTimetable.filter(s => s.status === 'active').length}</div>
                </div>
            </div>
        </div>
    );
}
