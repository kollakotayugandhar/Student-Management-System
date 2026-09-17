const { buildEnterpriseModuleSummary } = require("../utils/erpHelpers");
const PlacementDrive = require("../models/PlacementDrive");
const EventRecord = require("../models/EventRecord");
const AlumniProfile = require("../models/AlumniProfile");
const HrEmployee = require("../models/HrEmployee");
const LibraryBook = require("../models/LibraryBook");
const HostelRoom = require("../models/HostelRoom");
const TransportVehicle = require("../models/TransportVehicle");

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

exports.createVehicle = async (req, res) => {
    try {
        const vehicle = await TransportVehicle.create(req.body);
        res.status(201).json({ success: true, data: vehicle });
    } catch (error) {
        withError(res, error);
    }
};
