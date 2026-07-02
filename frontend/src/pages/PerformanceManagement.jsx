import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import performanceService from '../services/performanceService';
import { FaArrowLeft, FaTrophy } from 'react-icons/fa';

export default function PerformanceManagement() {
    const [performance, setPerformance] = useState([]);
    const [loading, setLoading] = useState(true);
    const [academicYear, setAcademicYear] = useState(new Date().getFullYear().toString());
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    useEffect(() => {
        fetchPerformance();
    }, [academicYear]);

    const fetchPerformance = async () => {
        try {
            setLoading(true);
            if (user.role && ['admin', 'hod', 'principal'].includes(user.role)) {
                const res = await performanceService.getPerformanceByYear(academicYear);
                setPerformance(res.data?.data || []);
            } else {
                const res = await performanceService.getFacultyPerformance(user.facultyId || user.id);
                setPerformance(res.data?.data || []);
            }
        } catch (err) {
            console.error('Error fetching performance:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <button onClick={() => navigate(-1)} className="mr-4 text-blue-600">
                        <FaArrowLeft size={24} />
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800">Performance Management</h1>
                </div>
            </div>

            {/* Filters */}
            <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Academic Year</label>
                <select 
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="px-4 py-2 border rounded-lg"
                >
                    <option value="2024">2024</option>
                    <option value="2023">2023</option>
                    <option value="2022">2022</option>
                </select>
            </div>

            {/* Performance Table */}
            <div className="bg-white rounded-lg shadow overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gray-100 border-b">
                        <tr>
                            <th className="px-6 py-3 text-left">Faculty Name</th>
                            <th className="px-6 py-3 text-left">Classes Delivered</th>
                            <th className="px-6 py-3 text-left">Assignments Evaluated</th>
                            <th className="px-6 py-3 text-left">Student Feedback</th>
                            <th className="px-6 py-3 text-left">Overall Rating</th>
                            <th className="px-6 py-3 text-left">Remarks</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="6" className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : performance.length > 0 ? (
                            performance.map(perf => (
                                <tr key={perf._id} className="border-b hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium">{perf.faculty?.fullName}</td>
                                    <td className="px-6 py-4">{perf.classesDelivered}/{perf.classesScheduled}</td>
                                    <td className="px-6 py-4">{perf.assignmentsEvaluated}/{perf.assignmentsGiven}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center">
                                            <span className="text-yellow-500">★</span>
                                            <span className="ml-1">{perf.studentFeedbackRating}/5</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center">
                                            {perf.overallRating >= 4.5 && <FaTrophy className="text-yellow-500 mr-1" />}
                                            <span className="font-bold">{perf.overallRating}/5</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm">{perf.remarks || '-'}</td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500">No performance records found</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
