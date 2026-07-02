import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaPlus, FaSearch } from "react-icons/fa";
import Navbar from "../components/Navbar";
import FacultyTable from "../components/FacultyTable";
import * as facultyService from "../services/facultyService";

function FacultyManagement() {
    const navigate = useNavigate();
    const [faculty, setFaculty] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState({ department: "", facultyRole: "" });
    const [pagination, setPagination] = useState({});

    useEffect(() => {
        fetchFaculty();
    }, [page, filters]);

    const fetchFaculty = async () => {
        try {
            setLoading(true);
            const result = await facultyService.getAllFaculty(page, 10, {
                ...filters,
                search: search || undefined
            });
            setFaculty(result.data);
            setPagination(result.pagination);
        } catch (error) {
            console.error("Error fetching faculty:", error);
            alert(error.message || "Failed to fetch faculty");
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchFaculty();
    };

    const handleDelete = async (id) => {
        try {
            await facultyService.deleteFaculty(id);
            alert("Faculty deleted successfully");
            fetchFaculty();
        } catch (error) {
            alert(error.message || "Failed to delete faculty");
        }
    };

    const handleEdit = (id) => {
        navigate(`/faculty/${id}/edit`);
    };

    const handleView = (id) => {
        navigate(`/faculty/${id}/view`);
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />
            
            <div className="max-w-7xl mx-auto px-6 py-10">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-4xl font-bold text-cyan-400 mb-2">Faculty Management</h1>
                        <p className="text-slate-400">Manage college faculty members</p>
                    </div>
                    <button
                        onClick={() => navigate("/faculty/add")}
                        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg font-semibold hover:shadow-lg hover:shadow-cyan-500/30 transition"
                    >
                        <FaPlus /> Add Faculty
                    </button>
                </div>

                {/* Filters & Search */}
                <div className="bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700 mb-8">
                    <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="md:col-span-2">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name, email, or employee ID..."
                                className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                            />
                        </div>
                        
                        <select
                            value={filters.department}
                            onChange={(e) => {
                                setFilters({ ...filters, department: e.target.value });
                                setPage(1);
                            }}
                            className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                        >
                            <option value="">All Departments</option>
                            <option value="Computer Science">Computer Science</option>
                            <option value="Electronics">Electronics</option>
                            <option value="Mechanical">Mechanical</option>
                            <option value="Civil">Civil</option>
                        </select>

                        <button
                            type="submit"
                            className="flex items-center justify-center gap-2 px-4 py-2 bg-cyan-500 rounded-lg font-semibold hover:bg-cyan-600 transition"
                        >
                            <FaSearch /> Search
                        </button>
                    </form>
                </div>

                {/* Faculty Table */}
                <div className="bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700 overflow-hidden">
                    <FacultyTable
                        faculty={faculty}
                        loading={loading}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onView={handleView}
                    />
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                    <div className="flex justify-center gap-2 mt-8">
                        <button
                            onClick={() => setPage(Math.max(1, page - 1))}
                            disabled={page === 1}
                            className="px-4 py-2 bg-slate-800 rounded-lg disabled:opacity-50"
                        >
                            Previous
                        </button>
                        <span className="px-4 py-2 text-slate-400">
                            Page {page} of {pagination.pages}
                        </span>
                        <button
                            onClick={() => setPage(Math.min(pagination.pages, page + 1))}
                            disabled={page === pagination.pages}
                            className="px-4 py-2 bg-slate-800 rounded-lg disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default FacultyManagement;
