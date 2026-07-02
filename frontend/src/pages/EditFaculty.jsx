import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import FacultyForm from "../components/FacultyForm";
import * as facultyService from "../services/facultyService";

function EditFaculty() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [facultyData, setFacultyData] = useState(null);

    useEffect(() => {
        fetchFaculty();
    }, [id]);

    const fetchFaculty = async () => {
        try {
            setLoading(true);
            const result = await facultyService.getFacultyById(id);
            setFacultyData(result.data);
        } catch (error) {
            alert(error.message || "Failed to fetch faculty");
            navigate("/faculty/management");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (formData) => {
        try {
            setSubmitting(true);
            await facultyService.updateFaculty(id, formData);
            alert("Faculty updated successfully!");
            navigate("/faculty/management");
        } catch (error) {
            alert(error.message || "Failed to update faculty");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-400"></div>
            </div>
        );
    }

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
                    <h1 className="text-4xl font-bold text-cyan-400">Edit Faculty</h1>
                    <p className="text-slate-400 mt-2">{facultyData?.fullName}</p>
                </div>

                <div className="bg-slate-900/80 backdrop-blur-xl p-8 rounded-2xl border border-slate-700">
                    {facultyData && (
                        <FacultyForm 
                            onSubmit={handleSubmit} 
                            loading={submitting}
                            initialData={facultyData}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

export default EditFaculty;
