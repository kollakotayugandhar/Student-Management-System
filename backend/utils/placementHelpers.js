const studentMatchesPlacementEligibility = (student, drive) => {
    const matchesDepartment = !drive.eligibleDepartments?.length ||
        drive.eligibleDepartments.some((value) =>
            [student.department, student.course]
                .filter(Boolean)
                .some((studentValue) =>
                    String(studentValue).trim().toLowerCase() === String(value).trim().toLowerCase()
                )
        );
    const matchesCourse = !drive.eligibleCourses?.length ||
        drive.eligibleCourses.some((value) =>
            String(student.course || "").trim().toLowerCase() === String(value).trim().toLowerCase()
        );
    const semester = Number(student.semester || student.year);
    const matchesSemester = !drive.eligibleSemesters?.length ||
        drive.eligibleSemesters.some((value) => Number(value) === semester);
    return matchesDepartment && matchesCourse && matchesSemester;
};

module.exports = { studentMatchesPlacementEligibility };
