import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import salaryService from '../services/salaryService';
import { FaArrowLeft, FaEye, FaDownload } from 'react-icons/fa';

export default function SalaryManagement() {
    const [salaries, setsalaries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [selectedSalary, setSelectedSalary] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchSalaries();
    }, [page]);

    const fetchSalaries = async () => {
        try {
            setLoading(true);
            const res = await salaryService.getAllSalaries(page, 10);
            setSalaries(res.data?.data || []);
        } catch (err) {
            console.error('Error fetching salaries:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsPaid = async (id) => {
        const bankId = prompt('Enter bank transfer ID:');
        if (bankId) {
            try {
                await salaryService.markAsPaid(id, bankId);
                fetchSalaries();
                alert('Marked as paid successfully!');
            } catch (err) {
                alert('Error: ' + err.response?.data?.message);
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
                    <h1 className="text-3xl font-bold text-gray-800">Salary Management</h1>
                </div>
                <button 
                    onClick={() => navigate('/add-salary')}
                    className="bg-blue-600 text-white px-6 py-2 rounded-lg"
                >
                    Add Salary Entry
                </button>
            </div>

            {/* Salaries Table */}
            <div className="bg-white rounded-lg shadow overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gray-100 border-b">
                        <tr>
                            <th className="px-6 py-3 text-left">Faculty Name</th>
                            <th className="px-6 py-3 text-left">Employee ID</th>
                            <th className="px-6 py-3 text-left">Basic Salary</th>
                            <th className="px-6 py-3 text-left">Net Salary</th>
                            <th className="px-6 py-3 text-left">Payment Date</th>
                            <th className="px-6 py-3 text-left">Status</th>
                            <th className="px-6 py-3 text-left">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="7" className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : salaries.length > 0 ? (
                            salaries.map(salary => (
                                <tr key={salary._id} className="border-b hover:bg-gray-50">
                                    <td className="px-6 py-4">{salary.faculty?.fullName || 'N/A'}</td>
                                    <td className="px-6 py-4">{salary.faculty?.employeeId}</td>
                                    <td className="px-6 py-4">₹{salary.basicSalary.toLocaleString()}</td>
                                    <td className="px-6 py-4 font-semibold">₹{salary.netSalary.toLocaleString()}</td>
                                    <td className="px-6 py-4">{new Date(salary.paymentDate).toLocaleDateString()}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-3 py-1 rounded-full text-sm ${
                                            salary.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' :
                                            salary.paymentStatus === 'processed' ? 'bg-blue-100 text-blue-800' :
                                            'bg-yellow-100 text-yellow-800'
                                        }`}>
                                            {salary.paymentStatus}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 flex gap-2">
                                        <button 
                                            onClick={() => setSelectedSalary(salary)}
                                            className="text-blue-600 hover:text-blue-800"
                                        >
                                            <FaEye />
                                        </button>
                                        {salary.paymentStatus === 'pending' && (
                                            <button 
                                                onClick={() => handleMarkAsPaid(salary._id)}
                                                className="text-green-600 hover:text-green-800"
                                            >
                                                Mark Paid
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="7" className="px-6 py-4 text-center text-gray-500">No salary records found</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Salary Details Modal */}
            {selectedSalary && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full">
                        <h2 className="text-2xl font-bold mb-4">Salary Details</h2>
                        <div className="space-y-2 text-sm">
                            <p><strong>Faculty:</strong> {selectedSalary.faculty?.fullName}</p>
                            <p><strong>Basic Salary:</strong> ₹{selectedSalary.basicSalary}</p>
                            <p><strong>HRA:</strong> ₹{selectedSalary.hra}</p>
                            <p><strong>Dearness:</strong> ₹{selectedSalary.dearness}</p>
                            <p><strong>Allowances:</strong> ₹{selectedSalary.allowances}</p>
                            <p><strong>Bonus:</strong> ₹{selectedSalary.bonus}</p>
                            <p><strong>Deductions:</strong> ₹{selectedSalary.deductions}</p>
                            <p><strong>Tax:</strong> ₹{selectedSalary.tax}</p>
                            <p className="border-t pt-2 font-bold"><strong>Net Salary:</strong> ₹{selectedSalary.netSalary}</p>
                        </div>
                        <button 
                            onClick={() => setSelectedSalary(null)}
                            className="mt-4 bg-gray-300 px-4 py-2 rounded-lg w-full"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
