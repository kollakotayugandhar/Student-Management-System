import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import subjectService from '../services/subjectService';
import facultyService from '../services/facultyService';
import { FaArrowLeft, FaPlus, FaEdit, FaTrash } from 'react-icons/fa';

export default function SubjectManagement() {
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("");
    const [selectedSubjectId, setSelectedSubjectId] = useState("");
    const [allocationFacultyId, setAllocationFacultyId] = useState("");
    const [section, setSection] = useState("A");
    const [academicYear, setAcademicYear] = useState(() => {
        const year = new Date().getFullYear();
        const startYear = new Date().getMonth() >= 5 ? year : year - 1;
        return `${startYear}-${startYear + 1}`;
    });
    const [faculty, setFaculty] = useState([]);
    const [allocations, setAllocations] = useState([]);
    const [allocationLoading, setAllocationLoading] = useState(false);
    const [allocationSubmitting, setAllocationSubmitting] = useState(false);
    const [allocationMessage, setAllocationMessage] = useState("");
    const [allocationError, setAllocationError] = useState("");
    const navigate = useNavigate();

    const selectedSubject = subjects.find((subject) => subject._id === selectedSubjectId);

    useEffect(() => {
        let active = true;
        subjectService.getAllSubjects(page, 10, { department: filter || undefined })
            .then((response) => {
                if (active) setSubjects(response.data?.data || []);
            })
            .catch((err) => {
                if (active) console.error('Error fetching subjects:', err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [filter, page]);

    useEffect(() => {
        if (!selectedSubject) return undefined;

        let active = true;
        Promise.all([
            facultyService.getFacultyByDepartment(selectedSubject.department),
            subjectService.getAllocationsByDepartment(selectedSubject.department)
        ])
            .then(([facultyResult, allocationResult]) => {
                if (!active) return;
                setFaculty((facultyResult.data || []).filter((item) => item.status === "active"));
                setAllocations(allocationResult.data?.data || []);
            })
            .catch((err) => {
                if (!active) return;
                setAllocationError(err.message || "Unable to load faculty and class allocations.");
            })
            .finally(() => {
                if (active) setAllocationLoading(false);
            });

        return () => {
            active = false;
        };
    }, [selectedSubject]);

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this subject?')) {
            try {
                await subjectService.deleteSubject(id);
                setLoading(true);
                const response = await subjectService.getAllSubjects(page, 10, { department: filter || undefined });
                setSubjects(response.data?.data || []);
            } catch (err) {
                console.error('Error deleting subject:', err);
            } finally {
                setLoading(false);
            }
        }
    };

    const handleAllocateFaculty = async (event) => {
        event.preventDefault();
        if (!selectedSubject || !allocationFacultyId || !academicYear.trim()) {
            setAllocationError("Choose a subject, active faculty member, and academic year.");
            return;
        }

        try {
            setAllocationSubmitting(true);
            setAllocationError("");
            setAllocationMessage("");
            await subjectService.assignSubjectToClass({
                subjectId: selectedSubject._id,
                facultyId: allocationFacultyId,
                department: selectedSubject.department,
                semester: selectedSubject.semester,
                section: section.trim().toUpperCase() || "A",
                academicYear: academicYear.trim()
            });
            const response = await subjectService.getAllocationsByDepartment(selectedSubject.department);
            setAllocations(response.data?.data || []);
            setAllocationMessage("Faculty assigned to the class. Active matching students were enrolled automatically.");
        } catch (err) {
            setAllocationError(err.response?.data?.message || err.message || "Unable to create the faculty allocation.");
        } finally {
            setAllocationSubmitting(false);
        }
    };

    const departments = [...new Set(subjects.map((subject) => subject.department).filter(Boolean))];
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
                    onClick={() => navigate('/subjects/add')}
                    className="bg-blue-600 text-white px-6 py-2 rounded-lg flex items-center gap-2"
                >
                    <FaPlus /> Add Subject
                </button>
            </div>

            <section className="mb-6 rounded-lg bg-white p-6 shadow">
                <h2 className="mb-4 text-xl font-semibold text-gray-800">Assign Faculty to a Class</h2>
                <form onSubmit={handleAllocateFaculty} className="grid grid-cols-1 gap-4 md:grid-cols-5">
                    <label className="text-sm font-medium text-gray-700">
                        Subject
                        <select
                            value={selectedSubjectId}
                            onChange={(event) => {
                                setSelectedSubjectId(event.target.value);
                                setFaculty([]);
                                setAllocations([]);
                                setAllocationFacultyId("");
                                setAllocationLoading(Boolean(event.target.value));
                                setAllocationMessage("");
                                setAllocationError("");
                            }}
                            className="mt-1 w-full rounded-lg border px-3 py-2"
                            required
                        >
                            <option value="">Select subject</option>
                            {subjects.map((subject) => (
                                <option key={subject._id} value={subject._id}>
                                    {subject.subjectName} - Sem {subject.semester} ({subject.department})
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="text-sm font-medium text-gray-700">
                        Faculty
                        <select
                            value={allocationFacultyId}
                            onChange={(event) => setAllocationFacultyId(event.target.value)}
                            className="mt-1 w-full rounded-lg border px-3 py-2"
                            required
                            disabled={!selectedSubject || allocationLoading}
                        >
                            <option value="">Select faculty</option>
                            {faculty.map((member) => (
                                <option key={member._id} value={member._id}>
                                    {member.fullName} ({member.employeeId})
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="text-sm font-medium text-gray-700">
                        Section
                        <input
                            value={section}
                            onChange={(event) => setSection(event.target.value)}
                            className="mt-1 w-full rounded-lg border px-3 py-2"
                            maxLength={10}
                            required
                        />
                    </label>
                    <label className="text-sm font-medium text-gray-700">
                        Academic year
                        <input
                            value={academicYear}
                            onChange={(event) => setAcademicYear(event.target.value)}
                            className="mt-1 w-full rounded-lg border px-3 py-2"
                            required
                        />
                    </label>
                    <div className="flex items-end">
                        <button
                            type="submit"
                            disabled={allocationSubmitting || allocationLoading || faculty.length === 0}
                            className="w-full rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {allocationSubmitting ? "Assigning..." : "Assign Faculty"}
                        </button>
                    </div>
                </form>
                {selectedSubject && faculty.length === 0 && !allocationLoading && (
                    <p className="mt-3 text-sm text-gray-500">No active faculty are listed for this subject's department.</p>
                )}
                {allocationError && <p role="alert" className="mt-3 text-sm text-red-600">{allocationError}</p>}
                {allocationMessage && <p role="status" className="mt-3 text-sm text-green-700">{allocationMessage}</p>}
                {selectedSubject && (
                    <div className="mt-6 overflow-x-auto">
                        <h3 className="mb-2 font-semibold text-gray-800">Current allocations - {selectedSubject.department}</h3>
                        {allocationLoading ? (
                            <p className="py-3 text-sm text-gray-500">Loading allocations...</p>
                        ) : allocations.length ? (
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-gray-50 text-gray-600">
                                    <tr>
                                        <th className="px-3 py-2">Subject</th>
                                        <th className="px-3 py-2">Faculty</th>
                                        <th className="px-3 py-2">Class</th>
                                        <th className="px-3 py-2">Academic year</th>
                                        <th className="px-3 py-2">Students</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allocations.map((allocation) => (
                                        <tr key={allocation._id} className="border-b">
                                            <td className="px-3 py-2">{allocation.subject?.subjectName || "-"}</td>
                                            <td className="px-3 py-2">{allocation.faculty?.fullName || "-"}</td>
                                            <td className="px-3 py-2">{allocation.className || `Sem ${allocation.semester}-${allocation.section}`}</td>
                                            <td className="px-3 py-2">{allocation.academicYear}</td>
                                            <td className="px-3 py-2">{allocation.enrolledStudents || 0}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="py-3 text-sm text-gray-500">No class allocations found for this department.</p>
                        )}
                    </div>
                )}
            </section>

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
                        onChange={(e) => {
                            setFilter(e.target.value);
                            setLoading(true);
                            setPage(1);
                        }}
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
