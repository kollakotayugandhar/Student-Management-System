import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import hodService from '../services/hodService';
import { FaArrowLeft, FaUsers, FaBook, FaClipboard, FaClock } from 'react-icons/fa';

export default function HODDashboard() {
    const [dashboardData, setDashboardData] = useState(null);
    const [faculty, setFaculty] = useState([]);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const dashRes = await hodService.getHODDashboard(user.facultyId || user.id);
            setDashboardData(dashRes.data?.data);

            const facultyRes = await hodService.getDepartmentFaculty(dashRes.data?.data?.department);
            setFaculty(facultyRes.data?.data || []);

            const studRes = await hodService.getDepartmentStudents(dashRes.data?.data?.department);
            setStudents(studRes.data?.data || []);
        } catch (err) {
            console.error('Error fetching HOD dashboard:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="p-6 text-center">Loading dashboard...</div>;
    }

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <button onClick={() => navigate(-1)} className="mr-4 text-blue-600">
                        <FaArrowLeft size={24} />
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">Department Dashboard</h1>
                        <p className="text-gray-600">{dashboardData?.department}</p>
                    </div>
                </div>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-600 text-sm">Total Faculty</p>
                            <p className="text-4xl font-bold text-blue-600">{dashboardData?.totalFaculty}</p>
                        </div>
                        <FaUsers className="text-4xl text-blue-200" />
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-600 text-sm">Total Students</p>
                            <p className="text-4xl font-bold text-green-600">{dashboardData?.totalStudents}</p>
                        </div>
                        <FaClipboard className="text-4xl text-green-200" />
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-600 text-sm">Active Subjects</p>
                            <p className="text-4xl font-bold text-purple-600">{dashboardData?.activeSubjects}</p>
                        </div>
                        <FaBook className="text-4xl text-purple-200" />
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-600 text-sm">Pending Leaves</p>
                            <p className="text-4xl font-bold text-orange-600">{dashboardData?.pendingLeaveRequests}</p>
                        </div>
                        <FaClock className="text-4xl text-orange-200" />
                    </div>
                </div>
            </div>

            {/* Faculty List */}
            <div className="bg-white rounded-lg shadow mb-6">
                <div className="p-6 border-b">
                    <h2 className="text-2xl font-bold">Department Faculty</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-100 border-b">
                            <tr>
                                <th className="px-6 py-3 text-left">Name</th>
                                <th className="px-6 py-3 text-left">Employee ID</th>
                                <th className="px-6 py-3 text-left">Designation</th>
                                <th className="px-6 py-3 text-left">Role</th>
                                <th className="px-6 py-3 text-left">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {faculty.length > 0 ? (
                                faculty.map(f => (
                                    <tr key={f._id} className="border-b hover:bg-gray-50">
                                        <td className="px-6 py-4">{f.fullName}</td>
                                        <td className="px-6 py-4">{f.employeeId}</td>
                                        <td className="px-6 py-4">{f.designation}</td>
                                        <td className="px-6 py-4">{f.facultyRole}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-sm ${
                                                f.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                            }`}>
                                                {f.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan="5" className="px-6 py-4 text-center text-gray-500">No faculty found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button 
                    onClick={() => navigate('/leave-management')}
                    className="bg-blue-600 text-white p-4 rounded-lg hover:bg-blue-700"
                >
                    Review Pending Leaves
                </button>
                <button 
                    onClick={() => navigate('/salary-management')}
                    className="bg-green-600 text-white p-4 rounded-lg hover:bg-green-700"
                >
                    Manage Salary
                </button>
            </div>
        </div>
    );
}
