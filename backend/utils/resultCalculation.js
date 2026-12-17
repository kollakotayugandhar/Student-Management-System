const calculateResult = (marks, maxMarks = 100) => {
    if (marks === null || marks === undefined || String(marks).trim() === "") {
        throw new RangeError("Marks must be between zero and the examination maximum");
    }
    const numericMarks = Number(marks);
    const numericMax = Number(maxMarks);
    if (!Number.isFinite(numericMarks) || !Number.isFinite(numericMax) ||
        numericMarks < 0 || numericMax <= 0 || numericMarks > numericMax) {
        throw new RangeError("Marks must be between zero and the examination maximum");
    }

    const percentage = Math.round((numericMarks / numericMax) * 10000) / 100;
    let grade = "F";
    if (percentage >= 90) grade = "A+";
    else if (percentage >= 80) grade = "A";
    else if (percentage >= 70) grade = "B";
    else if (percentage >= 60) grade = "C";
    else if (percentage >= 50) grade = "D";

    return {
        marks: numericMarks,
        maxMarks: numericMax,
        percentage,
        grade,
        resultStatus: percentage >= 40 ? "Pass" : "Fail"
    };
};

module.exports = { calculateResult };
