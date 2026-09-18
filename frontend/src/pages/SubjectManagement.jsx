import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import subjectService from '../services/subjectService';
import { FaArrowLeft, FaPlus, FaEdit, FaTrash } from 'react-icons/fa';

export default function SubjectManagement() {
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        fetchSubjects();
    }, [page, filter]);

    const fetchSubjects = async () => {
        try {
            setLoading(true);
            const res = await subjectService.getAllSubjects(page, 10, {
                department: filter || undefined
            });
            setSubjects(res.data?.data || []);
        } catch (err) {
            console.error('Error fetching subjects:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this subject?')) {
            try {
                await subjectService.deleteSubject(id);
                fetchSubjects();
            } catch (err) {
                console.error('Error deleting subject:', err);
            }
        }
    };

    const departments = ["Computer Science", "MCA", "Electronics", "Mechanical", "Civil", "Electrical"];
    const filteredSubjects = subjects.filter(s => 
        s.subjectName?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <button onClick={() => navigate(-1)} className="mr-4 text-blue-600">
                        <FaArrowLeft size={24} />
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800">Subject Management</h1>
                </div>
                <button 
                    onClick={() => navigate('/add-subject')}
                    className="bg-blue-600 text-white px-6 py-2 rounded-lg flex items-center gap-2"
                >
                    <FaPlus /> Add Subject
                </button>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                    <input 
                        type="text"
                        placeholder="Search by subject name..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full px-4 py-2 border rounded-lg"
                    />
                </div>
                <div>
                    <select 
                        value={filter}
                        onChange={(e) => { setFilter(e.target.value); setPage(1); }}
                        className="w-full px-4 py-2 border rounded-lg"
                    >
                        <option value="">All Departments</option>
                        {departments.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Subjects Table */}
            <div className="bg-white rounded-lg shadow">
                <table className="w-full">
                    <thead className="bg-gray-100 border-b">
                        <tr>
                            <th className="px-6 py-3 text-left">Subject Name</th>
                            <th className="px-6 py-3 text-left">Code</th>
                            <th className="px-6 py-3 text-left">Department</th>
                            <th className="px-6 py-3 text-left">Semester</th>
                            <th className="px-6 py-3 text-left">Credits</th>
                            <th className="px-6 py-3 text-left">Status</th>
                            <th className="px-6 py-3 text-left">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="7" className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : filteredSubjects.length > 0 ? (
                            filteredSubjects.map(subject => (
                                <tr key={subject._id} className="border-b hover:bg-gray-50">
                                    <td className="px-6 py-4">{subject.subjectName}</td>
                                    <td className="px-6 py-4 font-mono">{subject.subjectCode}</td>
                                    <td className="px-6 py-4">{subject.department}</td>
                                    <td className="px-6 py-4">{subject.semester}</td>
                                    <td className="px-6 py-4">{subject.credits}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-3 py-1 rounded-full text-sm ${
                                            subject.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                        }`}>
                                            {subject.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 flex gap-2">
                                        <button 
                                            onClick={() => navigate(`/edit-subject/${subject._id}`)}
                                            className="text-blue-600 hover:text-blue-800"
                                        >
                                            <FaEdit />
                                        </button>
                                        <button 
                                            onClick={() => handleDelete(subject._id)}
                                            className="text-red-600 hover:text-red-800"
                                        >
                                            <FaTrash />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="7" className="px-6 py-4 text-center text-gray-500">No subjects found</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
