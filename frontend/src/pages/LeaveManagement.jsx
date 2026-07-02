import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import leaveService from '../services/leaveService';
import { FaArrowLeft, FaCheck, FaTimes } from 'react-icons/fa';

export default function LeaveManagement() {
    const [leaves, setLeaves] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('my'); // my or pending
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    useEffect(() => {
        fetchLeaves();
    }, [tab]);

    const fetchLeaves = async () => {
        try {
            setLoading(true);
            if (tab === 'my') {
                const res = await leaveService.getMyLeaves(user.facultyId || user.id);
                setLeaves(res.data?.data || []);
            } else {
                const res = await leaveService.getPendingLeaves();
                setLeaves(res.data?.data || []);
            }
        } catch (err) {
            console.error('Error fetching leaves:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (leaveId) => {
        try {
            await leaveService.approveLeave(leaveId, user.id, 'Approved');
            fetchLeaves();
            alert('Leave approved!');
        } catch (err) {
            alert('Error approving leave: ' + err.response?.data?.message);
        }
    };

    const handleReject = async (leaveId) => {
        const remarks = prompt('Enter rejection remarks:');
        if (remarks) {
            try {
                await leaveService.rejectLeave(leaveId, user.id, remarks);
                fetchLeaves();
                alert('Leave rejected!');
            } catch (err) {
                alert('Error rejecting leave: ' + err.response?.data?.message);
            }
        }
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <button onClick={() => navigate(-1)} className="mr-4 text-blue-600">
                        <FaArrowLeft size={24} />
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800">Leave Management</h1>
                </div>
                {tab === 'my' && (
                    <button 
                        onClick={() => navigate('/apply-leave')}
                        className="bg-blue-600 text-white px-6 py-2 rounded-lg"
                    >
                        Apply for Leave
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="flex gap-4 mb-6">
                <button 
                    onClick={() => setTab('my')}
                    className={`px-6 py-2 rounded-lg font-medium ${tab === 'my' ? 'bg-blue-600 text-white' : 'bg-white text-gray-800'}`}
                >
                    My Leaves
                </button>
                {user.role && ['hod', 'principal', 'admin'].includes(user.role) && (
                    <button 
                        onClick={() => setTab('pending')}
                        className={`px-6 py-2 rounded-lg font-medium ${tab === 'pending' ? 'bg-blue-600 text-white' : 'bg-white text-gray-800'}`}
                    >
                        Pending Approvals
                    </button>
                )}
            </div>

            {/* Leaves Table */}
            <div className="bg-white rounded-lg shadow">
                <table className="w-full">
                    <thead className="bg-gray-100 border-b">
                        <tr>
                            <th className="px-6 py-3 text-left">Faculty Name</th>
                            <th className="px-6 py-3 text-left">Leave Type</th>
                            <th className="px-6 py-3 text-left">Start Date</th>
                            <th className="px-6 py-3 text-left">End Date</th>
                            <th className="px-6 py-3 text-left">Days</th>
                            <th className="px-6 py-3 text-left">Status</th>
                            {tab === 'pending' && <th className="px-6 py-3 text-left">Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="7" className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : leaves.length > 0 ? (
                            leaves.map(leave => (
                                <tr key={leave._id} className="border-b hover:bg-gray-50">
                                    <td className="px-6 py-4">{leave.faculty?.fullName || 'N/A'}</td>
                                    <td className="px-6 py-4">{leave.leaveType}</td>
                                    <td className="px-6 py-4">{new Date(leave.startDate).toLocaleDateString()}</td>
                                    <td className="px-6 py-4">{new Date(leave.endDate).toLocaleDateString()}</td>
                                    <td className="px-6 py-4">{leave.numberOfDays}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-3 py-1 rounded-full text-sm ${
                                            leave.status === 'approved' ? 'bg-green-100 text-green-800' :
                                            leave.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                            'bg-yellow-100 text-yellow-800'
                                        }`}>
                                            {leave.status}
                                        </span>
                                    </td>
                                    {tab === 'pending' && leave.status === 'pending' && (
                                        <td className="px-6 py-4 flex gap-2">
                                            <button 
                                                onClick={() => handleApprove(leave._id)}
                                                className="text-green-600 hover:text-green-800"
                                            >
                                                <FaCheck />
                                            </button>
                                            <button 
                                                onClick={() => handleReject(leave._id)}
                                                className="text-red-600 hover:text-red-800"
                                            >
                                                <FaTimes />
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="7" className="px-6 py-4 text-center text-gray-500">No leaves found</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
