require("dotenv").config();
const mongoose = require("mongoose");
const LibraryBook = require("../models/LibraryBook");

const demoBooks = [
    ["Clean Code", "Robert C. Martin", "Software Engineering", "9780132350884"],
    ["The Pragmatic Programmer", "Andrew Hunt", "Programming", "9780135957059"],
    ["Java: The Complete Reference", "Herbert Schildt", "Java", "9781260440232"],
    ["Python Crash Course", "Eric Matthes", "Python", "9781718502703"],
    ["Computer Networking", "James F. Kurose", "Computer Networks", "9780136681557"],
    ["Operating System Concepts", "Abraham Silberschatz", "Operating System", "9781119800361"],
    ["Artificial Intelligence: A Modern Approach", "Stuart Russell", "Artificial Intelligence", "9780134610993"],
    ["Learning Web Design", "Jennifer Niederst Robbins", "HTML and Web", "9781491960202"],
    ["Database System Concepts", "Abraham Silberschatz", "Database", "9780078022159"],
    ["Data Structures and Algorithms", "Michael T. Goodrich", "Data Structures", "9781118771334"],
    ["Engineering Mechanics", "R. C. Hibbeler", "Mechanical", "9780133918922"],
    ["Fundamentals of Electric Circuits", "Charles K. Alexander", "Electrical", "9780078028229"]
];

const run = async () => {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
    await mongoose.connect(process.env.MONGO_URI);
    for (const [title, author, category, isbn] of demoBooks) {
        await LibraryBook.findOneAndUpdate(
            { isbn },
            { $set: { title, author, category, isbn, availableCopies: 5, issuedCopies: 0, status: "available" } },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );
    }
    console.log(`Demo library ready: ${demoBooks.length} named books with generated IDs.`);
};

run().catch((error) => {
    console.error("Demo library seed failed:", error.message);
    process.exitCode = 1;
}).finally(async () => {
    await mongoose.disconnect();
});
