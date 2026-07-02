require("dotenv").config();
const mongoose = require("mongoose");
const { seedDemoStudents } = require("../services/demoStudentSeeder");

const run = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is required");
        }

        await mongoose.connect(process.env.MONGO_URI);
        const result = await seedDemoStudents();

        console.log(`Demo student seed complete: ${result.totalCount} records available.`);
        console.log(`Created: ${result.createdCount}, Updated: ${result.updatedCount}, Matched: ${result.matchedCount}`);
    } catch (error) {
        console.error("Demo student seed failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

run();
