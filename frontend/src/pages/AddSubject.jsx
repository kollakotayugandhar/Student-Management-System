import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import subjectService from '../services/subjectService';
import { FaArrowLeft } from 'react-icons/fa';

export default function AddSubject() {
    const [formData, setFormData] = useState({
        subjectName: '',
        subjectCode: '',
        credits: 3,
        department: '',
        semester: 1,
        description: ''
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
            await subjectService.createSubject(formData);
            alert('Subject created successfully!');
            navigate('/subjects');
        } catch (err) {
            alert('Error creating subject: ' + err.response?.data?.message);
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
                    <h1 className="text-3xl font-bold text-gray-800">Add New Subject</h1>
                </div>

                <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">Subject Name *</label>
                            <input 
                                type="text"
                                name="subjectName"
                                value={formData.subjectName}
                                onChange={handleChange}
                                required
                                className="w-full px-4 py-2 border rounded-lg"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Subject Code *</label>
                            <input 
                                type="text"
                                name="subjectCode"
                                value={formData.subjectCode}
                                onChange={handleChange}
                                required
                                className="w-full px-4 py-2 border rounded-lg"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Department *</label>
                            <select 
                                name="department"
                                value={formData.department}
                                onChange={handleChange}
                                required
                                className="w-full px-4 py-2 border rounded-lg"
                            >
                                <option value="">Select Department</option>
                                <option value="Computer Science">Computer Science</option>
                                <option value="MCA">MCA</option>
                                <option value="Electronics">Electronics</option>
                                <option value="Mechanical">Mechanical</option>
                                <option value="Civil">Civil</option>
                                <option value="Electrical">Electrical</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Semester *</label>
                            <select 
                                name="semester"
                                value={formData.semester}
                                onChange={handleChange}
                                className="w-full px-4 py-2 border rounded-lg"
                            >
                                {[1,2,3,4,5,6,7,8].map(sem => (
                                    <option key={sem} value={sem}>{sem}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Credits *</label>
                            <input 
                                type="number"
                                name="credits"
                                value={formData.credits}
                                onChange={handleChange}
                                min="1"
                                max="4"
                                required
                                className="w-full px-4 py-2 border rounded-lg"
                            />
                        </div>
                    </div>

                    <div className="mt-4">
                        <label className="block text-sm font-medium mb-2">Description</label>
                        <textarea 
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="4"
                            className="w-full px-4 py-2 border rounded-lg"
                        />
                    </div>

                    <div className="flex gap-4 mt-6">
                        <button 
                            type="submit"
                            disabled={loading}
                            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
                        >
                            {loading ? 'Creating...' : 'Create Subject'}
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
