import React from "react";
import { FaEdit, FaTrash, FaEye } from "react-icons/fa";

function FacultyTable({ faculty, loading, onEdit, onDelete, onView }) {
    if (loading) {
        return (
            <div className="flex justify-center items-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-400"></div>
            </div>
        );
    }

    if (!faculty || faculty.length === 0) {
        return (
            <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
                <p className="text-slate-400">No faculty members found</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-slate-700 bg-slate-800/50">
                        <th className="px-4 py-3 text-left font-semibold text-cyan-400">Employee ID</th>
                        <th className="px-4 py-3 text-left font-semibold text-cyan-400">Name</th>
                        <th className="px-4 py-3 text-left font-semibold text-cyan-400">Email</th>
                        <th className="px-4 py-3 text-left font-semibold text-cyan-400">Department</th>
                        <th className="px-4 py-3 text-left font-semibold text-cyan-400">Designation</th>
                        <th className="px-4 py-3 text-left font-semibold text-cyan-400">Subject</th>
                        <th className="px-4 py-3 text-left font-semibold text-cyan-400">Status</th>
                        <th className="px-4 py-3 text-center font-semibold text-cyan-400">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {faculty.map((fac) => (
                        <tr key={fac._id} className="border-b border-slate-700 hover:bg-slate-800/50 transition">
                            <td className="px-4 py-3 text-slate-300 font-mono text-xs">{fac.employeeId}</td>
                            <td className="px-4 py-3 text-slate-200 font-medium">{fac.fullName}</td>
                            <td className="px-4 py-3 text-slate-400 text-xs">{fac.email}</td>
                            <td className="px-4 py-3 text-slate-300">{fac.department}</td>
                            <td className="px-4 py-3 text-slate-300">{fac.designation}</td>
                            <td className="px-4 py-3 text-slate-300">{fac.subject}</td>
                            <td className="px-4 py-3">
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                    fac.status === "active"
                                        ? "bg-green-500/20 text-green-400"
                                        : "bg-red-500/20 text-red-400"
                                }`}>
                                    {fac.status}
                                </span>
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex justify-center gap-3">
                                    <button
                                        onClick={() => onView(fac._id)}
                                        className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition"
                                        title="View"
                                    >
                                        <FaEye size={16} />
                                    </button>
                                    <button
                                        onClick={() => onEdit(fac._id)}
                                        className="p-2 rounded-lg bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 transition"
                                        title="Edit"
                                    >
                                        <FaEdit size={16} />
                                    </button>
                                    <button
                                        onClick={() => {
                                            if (window.confirm(`Delete ${fac.fullName}?`)) {
                                                onDelete(fac._id);
                                            }
                                        }}
                                        className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
                                        title="Delete"
                                    >
                                        <FaTrash size={16} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default FacultyTable;
