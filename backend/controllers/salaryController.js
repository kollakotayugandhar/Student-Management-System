const Salary = require("../models/Salary");

// CREATE/ADD SALARY
exports.addSalary = async (req, res) => {
    try {
        const {
            faculty,
            basicSalary,
            hra,
            dearness,
            allowances,
            deductions,
            tax,
            bonus,
            paymentDate
        } = req.body;

        if (!faculty || !basicSalary || !paymentDate) {
            return res.status(400).json({
                success: false,
                message: "Faculty, basic salary, and payment date are required"
            });
        }

        const netSalary = basicSalary + hra + dearness + allowances + bonus - deductions - tax;

        const salary = await Salary.create({
            faculty,
            basicSalary,
            hra,
            dearness,
            allowances,
            deductions,
            tax,
            bonus,
            netSalary,
            paymentDate,
            paymentStatus: "pending",
            updatedBy: req.user.id
        });

        res.status(201).json({
            success: true,
            message: "Salary entry created successfully",
            data: salary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ALL SALARIES
exports.getAllSalaries = async (req, res) => {
    try {
        const { page = 1, limit = 10, status } = req.query;
        let filter = {};

        if (status) filter.paymentStatus = status;

        const skip = (page - 1) * limit;
        const salaries = await Salary.find(filter)
            .populate("faculty", "fullName employeeId department")
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ paymentDate: -1 });

        const total = await Salary.countDocuments(filter);

        res.json({
            success: true,
            data: salaries,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                currentPage: parseInt(page)
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET FACULTY SALARY (for faculty to view their own)
exports.getFacultySalary = async (req, res) => {
    try {
        const { facultyId } = req.params;

        const salary = await Salary.findOne({ faculty: facultyId })
            .populate("faculty", "fullName employeeId department designation bankDetails");

        if (!salary) {
            return res.status(404).json({
                success: false,
                message: "Salary record not found"
            });
        }

        res.json({
            success: true,
            data: salary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE SALARY
exports.updateSalary = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            basicSalary,
            hra,
            dearness,
            allowances,
            deductions,
            tax,
            bonus,
            paymentDate
        } = req.body;

        const salary = await Salary.findById(id);

        if (!salary) {
            return res.status(404).json({
                success: false,
                message: "Salary record not found"
            });
        }

        Object.assign(salary, {
            basicSalary: basicSalary !== undefined ? basicSalary : salary.basicSalary,
            hra: hra !== undefined ? hra : salary.hra,
            dearness: dearness !== undefined ? dearness : salary.dearness,
            allowances: allowances !== undefined ? allowances : salary.allowances,
            deductions: deductions !== undefined ? deductions : salary.deductions,
            tax: tax !== undefined ? tax : salary.tax,
            bonus: bonus !== undefined ? bonus : salary.bonus,
            paymentDate: paymentDate || salary.paymentDate,
            updatedBy: req.user.id
        });

        salary.netSalary = salary.basicSalary + salary.hra + salary.dearness + 
                          salary.allowances + salary.bonus - salary.deductions - salary.tax;

        await salary.save();

        res.json({
            success: true,
            message: "Salary updated successfully",
            data: salary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// MARK AS PAID
exports.markAsPaid = async (req, res) => {
    try {
        const { id } = req.params;
        const { bankTransferId } = req.body;

        const salary = await Salary.findByIdAndUpdate(
            id,
            {
                paymentStatus: "paid",
                bankTransferId,
                updatedBy: req.user.id
            },
            { returnDocument: "after" }
        );

        if (!salary) {
            return res.status(404).json({
                success: false,
                message: "Salary record not found"
            });
        }

        res.json({
            success: true,
            message: "Salary marked as paid",
            data: salary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET SALARY HISTORY
exports.getSalaryHistory = async (req, res) => {
    try {
        const { facultyId } = req.params;
        const salaries = await Salary.find({ faculty: facultyId })
            .sort({ paymentDate: -1 });

        res.json({
            success: true,
            data: salaries
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
