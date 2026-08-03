const AcademicYear = require("../models/AcademicYear");
const Semester = require("../models/Semester");
const Regulation = require("../models/Regulation");
const ElectiveSubject = require("../models/ElectiveSubject");
const AcademicCalendar = require("../models/AcademicCalendar");

exports.getAcademicOverview = async (req, res) => {
    try {
        const [years, semesters, regulations, electives, calendar] = await Promise.all([
            AcademicYear.find().sort({ startYear: 1 }),
            Semester.find().sort({ semesterNumber: 1 }),
            Regulation.find().sort({ createdAt: -1 }),
            ElectiveSubject.find({ status: "active" }).sort({ semester: 1 }),
            AcademicCalendar.find().sort({ startDate: 1 })
        ]);

        res.json({
            success: true,
            data: {
                years,
                semesters,
                regulations,
                electives,
                calendar
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createAcademicYear = async (req, res) => {
    try {
        const academicYear = await AcademicYear.create(req.body);
        res.status(201).json({ success: true, data: academicYear });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createSemester = async (req, res) => {
    try {
        const semester = await Semester.create(req.body);
        res.status(201).json({ success: true, data: semester });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createRegulation = async (req, res) => {
    try {
        const regulation = await Regulation.create(req.body);
        res.status(201).json({ success: true, data: regulation });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createElectiveSubject = async (req, res) => {
    try {
        const elective = await ElectiveSubject.create(req.body);
        res.status(201).json({ success: true, data: elective });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createCalendarEntry = async (req, res) => {
    try {
        const entry = await AcademicCalendar.create(req.body);
        res.status(201).json({ success: true, data: entry });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
