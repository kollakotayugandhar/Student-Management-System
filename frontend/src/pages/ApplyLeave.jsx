import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import leaveService from '../services/leaveService';
import { FaArrowLeft } from 'react-icons/fa';

export default function ApplyLeave() {
    const [user] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            return null;
        }
    });
    const [formData, setFormData] = useState({
        facultyId: user?.facultyId || '',
        leaveType: 'casual',
        startDate: '',
        endDate: '',
        reason: ''
    });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            await leaveService.applyLeave(formData);
            alert('Leave request submitted successfully!');
            navigate(user?.role === 'student' ? '/student-portal' : '/leave-management');
        } catch (err) {
            alert('Error applying leave: ' + err.response?.data?.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-2xl mx-auto">
                <div className="flex items-center mb-6">
                    <button onClick={() => navigate(-1)} className="mr-4 text-blue-600">
                        <FaArrowLeft size={24} />
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800">Apply for Leave</h1>
                </div>

                <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
                    <div className="grid grid-cols-1 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">Leave Type *</label>
                            <select 
                                name="leaveType"
                                value={formData.leaveType}
                                onChange={handleChange}
                                className="w-full px-4 py-2 border rounded-lg"
                            >
                                <option value="sick">Sick Leave</option>
                                <option value="casual">Casual Leave</option>
                                <option value="earned">Earned Leave</option>
                                <option value="maternity">Maternity Leave</option>
                                <option value="paternity">Paternity Leave</option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Start Date *</label>
                                <input 
                                    type="date"
                                    name="startDate"
                                    value={formData.startDate}
                                    onChange={handleChange}
                                    required
                                    className="w-full px-4 py-2 border rounded-lg"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">End Date *</label>
                                <input 
                                    type="date"
                                    name="endDate"
                                    value={formData.endDate}
                                    onChange={handleChange}
                                    required
                                    className="w-full px-4 py-2 border rounded-lg"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Reason *</label>
                            <textarea 
                                name="reason"
                                value={formData.reason}
                                onChange={handleChange}
                                rows="4"
                                required
                                className="w-full px-4 py-2 border rounded-lg"
                                placeholder="Enter reason for leave..."
                            />
                        </div>
                    </div>

                    <div className="flex gap-4 mt-6">
                        <button 
                            type="submit"
                            disabled={loading}
                            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
                        >
                            {loading ? 'Submitting...' : 'Submit Request'}
                        </button>
                        <button 
                            type="button"
                            onClick={() => navigate(-1)}
                            className="bg-gray-300 text-gray-800 px-6 py-2 rounded-lg hover:bg-gray-400"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
