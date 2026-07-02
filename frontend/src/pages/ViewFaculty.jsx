import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaArrowLeft, FaEdit } from "react-icons/fa";
import Navbar from "../components/Navbar";
import * as facultyService from "../services/facultyService";

function ViewFaculty() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [loading, setLoading] = useState(true);
    const [faculty, setFaculty] = useState(null);

    useEffect(() => {
        fetchFaculty();
    }, [id]);

    const fetchFaculty = async () => {
        try {
            setLoading(true);
            const result = await facultyService.getFacultyById(id);
            setFaculty(result.data);
        } catch (error) {
            alert(error.message || "Failed to fetch faculty");
            navigate("/faculty/management");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-400"></div>
            </div>
        );
    }

    if (!faculty) {
        return (
            <div className="min-h-screen bg-slate-950 text-white">
                <Navbar />
                <div className="max-w-4xl mx-auto px-6 py-10">
                    <p className="text-slate-400">Faculty not found</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />
            
            <div className="max-w-4xl mx-auto px-6 py-10">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate("/faculty/management")}
                            className="p-2 hover:bg-slate-800 rounded-lg transition"
                        >
                            <FaArrowLeft size={24} />
                        </button>
                        <div>
                            <h1 className="text-4xl font-bold text-cyan-400">{faculty.fullName}</h1>
                            <p className="text-slate-400">{faculty.designation} - {faculty.department}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate(`/faculty/${id}/edit`)}
                        className="flex items-center gap-2 px-6 py-3 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition"
                    >
                        <FaEdit /> Edit
                    </button>
                </div>

                {/* Status Badge */}
                <div className="mb-8">
                    <span className={`px-4 py-2 rounded-full font-semibold ${
                        faculty.status === "active"
                            ? "bg-green-500/20 text-green-400"
                            : "bg-red-500/20 text-red-400"
                    }`}>
                        {faculty.status.toUpperCase()}
                    </span>
                </div>

                {/* Personal Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <section className="bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700">
                        <h2 className="text-xl font-bold text-cyan-400 mb-4">Personal Information</h2>
                        <div className="space-y-3">
                            <div>
                                <label className="text-slate-400 text-sm">Email</label>
                                <p className="text-white">{faculty.email}</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Phone</label>
                                <p className="text-white">{faculty.phone}</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Gender</label>
                                <p className="text-white">{faculty.gender}</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Date of Birth</label>
                                <p className="text-white">{new Date(faculty.dateOfBirth).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </section>

                    {/* Professional Information */}
                    <section className="bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700">
                        <h2 className="text-xl font-bold text-cyan-400 mb-4">Professional Information</h2>
                        <div className="space-y-3">
                            <div>
                                <label className="text-slate-400 text-sm">Employee ID</label>
                                <p className="text-white font-mono">{faculty.employeeId}</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Department</label>
                                <p className="text-white">{faculty.department}</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Designation</label>
                                <p className="text-white">{faculty.designation}</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Subject</label>
                                <p className="text-white">{faculty.subject}</p>
                            </div>
                        </div>
                    </section>

                    {/* Academic Information */}
                    <section className="bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700">
                        <h2 className="text-xl font-bold text-cyan-400 mb-4">Academic Information</h2>
                        <div className="space-y-3">
                            <div>
                                <label className="text-slate-400 text-sm">Qualification</label>
                                <p className="text-white">{faculty.qualification}</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Experience</label>
                                <p className="text-white">{faculty.experience} years</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Joining Date</label>
                                <p className="text-white">{new Date(faculty.joiningDate).toLocaleDateString()}</p>
                            </div>
                            <div>
                                <label className="text-slate-400 text-sm">Faculty Role</label>
                                <p className="text-white capitalize">{faculty.facultyRole.replace("_", " ")}</p>
                            </div>
                        </div>
                    </section>

                    {/* Identity Information */}
                    <section className="bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700">
                        <h2 className="text-xl font-bold text-cyan-400 mb-4">Identity Information</h2>
                        <div className="space-y-3">
                            {faculty.aadhaarNumber && (
                                <div>
                                    <label className="text-slate-400 text-sm">Aadhaar Number</label>
                                    <p className="text-white font-mono">****{faculty.aadhaarNumber.slice(-4)}</p>
                                </div>
                            )}
                            {faculty.panNumber && (
                                <div>
                                    <label className="text-slate-400 text-sm">PAN Number</label>
                                    <p className="text-white font-mono">{faculty.panNumber}</p>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Address */}
                    {(faculty.address?.street || faculty.address?.city) && (
                        <section className="bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700">
                            <h2 className="text-xl font-bold text-cyan-400 mb-4">Address</h2>
                            <div className="space-y-2 text-slate-300">
                                {faculty.address.street && <p>{faculty.address.street}</p>}
                                {(faculty.address.city || faculty.address.state) && (
                                    <p>
                                        {faculty.address.city} {faculty.address.state}
                                    </p>
                                )}
                                {faculty.address.zipCode && <p>{faculty.address.zipCode}</p>}
                                {faculty.address.country && <p>{faculty.address.country}</p>}
                            </div>
                        </section>
                    )}

                    {/* Bank Details */}
                    {(faculty.bankDetails?.bankName || faculty.bankDetails?.accountNumber) && (
                        <section className="bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700">
                            <h2 className="text-xl font-bold text-cyan-400 mb-4">Bank Details</h2>
                            <div className="space-y-3">
                                {faculty.bankDetails.bankName && (
                                    <div>
                                        <label className="text-slate-400 text-sm">Bank Name</label>
                                        <p className="text-white">{faculty.bankDetails.bankName}</p>
                                    </div>
                                )}
                                {faculty.bankDetails.accountHolderName && (
                                    <div>
                                        <label className="text-slate-400 text-sm">Account Holder</label>
                                        <p className="text-white">{faculty.bankDetails.accountHolderName}</p>
                                    </div>
                                )}
                                {faculty.bankDetails.ifscCode && (
                                    <div>
                                        <label className="text-slate-400 text-sm">IFSC Code</label>
                                        <p className="text-white font-mono">{faculty.bankDetails.ifscCode}</p>
                                    </div>
                                )}
                            </div>
                        </section>
                    )}
                </div>

                {/* System Information */}
                <section className="mt-8 bg-slate-900/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700">
                    <h2 className="text-xl font-bold text-cyan-400 mb-4">System Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                            <label className="text-slate-400">Created At</label>
                            <p className="text-white">{new Date(faculty.createdAt).toLocaleString()}</p>
                        </div>
                        <div>
                            <label className="text-slate-400">Updated At</label>
                            <p className="text-white">{new Date(faculty.updatedAt).toLocaleString()}</p>
                        </div>
                        <div>
                            <label className="text-slate-400">Online Status</label>
                            <p className={faculty.isOnline ? "text-green-400" : "text-slate-400"}>
                                {faculty.isOnline ? "Online" : "Offline"}
                            </p>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default ViewFaculty;
