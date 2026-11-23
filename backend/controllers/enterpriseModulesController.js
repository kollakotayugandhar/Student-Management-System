const { buildEnterpriseModuleSummary } = require("../utils/erpHelpers");
const PlacementDrive = require("../models/PlacementDrive");
const PlacementOutcome = require("../models/PlacementOutcome");
const EventRecord = require("../models/EventRecord");
const AlumniProfile = require("../models/AlumniProfile");
const HrEmployee = require("../models/HrEmployee");
const LibraryBook = require("../models/LibraryBook");
const LibraryLoan = require("../models/LibraryLoan");
const HostelRoom = require("../models/HostelRoom");
const TransportVehicle = require("../models/TransportVehicle");
const TransportAssignment = require("../models/TransportAssignment");
const Student = require("../models/Student");

const studentDetails = "name rollNumber course year semester section department phone";

const withError = (res, error) => res.status(500).json({ success: false, message: error.message });

exports.getEnterpriseOverview = async (req, res) => {
    try {
        const [placements, events, alumni, employees, books, rooms, vehicles] = await Promise.all([
            PlacementDrive.find().lean(),
            EventRecord.find().lean(),
            AlumniProfile.find().lean(),
            HrEmployee.find().lean(),
            LibraryBook.find().lean(),
            HostelRoom.find().lean(),
            TransportVehicle.find().lean()
        ]);

        const summary = buildEnterpriseModuleSummary({ placements, events, alumni, employees, books, rooms, vehicles });

        res.json({ success: true, data: { summary, placements, events, alumni, employees, books, rooms, vehicles } });
    } catch (error) {
        withError(res, error);
    }
};

exports.getPlacementDrives = async (req, res) => {
    try {
        const drives = await PlacementDrive.find().sort({ driveDate: 1 }).lean();
        res.json({ success: true, data: drives });
    } catch (error) {
        withError(res, error);
    }
};

exports.createPlacementDrive = async (req, res) => {
    try {
        const drive = await PlacementDrive.create(req.body);
        res.status(201).json({ success: true, data: drive });
    } catch (error) {
        withError(res, error);
    }
};

exports.getPlacementOutcomes = async (req, res) => {
    try {
        const outcomes = await PlacementOutcome.find()
            .populate("studentId", studentDetails)
            .sort({ date: -1, createdAt: -1 });
        res.json({ success: true, data: outcomes });
    } catch (error) {
        withError(res, error);
    }
};

exports.createPlacementOutcome = async (req, res) => {
    try {
        const { studentId, company, role, package: salaryPackage, status, date } = req.body;
        const student = await Student.findOne({ _id: studentId, status: "active" });
        if (!student) return res.status(404).json({ success: false, message: "Active student not found" });

        const outcome = await PlacementOutcome.create({
            studentId: student._id,
            company,
            role,
            package: Number(salaryPackage),
            status,
            date
        });
        await outcome.populate("studentId", studentDetails);
        res.status(201).json({ success: true, data: outcome });
    } catch (error) {
        withError(res, error);
    }
};

exports.getEvents = async (req, res) => {
    try {
        const records = await EventRecord.find().sort({ eventDate: 1 }).lean();
        res.json({ success: true, data: records });
    } catch (error) {
        withError(res, error);
    }
};

exports.createEvent = async (req, res) => {
    try {
        const record = await EventRecord.create(req.body);
        res.status(201).json({ success: true, data: record });
    } catch (error) {
        withError(res, error);
    }
};

exports.getAlumni = async (req, res) => {
    try {
        const profiles = await AlumniProfile.find().sort({ graduationYear: -1 }).lean();
        res.json({ success: true, data: profiles });
    } catch (error) {
        withError(res, error);
    }
};

exports.createAlumni = async (req, res) => {
    try {
        const profile = await AlumniProfile.create(req.body);
        res.status(201).json({ success: true, data: profile });
    } catch (error) {
        withError(res, error);
    }
};

exports.getEmployees = async (req, res) => {
    try {
        const employees = await HrEmployee.find().sort({ joiningDate: 1 }).lean();
        res.json({ success: true, data: employees });
    } catch (error) {
        withError(res, error);
    }
};

exports.createEmployee = async (req, res) => {
    try {
        const employee = await HrEmployee.create(req.body);
        res.status(201).json({ success: true, data: employee });
    } catch (error) {
        withError(res, error);
    }
};

exports.getBooks = async (req, res) => {
    try {
        const books = await LibraryBook.find().sort({ title: 1 }).lean();
        res.json({ success: true, data: books });
    } catch (error) {
        withError(res, error);
    }
};

exports.createBook = async (req, res) => {
    try {
        const book = await LibraryBook.create({
            ...req.body,
            availableCopies: Number(req.body.availableCopies || 1),
            issuedCopies: Number(req.body.issuedCopies || 0)
        });
        res.status(201).json({ success: true, data: book });
    } catch (error) {
        withError(res, error);
    }
};

exports.getLibraryLoans = async (req, res) => {
    try {
        const loans = await LibraryLoan.find()
            .populate("studentId", studentDetails)
            .populate("bookId", "bookId title author")
            .sort({ issuedAt: -1 });
        res.json({ success: true, data: loans });
    } catch (error) {
        withError(res, error);
    }
};

exports.issueLibraryBook = async (req, res) => {
    try {
        const { studentId, bookId, dueAt } = req.body;
        const [student, existingBook] = await Promise.all([
            Student.findOne({ _id: studentId, status: "active" }),
            LibraryBook.findById(bookId)
        ]);

        if (!student) return res.status(404).json({ success: false, message: "Active student not found" });
        if (!existingBook) return res.status(404).json({ success: false, message: "Book not found" });

        const book = await LibraryBook.findOneAndUpdate(
            { _id: bookId, availableCopies: { $gt: 0 } },
            { $inc: { availableCopies: -1, issuedCopies: 1 } },
            { returnDocument: "after" }
        );
        if (!book) return res.status(409).json({ success: false, message: "No copies of this book are available" });

        let loan;
        try {
            loan = await LibraryLoan.create({
                studentId: student._id,
                bookId: book._id,
                dueAt: dueAt || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
            });
        } catch (error) {
            await LibraryBook.updateOne({ _id: book._id }, { $inc: { availableCopies: 1, issuedCopies: -1 } });
            throw error;
        }
        await loan.populate("studentId", studentDetails);
        await loan.populate("bookId", "bookId title author");
        res.status(201).json({ success: true, data: loan });
    } catch (error) {
        withError(res, error);
    }
};

exports.returnLibraryBook = async (req, res) => {
    try {
        const loan = await LibraryLoan.findOneAndUpdate(
            { _id: req.params.id, status: "issued" },
            { $set: { status: "returned", returnedAt: new Date() } },
            { returnDocument: "after" }
        );
        if (!loan) {
            const existingLoan = await LibraryLoan.findById(req.params.id);
            return res.status(existingLoan ? 409 : 404).json({ success: false, message: existingLoan ? "This book is not currently issued" : "Book issue not found" });
        }

        await LibraryBook.updateOne(
            { _id: loan.bookId },
            { $inc: { availableCopies: 1, issuedCopies: -1 } }
        );

        res.json({ success: true, data: loan });
    } catch (error) {
        withError(res, error);
    }
};

exports.getRooms = async (req, res) => {
    try {
        const rooms = await HostelRoom.find().sort({ roomNumber: 1 }).lean();
        res.json({ success: true, data: rooms });
    } catch (error) {
        withError(res, error);
    }
};

exports.createRoom = async (req, res) => {
    try {
        const room = await HostelRoom.create(req.body);
        res.status(201).json({ success: true, data: room });
    } catch (error) {
        withError(res, error);
    }
};

exports.getVehicles = async (req, res) => {
    try {
        const vehicles = await TransportVehicle.find().sort({ vehicleNumber: 1 }).lean();
        res.json({ success: true, data: vehicles });
    } catch (error) {
        withError(res, error);
    }
};

exports.getTransportAssignments = async (req, res) => {
    try {
        const assignments = await TransportAssignment.find({ status: "active" })
            .populate("studentId", studentDetails)
            .populate("vehicleId", "vehicleNumber driverName route capacity status")
            .sort({ assignedAt: -1 });
        res.json({ success: true, data: assignments });
    } catch (error) {
        withError(res, error);
    }
};

exports.assignTransport = async (req, res) => {
    try {
        const { studentId, vehicleId, pickupPoint = "" } = req.body;
        const [student, vehicle] = await Promise.all([
            Student.findOne({ _id: studentId, status: "active" }),
            TransportVehicle.findById(vehicleId)
        ]);

        if (!student) return res.status(404).json({ success: false, message: "Active student not found" });
        if (!vehicle || vehicle.status !== "active") return res.status(404).json({ success: false, message: "Active vehicle not found" });

        const existing = await TransportAssignment.findOne({ studentId: student._id, status: "active" });
        const sameVehicle = existing?.vehicleId && String(existing.vehicleId) === String(vehicle._id);
        if (!sameVehicle) {
            const reservedVehicle = await TransportVehicle.findOneAndUpdate(
                { _id: vehicle._id, status: "active", occupied: { $lt: Number(vehicle.capacity || 0) } },
                { $inc: { occupied: 1 } },
                { returnDocument: "after" }
            );
            if (!reservedVehicle) {
                return res.status(409).json({ success: false, message: "This vehicle has reached capacity" });
            }
        }

        let assignment;
        try {
            if (existing) {
                existing.status = "ended";
                existing.endedAt = new Date();
                await existing.save();
            }
            assignment = await TransportAssignment.create({ studentId: student._id, vehicleId: vehicle._id, pickupPoint });
        } catch (error) {
            if (!sameVehicle) {
                await TransportVehicle.updateOne({ _id: vehicle._id }, { $inc: { occupied: -1 } });
            }
            if (existing) {
                existing.status = "active";
                existing.endedAt = undefined;
                await existing.save();
            }
            throw error;
        }

        if (existing && !sameVehicle) {
            await TransportVehicle.updateOne(
                { _id: existing.vehicleId, occupied: { $gt: 0 } },
                { $inc: { occupied: -1 } }
            );
        }

        await assignment.populate("studentId", studentDetails);
        await assignment.populate("vehicleId", "vehicleNumber driverName route capacity status");
        res.status(201).json({ success: true, data: assignment });
    } catch (error) {
        withError(res, error);
    }
};

exports.createVehicle = async (req, res) => {
    try {
        const vehicle = await TransportVehicle.create(req.body);
        res.status(201).json({ success: true, data: vehicle });
    } catch (error) {
        withError(res, error);
    }
};
