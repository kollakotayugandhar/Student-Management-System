import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import FacultyForm from "../components/FacultyForm";
import * as facultyService from "../services/facultyService";

function AddFaculty() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (formData) => {
        try {
            setLoading(true);
            const result = await facultyService.createFaculty(formData);
            alert("Faculty created successfully!");
            navigate("/faculty/management");
        } catch (error) {
            alert(error.message || "Failed to create faculty");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />
            
            <div className="max-w-4xl mx-auto px-6 py-10">
                <div className="mb-8">
                    <button
                        onClick={() => navigate("/faculty/management")}
                        className="text-cyan-400 hover:text-cyan-300 mb-4"
                    >
                        ← Back to Faculty Management
                    </button>
                    <h1 className="text-4xl font-bold text-cyan-400">Add New Faculty</h1>
                    <p className="text-slate-400 mt-2">Create a new faculty member account</p>
                </div>

                <div className="bg-slate-900/80 backdrop-blur-xl p-8 rounded-2xl border border-slate-700">
                    <FacultyForm onSubmit={handleSubmit} loading={loading} />
                </div>
            </div>
        </div>
    );
}

export default AddFaculty;
