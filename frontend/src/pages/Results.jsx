import { useEffect, useState } from "react";
import api from "../api/axios";

const branchCourses = {
    "Computer Science": ["Java", "Computer Networks", "Python", "HTML", "Operating System", "Software Engineering", "Artificial Intelligence", "Database Management Systems", "Data Structures", "Web Development", "Cloud Computing", "Cyber Security"],
    "Information Technology": ["Java", "Computer Networks", "Python", "HTML", "Operating System", "Software Engineering", "Artificial Intelligence", "Database Management Systems", "Web Development", "Cloud Computing", "Cyber Security", "Information Security"],
    "Electronics": ["Java", "Computer Networks", "Python", "HTML", "Operating System", "Software Engineering", "Artificial Intelligence", "Digital Electronics", "Microprocessors", "Embedded Systems", "Communication Systems"],
    "Mechanical": ["Java", "Computer Networks", "Python", "HTML", "Operating System", "Software Engineering", "Artificial Intelligence", "Engineering Mechanics", "Thermodynamics", "Manufacturing Technology", "CAD/CAM"],
    "Civil": ["Java", "Computer Networks", "Python", "HTML", "Operating System", "Software Engineering", "Artificial Intelligence", "Engineering Mechanics", "Surveying", "Structural Analysis", "Construction Management"],
    "Electrical": ["Java", "Computer Networks", "Python", "HTML", "Operating System", "Software Engineering", "Artificial Intelligence", "Circuit Theory", "Power Systems", "Electrical Machines", "Control Systems"]
};

const branches = Object.keys(branchCourses);

function Results() {

const [rollNumber, setRollNumber] = useState("");
const [marks, setMarks] = useState("");
const [branch, setBranch] = useState(branches[0]);
const [subject, setSubject] = useState(branchCourses[branches[0]][0]);

const [results, setResults] = useState([]);
    const [user, setUser] = useState(null);
    const isAdmin = ["admin", "super_admin"].includes(user?.role);

    const handleBranchChange = (event) => {
        const nextBranch = event.target.value;
        setBranch(nextBranch);
        setSubject(branchCourses[nextBranch][0]);
    };

useEffect(() => {
    fetchResults();
    try {
        const raw = localStorage.getItem("user");
        setUser(raw ? JSON.parse(raw) : null);
    } catch {
        setUser(null);
    }
}, []);

const fetchResults = async () => {

    try {

        const res = await api.get("/results");

        setResults(res.data);

    } catch (error) {

        console.log(error);

    }

};

const submitResult = async (e) => {

    e.preventDefault();

    let grade = "";

    if (Number(marks) >= 90) {
        grade = "A+";
    } else if (Number(marks) >= 80) {
        grade = "A";
    } else if (Number(marks) >= 70) {
        grade = "B";
    } else if (Number(marks) >= 60) {
        grade = "C";
    } else if (Number(marks) >= 50) {
        grade = "D";
    } else {
        grade = "F";
    }

        try {
            await api.post("/results", {
                rollNumber,
                subject,
                branch,
                marks: Number(marks),
                grade
            });

            setRollNumber("");
            setMarks("");

            fetchResults();

        } catch (error) {

            console.log(error);

        }

};

return (

    <div className="min-h-screen bg-slate-950 text-white p-10">

        <h1 className="text-4xl font-bold text-cyan-400 mb-8">
            Results Management
        </h1>

        {isAdmin ? (
            <form
                onSubmit={submitResult}
                className="space-y-4 mb-10 bg-white/10 p-6 rounded-xl"
            >

                <input
                    type="text"
                    placeholder="Student Roll Number"
                    value={rollNumber}
                    onChange={(e) =>
                        setRollNumber(e.target.value)
                    }
                    className="w-full p-3 rounded bg-slate-900"
                    required
                />

                <div className="grid gap-4 md:grid-cols-2">
                    <select
                        value={branch}
                        onChange={handleBranchChange}
                        className="w-full rounded bg-slate-900 p-3"
                    >
                        {branches.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>

                    <select
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full rounded bg-slate-900 p-3"
                        required
                    >
                        {branchCourses[branch].map((course) => <option key={course} value={course}>{course}</option>)}
                    </select>
                </div>

                <input
                    type="number"
                    placeholder="Marks"
                    value={marks}
                    onChange={(e) =>
                        setMarks(e.target.value)
                    }
                    className="w-full p-3 rounded bg-slate-900"
                    required
                />

                <button
                    type="submit"
                    className="bg-cyan-500 px-6 py-3 rounded hover:bg-cyan-600"
                >
                    Save Result
                </button>

            </form>
        ) : (
            <div className="space-y-4 mb-10 bg-white/5 p-6 rounded-xl text-slate-300">
                <p className="font-semibold">Student view</p>
                <p>Results are visible below; adding results is restricted to admins.</p>
            </div>
        )}

        <table className="w-full bg-white/10 rounded-xl overflow-hidden">

            <thead>

                <tr className="bg-cyan-500">

                    <th className="p-3">
                        Student Roll Number
                    </th>

                    <th className="p-3">
                        Branch / Course
                    </th>

                    <th className="p-3">
                        Marks
                    </th>

                    <th className="p-3">
                        Grade
                    </th>

                </tr>

            </thead>

            <tbody>

                {(isAdmin ? results : results.filter(r => user && user.name && r.studentName && r.studentName.toLowerCase().includes(user.name.toLowerCase())))
                    .map((item) => (

                    <tr
                        key={item._id}
                        className="border-b border-white/10"
                    >

                        <td className="p-3">
                            {item.rollNumber || item.studentId?.rollNumber || "-"}
                        </td>

                        <td className="p-3">
                            {item.branch || "General"} / {item.subject || "General"}
                        </td>

                        <td className="p-3">
                            {item.marks}
                        </td>

                        <td className="p-3 font-bold">

                            {item.grade === "A+" && (
                                <span className="text-green-400">
                                    A+
                                </span>
                            )}

                            {item.grade === "A" && (
                                <span className="text-green-300">
                                    A
                                </span>
                            )}

                            {item.grade === "B" && (
                                <span className="text-yellow-400">
                                    B
                                </span>
                            )}

                            {item.grade === "C" && (
                                <span className="text-orange-400">
                                    C
                                </span>
                            )}

                            {item.grade === "D" && (
                                <span className="text-pink-400">
                                    D
                                </span>
                            )}

                            {item.grade === "F" && (
                                <span className="text-red-500">
                                    F
                                </span>
                            )}

                        </td>

                    </tr>

                ))}

            </tbody>

        </table>

    </div>

);


}

export default Results;

