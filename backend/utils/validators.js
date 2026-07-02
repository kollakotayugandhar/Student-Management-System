// Input Validation Utilities

const validators = {
    // Email validation
    isValidEmail: (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // Phone number validation (Indian format)
    isValidPhone: (phone) => {
        const phoneRegex = /^[0-9]{10}$/;
        return phoneRegex.test(phone.replace(/[-\s]/g, ""));
    },

    // Password validation (min 6 characters)
    isValidPassword: (password) => {
        return password && password.length >= 6;
    },

    // Employee ID validation
    isValidEmployeeId: (employeeId) => {
        return employeeId && employeeId.trim().length > 0;
    },

    // Aadhaar number validation (12 digits)
    isValidAadhaar: (aadhaar) => {
        if (!aadhaar) return true; // Optional field
        const aadhaarRegex = /^[0-9]{12}$/;
        return aadhaarRegex.test(aadhaar.replace(/[-\s]/g, ""));
    },

    // PAN number validation (10 characters)
    isValidPAN: (pan) => {
        if (!pan) return true; // Optional field
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
        return panRegex.test(pan.toUpperCase());
    },

    // IFSC code validation
    isValidIFSC: (ifsc) => {
        if (!ifsc) return true; // Optional field
        const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
        return ifscRegex.test(ifsc.toUpperCase());
    },

    // Bank account number validation (basic check)
    isValidBankAccount: (accountNumber) => {
        if (!accountNumber) return true; // Optional field
        return accountNumber.trim().length >= 9 && accountNumber.trim().length <= 18;
    },

    // Validate faculty role
    isValidFacultyRole: (role) => {
        const validRoles = ["faculty", "hod", "language_teacher", "lab_assistant", "principal"];
        return validRoles.includes(role);
    },

    // Validate user role
    isValidUserRole: (role) => {
        const validRoles = ["admin", "student", "faculty", "hod", "language_teacher", "lab_assistant", "principal"];
        return validRoles.includes(role);
    },

    // Validate designation
    isValidDesignation: (designation) => {
        return designation && designation.trim().length > 0;
    },

    // Validate department
    isValidDepartment: (department) => {
        return department && department.trim().length > 0;
    },

    // Validate subject
    isValidSubject: (subject) => {
        return subject && subject.trim().length > 0;
    },

    // Validate qualification
    isValidQualification: (qualification) => {
        return qualification && qualification.trim().length > 0;
    },

    // Validate experience (non-negative number)
    isValidExperience: (experience) => {
        const exp = Number(experience);
        return exp >= 0 && !isNaN(exp);
    },

    // Validate language specialization
    isValidLanguage: (language) => {
        const validLanguages = ["English", "Telugu", "Hindi", "Sanskrit", "French"];
        return language && validLanguages.includes(language);
    },

    // Validate date of birth (must be in past and reasonable age)
    isValidDateOfBirth: (dob) => {
        const date = new Date(dob);
        const today = new Date();
        const age = today.getFullYear() - date.getFullYear();
        return age >= 18 && age <= 70 && date < today;
    },

    // Validate joining date (must be in past)
    isValidJoiningDate: (joiningDate) => {
        const date = new Date(joiningDate);
        const today = new Date();
        return date <= today;
    },

    // Validate gender
    isValidGender: (gender) => {
        const validGenders = ["Male", "Female", "Other"];
        return validGenders.includes(gender);
    },

    // Validate faculty request body
    validateFacultyInput: (data) => {
        const errors = [];

        // Required fields
        if (!data.fullName || data.fullName.trim().length === 0) {
            errors.push("Full Name is required");
        }

        if (!data.email || !validators.isValidEmail(data.email)) {
            errors.push("Valid email is required");
        }

        if (!data.phone || !validators.isValidPhone(data.phone)) {
            errors.push("Valid 10-digit phone number is required");
        }

        if (!data.gender || !validators.isValidGender(data.gender)) {
            errors.push("Valid gender is required");
        }

        if (!data.dateOfBirth || !validators.isValidDateOfBirth(data.dateOfBirth)) {
            errors.push("Valid date of birth is required (age 18-70)");
        }

        if (!data.employeeId || !validators.isValidEmployeeId(data.employeeId)) {
            errors.push("Valid employee ID is required");
        }

        if (!data.department || !validators.isValidDepartment(data.department)) {
            errors.push("Department is required");
        }

        if (!data.designation || !validators.isValidDesignation(data.designation)) {
            errors.push("Designation is required");
        }

        if (!data.subject || !validators.isValidSubject(data.subject)) {
            errors.push("Subject is required");
        }

        if (!data.qualification || !validators.isValidQualification(data.qualification)) {
            errors.push("Qualification is required");
        }

        if (!validators.isValidExperience(data.experience)) {
            errors.push("Valid experience (non-negative number) is required");
        }

        if (!data.joiningDate || !validators.isValidJoiningDate(data.joiningDate)) {
            errors.push("Valid joining date is required");
        }

        // Optional but validated if provided
        if (data.aadhaarNumber && !validators.isValidAadhaar(data.aadhaarNumber)) {
            errors.push("Invalid Aadhaar number (12 digits required)");
        }

        if (data.panNumber && !validators.isValidPAN(data.panNumber)) {
            errors.push("Invalid PAN number");
        }

        if (data.bankDetails) {
            if (data.bankDetails.accountNumber && !validators.isValidBankAccount(data.bankDetails.accountNumber)) {
                errors.push("Invalid bank account number");
            }
            if (data.bankDetails.ifscCode && !validators.isValidIFSC(data.bankDetails.ifscCode)) {
                errors.push("Invalid IFSC code");
            }
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }
};

module.exports = validators;
