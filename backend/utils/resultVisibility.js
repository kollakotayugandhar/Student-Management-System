const getPublishedResultFilter = () => ({
    $or: [
        { isPublished: true },
        { isPublished: { $exists: false }, examination: { $exists: false } }
    ]
});

const getStudentVisibleResultFilter = (studentId) => ({
    studentId,
    ...getPublishedResultFilter()
});

module.exports = { getPublishedResultFilter, getStudentVisibleResultFilter };
