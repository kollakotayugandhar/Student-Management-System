const parseFeeAmount = (value) => {
    if (value === null || value === undefined || String(value).trim() === "") return null;
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) return null;
    const rounded = Math.round(amount * 100) / 100;
    return Math.abs(amount - rounded) < 0.000001 ? rounded : null;
};

const parseFeeDueDate = (value) => {
    if (typeof value !== "string" || !value.trim()) return null;
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const date = new Date(dateOnly ? `${value}T23:59:59.999Z` : value);
    if (Number.isNaN(date.getTime())) return null;
    if (dateOnly && date.toISOString().slice(0, 10) !== value) return null;
    return date;
};

module.exports = { parseFeeAmount, parseFeeDueDate };
