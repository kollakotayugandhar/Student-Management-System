import React, { useState } from "react";

function FacultyForm({ onSubmit, loading, initialData = null }) {
    const [formData, setFormData] = useState(
        initialData || {
            fullName: "",
            email: "",
            password: "",
            phone: "",
            gender: "Male",
            dateOfBirth: "",
            employeeId: "",
            department: "",
            designation: "",
            subject: "",
            qualification: "",
            experience: 0,
            joiningDate: "",
            aadhaarNumber: "",
            panNumber: "",
            facultyRole: "faculty",
            languageSpecialization: null,
            address: {
                street: "",
                city: "",
                state: "",
                zipCode: "",
                country: "India"
            },
            bankDetails: {
                bankName: "",
                accountNumber: "",
                ifscCode: "",
                accountHolderName: ""
            }
        }
    );

    const [errors, setErrors] = useState({});
    const [activeTab, setActiveTab] = useState("personal");

    const handleChange = (e) => {
        const { name, value } = e.target;
        
        if (name.startsWith("address.")) {
            const field = name.split(".")[1];
            setFormData(prev => ({
                ...prev,
                address: { ...prev.address, [field]: value }
            }));
        } else if (name.startsWith("bankDetails.")) {
            const field = name.split(".")[1];
            setFormData(prev => ({
                ...prev,
                bankDetails: { ...prev.bankDetails, [field]: value }
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
        
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});
        await onSubmit(formData);
    };

    const tabs = {
        personal: (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Full Name *</label>
                    <input
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        className={`w-full px-4 py-2 rounded-lg bg-slate-800 border ${errors.fullName ? 'border-red-500' : 'border-slate-700'} text-white placeholder-slate-500`}
                        placeholder="John Doe"
                        required
                    />
                    {errors.fullName && <p className="text-red-400 text-xs mt-1">{errors.fullName}</p>}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Email *</label>
                    <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className={`w-full px-4 py-2 rounded-lg bg-slate-800 border ${errors.email ? 'border-red-500' : 'border-slate-700'} text-white placeholder-slate-500`}
                        placeholder="john@college.edu"
                        required
                        disabled={!!initialData}
                    />
                    {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
                </div>

                {!initialData && (
                    <div>
                        <label className="block text-sm font-semibold text-slate-300 mb-2">Password *</label>
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            className={`w-full px-4 py-2 rounded-lg bg-slate-800 border ${errors.password ? 'border-red-500' : 'border-slate-700'} text-white placeholder-slate-500`}
                            placeholder="••••••"
                            required
                        />
                        {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
                    </div>
                )}

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Phone *</label>
                    <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        className={`w-full px-4 py-2 rounded-lg bg-slate-800 border ${errors.phone ? 'border-red-500' : 'border-slate-700'} text-white placeholder-slate-500`}
                        placeholder="9876543210"
                        required
                    />
                    {errors.phone && <p className="text-red-400 text-xs mt-1">{errors.phone}</p>}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Gender *</label>
                    <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                    >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Date of Birth *</label>
                    <input
                        type="date"
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                        required
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Address</label>
                    <input
                        type="text"
                        name="address.street"
                        value={formData.address.street}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 mb-2"
                        placeholder="Street Address"
                    />
                    <div className="grid grid-cols-3 gap-2">
                        <input
                            type="text"
                            name="address.city"
                            value={formData.address.city}
                            onChange={handleChange}
                            className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                            placeholder="City"
                        />
                        <input
                            type="text"
                            name="address.state"
                            value={formData.address.state}
                            onChange={handleChange}
                            className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                            placeholder="State"
                        />
                        <input
                            type="text"
                            name="address.zipCode"
                            value={formData.address.zipCode}
                            onChange={handleChange}
                            className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                            placeholder="ZIP Code"
                        />
                    </div>
                </div>
            </div>
        ),
        professional: (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Employee ID *</label>
                    <input
                        type="text"
                        name="employeeId"
                        value={formData.employeeId}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                        placeholder="FACULTY001"
                        required
                        disabled={!!initialData}
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Department *</label>
                    <input
                        type="text"
                        name="department"
                        value={formData.department}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                        placeholder="Computer Science"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Designation *</label>
                    <input
                        type="text"
                        name="designation"
                        value={formData.designation}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                        placeholder="Assistant Professor"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Subject *</label>
                    <input
                        type="text"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                        placeholder="Data Structures"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Qualification *</label>
                    <input
                        type="text"
                        name="qualification"
                        value={formData.qualification}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                        placeholder="M.Tech, B.Tech"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Experience (years) *</label>
                    <input
                        type="number"
                        name="experience"
                        value={formData.experience}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                        min="0"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Joining Date *</label>
                    <input
                        type="date"
                        name="joiningDate"
                        value={formData.joiningDate}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Faculty Role *</label>
                    <select
                        name="facultyRole"
                        value={formData.facultyRole}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                    >
                        <option value="faculty">Faculty</option>
                        <option value="hod">HOD</option>
                        <option value="language_teacher">Language Teacher</option>
                        <option value="lab_assistant">Lab Assistant</option>
                        <option value="principal">Principal</option>
                    </select>
                </div>

                {formData.facultyRole === "language_teacher" && (
                    <div>
                        <label className="block text-sm font-semibold text-slate-300 mb-2">Language Specialization</label>
                        <select
                            name="languageSpecialization"
                            value={formData.languageSpecialization || ""}
                            onChange={handleChange}
                            className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                        >
                            <option value="">Select Language</option>
                            <option value="English">English</option>
                            <option value="Telugu">Telugu</option>
                            <option value="Hindi">Hindi</option>
                            <option value="Sanskrit">Sanskrit</option>
                            <option value="French">French</option>
                        </select>
                    </div>
                )}
            </div>
        ),
        identity: (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Aadhaar Number</label>
                    <input
                        type="text"
                        name="aadhaarNumber"
                        value={formData.aadhaarNumber}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                        placeholder="123456789012"
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">PAN Number</label>
                    <input
                        type="text"
                        name="panNumber"
                        value={formData.panNumber}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                        placeholder="ABCDE1234F"
                    />
                </div>

                <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Bank Details</label>
                    <input
                        type="text"
                        name="bankDetails.bankName"
                        value={formData.bankDetails.bankName}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 mb-2"
                        placeholder="Bank Name"
                    />
                    <input
                        type="text"
                        name="bankDetails.accountNumber"
                        value={formData.bankDetails.accountNumber}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 mb-2"
                        placeholder="Account Number"
                    />
                    <input
                        type="text"
                        name="bankDetails.ifscCode"
                        value={formData.bankDetails.ifscCode}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 mb-2"
                        placeholder="IFSC Code"
                    />
                    <input
                        type="text"
                        name="bankDetails.accountHolderName"
                        value={formData.bankDetails.accountHolderName}
                        onChange={handleChange}
                        className="w-full px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500"
                        placeholder="Account Holder Name"
                    />
                </div>
            </div>
        )
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Tab Navigation */}
            <div className="flex gap-2 border-b border-slate-700">
                {["personal", "professional", "identity"].map(tab => (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`px-4 py-2 font-semibold capitalize transition ${
                            activeTab === tab
                                ? "border-b-2 border-cyan-400 text-cyan-400"
                                : "text-slate-400 hover:text-slate-300"
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="bg-slate-800/50 p-6 rounded-lg">
                {tabs[activeTab]}
            </div>

            {/* Submit Button */}
            <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-cyan-500/30 disabled:opacity-50 transition"
            >
                {loading ? "Saving..." : initialData ? "Update Faculty" : "Create Faculty"}
            </button>
        </form>
    );
}

export default FacultyForm;
