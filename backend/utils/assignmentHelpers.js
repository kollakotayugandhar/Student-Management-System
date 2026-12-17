const parseAssignmentDueDate = (value) => {
    if (value === undefined || value === null || value === "") return undefined;
    if (typeof value !== "string") return null;

    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.test(value);
    const dueDate = new Date(dateOnly ? `${value}T23:59:59.999Z` : value);
    if (Number.isNaN(dueDate.getTime())) return null;
    if (dateOnly && dueDate.toISOString().slice(0, 10) !== value) return null;
    return dueDate;
};

module.exports = { parseAssignmentDueDate };
