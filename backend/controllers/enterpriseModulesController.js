const { buildEnterpriseModuleSummary } = require("../utils/erpHelpers");
const PlacementDrive = require("../models/PlacementDrive");
const PlacementOutcome = require("../models/PlacementOutcome");
const PlacementApplication = require("../models/PlacementApplication");
const EventRecord = require("../models/EventRecord");
const AlumniProfile = require("../models/AlumniProfile");
const HrEmployee = require("../models/HrEmployee");
const LibraryBook = require("../models/LibraryBook");
const LibraryLoan = require("../models/LibraryLoan");
const HostelRoom = require("../models/HostelRoom");
const TransportVehicle = require("../models/TransportVehicle");
const TransportAssignment = require("../models/TransportAssignment");
const Student = require("../models/Student");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { calculateOverdueFine, canDeactivateVehicle } = require("../utils/libraryTransportHelpers");
const { createNotification } = require("../services/notificationService");
const { studentMatchesPlacementEligibility } = require("../utils/placementHelpers");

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
        await createNotification({
            title: "Placement drive announced",
            activityType: "Placement Drive",
            message: `${drive.companyName} is recruiting for ${drive.role}.`,
            category: "placement",
            recipientRole: "all"
        });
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


exports.getMyPlacementOpportunities = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            return res.status(403).json({ success: false, message: "Student placement access required" });
        }
        const student = await resolveStudentForUser(req.user);
        if (!student || student.status !== "active") {
            return res.status(404).json({ success: false, message: "Active student profile not found" });
        }
        const [drives, applications, outcomes] = await Promise.all([
            PlacementDrive.find({ status: { $ne: "completed" }, driveDate: { $gte: new Date() } }).sort({ driveDate: 1 }).lean(),
            PlacementApplication.find({ studentId: student._id }).lean(),
            PlacementOutcome.find({ studentId: student._id }).sort({ date: -1 }).lean()
        ]);
        const applicationByDrive = new Map(applications.map((item) => [String(item.driveId), item]));
        const eligible = drives.filter((drive) => studentMatchesPlacementEligibility(student, drive));
        const data = eligible.map((drive) => ({
            ...drive,
            application: applicationByDrive.get(String(drive._id)) || null,
            eligible: true
        }));
        res.json({ success: true, data, outcomes });
    } catch (error) {
        withError(res, error);
    }
};

exports.applyToPlacementDrive = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            return res.status(403).json({ success: false, message: "Student placement access required" });
        }
        const student = await resolveStudentForUser(req.user);
        if (!student || student.status !== "active") {
            return res.status(404).json({ success: false, message: "Active student profile not found" });
        }
        const drive = await PlacementDrive.findOne({
            _id: req.params.driveId,
            status: { $ne: "completed" },
            driveDate: { $gte: new Date() }
        });
        if (!drive) return res.status(404).json({ success: false, message: "Eligible placement drive not found" });
        if (!studentMatchesPlacementEligibility(student, drive)) {
            return res.status(403).json({ success: false, message: "You do not meet this placement drive's eligibility criteria" });
        }
        const application = await PlacementApplication.findOneAndUpdate(
            { driveId: drive._id, studentId: student._id },
            { $setOnInsert: { appliedAt: new Date(), status: "applied" } },
            { upsert: true, returnDocument: "after" }
        );
        res.status(201).json({ success: true, data: application });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "Application already submitted" });
        }
        withError(res, error);
    }
};

exports.getPlacementApplications = async (req, res) => {
    try {
        const filter = req.params.driveId ? { driveId: req.params.driveId } : {};
        const applications = await PlacementApplication.find(filter)
            .populate("studentId", studentDetails)
            .populate("driveId", "companyName role driveDate status")
            .sort({ appliedAt: -1 });
        res.json({ success: true, data: applications });
    } catch (error) {
        withError(res, error);
    }
};

exports.updatePlacementApplicationStatus = async (req, res) => {
    try {
        const status = req.body.status;
        if (!["applied", "shortlisted", "rejected", "selected"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid placement application status" });
        }
        const application = await PlacementApplication.findByIdAndUpdate(
            req.params.id,
            { $set: { status } },
            { returnDocument: "after", runValidators: true }
        )
            .populate("studentId", "name userId")
            .populate("driveId", "companyName role");
        if (!application) return res.status(404).json({ success: false, message: "Placement application not found" });
        await createNotification({
            studentId: application.studentId?._id,
            studentName: application.studentId?.name || "Student",
            recipientUserId: application.studentId?.userId,
            title: "Placement application updated",
            activityType: "Placement Status",
            message: `Your application for ${application.driveId?.companyName || "the placement drive"} is now ${status}.`,
            category: "placement",
            recipientRole: "student"
        });
        res.json({ success: true, data: application });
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

exports.getMyLibraryLoans = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            return res.status(403).json({ success: false, message: "Student library access required" });
        }
        const student = await resolveStudentForUser(req.user);
        if (!student || student.status !== "active") {
            return res.status(404).json({ success: false, message: "Active student profile not found" });
        }
        const loans = await LibraryLoan.find({ studentId: student._id })
            .populate("bookId", "bookId title author")
            .sort({ issuedAt: -1 })
            .lean();
        const data = loans.map((loan) => ({
            ...loan,
            fineAmount: loan.status === "issued"
                ? Number(loan.fineAmount || calculateOverdueFine(loan.dueAt, loan.finePerDay))
                : Number(loan.fineAmount || 0)
        }));
        res.json({ success: true, data });
    } catch (error) {
        withError(res, error);
    }
};

exports.issueLibraryBook = async (req, res) => {
    try {
        const { studentId, bookId, dueAt } = req.body;
        let dueDate = dueAt ? new Date(dueAt) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        if (Number.isNaN(dueDate.getTime()) || dueDate.getTime() <= Date.now()) {
            return res.status(400).json({ success: false, message: "Due date must be a valid future date" });
        }
        const [student, existingBook] = await Promise.all([
            Student.findOne({ _id: studentId, status: "active" }),
            LibraryBook.findById(bookId)
        ]);

        if (!student) return res.status(404).json({ success: false, message: "Active student not found" });
        if (!existingBook) return res.status(404).json({ success: false, message: "Book not found" });

        const existingLoan = await LibraryLoan.findOne({
            studentId: student._id,
            bookId: existingBook._id,
            status: "issued"
        });
        if (existingLoan) {
            return res.status(409).json({ success: false, message: "This student already has an active loan for this book" });
        }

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
                dueAt: dueDate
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
            [
                {
                    $set: {
                        status: "returned",
                        returnedAt: new Date(),
                        fineAmount: {
                            $cond: [
                                { $gt: [new Date(), "$dueAt"] },
                                {
                                    $round: [
                                        {
                                            $multiply: [
                                                { $ceil: { $divide: [{ $subtract: [new Date(), "$dueAt"] }, 86400000] } },
                                                { $ifNull: ["$finePerDay", 5] }
                                            ]
                                        },
                                        2
                                    ]
                                },
                                0
                            ]
                        }
                    }
                }
            ],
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

exports.getMyTransportAssignment = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            return res.status(403).json({ success: false, message: "Student transport access required" });
        }
        const student = await resolveStudentForUser(req.user);
        if (!student || student.status !== "active") {
            return res.status(404).json({ success: false, message: "Active student profile not found" });
        }
        const assignment = await TransportAssignment.findOne({ studentId: student._id, status: "active" })
            .populate("vehicleId", "vehicleNumber driverName driverPhone route capacity occupied status")
            .lean();
        res.json({ success: true, data: assignment });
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

exports.updateVehicle = async (req, res) => {
    try {
        if (!req.params.id) {
            return res.status(400).json({ success: false, message: "Vehicle ID is required" });
        }
        const updates = {};
        if (req.body.vehicleNumber !== undefined) updates.vehicleNumber = String(req.body.vehicleNumber).trim();
        if (req.body.driverName !== undefined) updates.driverName = String(req.body.driverName).trim();
        if (req.body.driverPhone !== undefined) updates.driverPhone = String(req.body.driverPhone).trim();
        if (req.body.route !== undefined) updates.route = String(req.body.route).trim();
        if (req.body.capacity !== undefined) updates.capacity = Number(req.body.capacity);
        if (req.body.status !== undefined) updates.status = req.body.status;

        const existing = await TransportVehicle.findById(req.params.id);
        if (!existing) return res.status(404).json({ success: false, message: "Vehicle not found" });
        if (updates.capacity !== undefined && updates.capacity < Number(existing.occupied || 0)) {
            return res.status(409).json({ success: false, message: "Capacity cannot be lower than the number of assigned students" });
        }
        const vehicle = await TransportVehicle.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            { returnDocument: "after", runValidators: true }
        );
        res.json({ success: true, data: vehicle });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "Vehicle number already exists" });
        }
        withError(res, error);
    }
};

exports.deactivateVehicle = async (req, res) => {
    try {
        const vehicle = await TransportVehicle.findById(req.params.id);
        if (!vehicle) return res.status(404).json({ success: false, message: "Vehicle not found" });
        if (!canDeactivateVehicle(vehicle.occupied)) {
            return res.status(409).json({ success: false, message: "End all student transport assignments before deactivating this vehicle" });
        }
        vehicle.status = "inactive";
        await vehicle.save();
        res.json({ success: true, data: vehicle });
    } catch (error) {
        withError(res, error);
    }
};
