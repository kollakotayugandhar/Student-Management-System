const Student = require("../models/Student");
const User = require("../models/User");

const generateUniqueRollNumber = async () => {
    let rollNumber;
    let isTaken = true;

    while (isTaken) {
        rollNumber = Student.generateRollNumber();
        const [student, user] = await Promise.all([
            Student.findOne({ rollNumber }),
            User.findOne({ rollNumber })
        ]);
        isTaken = Boolean(student || user);
    }

    return rollNumber;
};

module.exports = { generateUniqueRollNumber };