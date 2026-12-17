const timeToMinutes = (time) => {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time || "")) return null;
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
};

const isValidTimeRange = (startTime, endTime) => {
    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);
    return start !== null && end !== null && start < end;
};

const timeRangesOverlap = (firstStart, firstEnd, secondStart, secondEnd) => {
    const firstStartMinutes = timeToMinutes(firstStart);
    const firstEndMinutes = timeToMinutes(firstEnd);
    const secondStartMinutes = timeToMinutes(secondStart);
    const secondEndMinutes = timeToMinutes(secondEnd);
    if ([firstStartMinutes, firstEndMinutes, secondStartMinutes, secondEndMinutes].some((time) => time === null)) {
        return false;
    }

    return firstStartMinutes < secondEndMinutes && firstEndMinutes > secondStartMinutes;
};

module.exports = { isValidTimeRange, timeRangesOverlap };
