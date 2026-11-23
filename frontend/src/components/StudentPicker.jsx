import { useEffect, useMemo, useRef, useState } from "react";

function StudentPicker({
    students = [],
    value = "",
    onChange,
    placeholder = "Search student by name or roll number",
    required = false,
    className = "",
}) {
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    const selectedStudent = useMemo(
        () => students.find((student) => String(student._id) === String(value)),
        [students, value]
    );

    useEffect(() => {
        if (selectedStudent) {
            setQuery(`${selectedStudent.name || "Student"} | ${selectedStudent.rollNumber || "-"}`);
        } else if (!value) {
            setQuery("");
        }
    }, [selectedStudent, value]);

    useEffect(() => {
        const closeOnOutsideClick = (event) => {
            if (!containerRef.current?.contains(event.target)) setOpen(false);
        };
        document.addEventListener("mousedown", closeOnOutsideClick);
        return () => document.removeEventListener("mousedown", closeOnOutsideClick);
    }, []);

    const filteredStudents = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return students;
        return students.filter((student) =>
            [student.name, student.rollNumber, student._id, student.course, student.section]
                .filter(Boolean)
                .some((item) => String(item).toLowerCase().includes(needle))
        );
    }, [students, query]);

    const chooseStudent = (student) => {
        onChange?.(student._id);
        setQuery(`${student.name || "Student"} | ${student.rollNumber || "-"}`);
        setOpen(false);
    };

    const handleQueryChange = (event) => {
        setQuery(event.target.value);
        setOpen(true);
        onChange?.("");
    };

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <input
                type="text"
                value={query}
                onChange={handleQueryChange}
                onFocus={() => setOpen(true)}
                placeholder={placeholder}
                required={required && !value}
                autoComplete="off"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
            />
            {open && (
                <div className="absolute z-50 mt-2 max-h-72 w-full overflow-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
                    {filteredStudents.length ? filteredStudents.map((student) => (
                        <button
                            type="button"
                            key={student._id}
                            onClick={() => chooseStudent(student)}
                            className="block w-full border-b border-white/5 px-4 py-3 text-left text-sm text-white last:border-0 hover:bg-cyan-500/10"
                        >
                            <span className="font-semibold">{student.name || "Student"}</span>
                            <span className="ml-2 text-slate-400">
                                {student.rollNumber || student._id}
                                {student.course ? ` | ${student.course}` : ""}
                                {student.section ? ` | Section ${student.section}` : ""}
                            </span>
                        </button>
                    )) : (
                        <p className="px-4 py-3 text-sm text-slate-400">No matching student found</p>
                    )}
                </div>
            )}
        </div>
    );
}

export default StudentPicker;
