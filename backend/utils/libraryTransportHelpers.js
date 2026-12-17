const calculateOverdueFine = (dueAt, finePerDay, now = new Date()) => {
    const dueTime = new Date(dueAt).getTime();
    const nowTime = new Date(now).getTime();
    const rate = Number(finePerDay || 0);
    if (!Number.isFinite(dueTime) || !Number.isFinite(nowTime) || nowTime <= dueTime || rate <= 0) {
        return 0;
    }
    const daysOverdue = Math.ceil((nowTime - dueTime) / (24 * 60 * 60 * 1000));
    return Math.round(daysOverdue * rate * 100) / 100;
};

const canDeactivateVehicle = (occupied) =>
    Number(occupied || 0) === 0;

module.exports = {
    calculateOverdueFine,
    canDeactivateVehicle
};
