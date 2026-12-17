import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import StudentPicker from "../components/StudentPicker";

const emptyBook = { title: "", author: "", category: "", isbn: "", availableCopies: 1 };
const emptyIssue = { studentId: "", bookId: "", dueAt: "" };

function Library() {
    const [user] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    });
    const isStudent = user?.role === "student";
    const canManage = ["admin", "super_admin", "librarian"].includes(user?.role);
    const [books, setBooks] = useState([]);
    const [students, setStudents] = useState([]);
    const [loans, setLoans] = useState([]);
    const [form, setForm] = useState(emptyBook);
    const [issueForm, setIssueForm] = useState(emptyIssue);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [message, setMessage] = useState("");

    const loadBooks = async () => {
        try {
            if (isStudent) {
                const loanResponse = await api.get("/enterprise/library-loans/me");
                setBooks([]);
                setStudents([]);
                setLoans(loanResponse.data?.data || []);
            } else if (canManage) {
                const [bookResponse, studentResponse, loanResponse] = await Promise.all([
                    api.get("/enterprise/books"),
                    api.get("/students"),
                    api.get("/enterprise/library-loans")
                ]);
                setBooks(bookResponse.data?.data || []);
                setStudents((Array.isArray(studentResponse.data) ? studentResponse.data : []).filter((student) => student.status === "active"));
                setLoans(loanResponse.data?.data || []);
            } else {
                const bookResponse = await api.get("/enterprise/books");
                setBooks(bookResponse.data?.data || []);
                setStudents([]);
                setLoans([]);
            }
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to load library books.");
        }
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadBooks();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredBooks = useMemo(() => books.filter((book) =>
        [book.bookId, book.title, book.author, book.category, book.isbn].filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(search.toLowerCase()))
    ), [books, search]);

    const summary = useMemo(() => ({
        titles: books.length,
        copies: books.reduce((sum, book) => sum + Number(book.availableCopies || 0) + Number(book.issuedCopies || 0), 0),
        issued: books.reduce((sum, book) => sum + Number(book.issuedCopies || 0), 0),
        available: books.reduce((sum, book) => sum + Number(book.availableCopies || 0), 0)
    }), [books]);

    const addBook = async (event) => {
        event.preventDefault();
        try {
            await api.post("/enterprise/books", form);
            setForm(emptyBook);
            setShowForm(false);
            setMessage("Book added successfully.");
            await loadBooks();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to add book.");
        }
    };

    const issueBook = async (event) => {
        event.preventDefault();
        try {
            await api.post("/enterprise/library-loans", issueForm);
            setIssueForm(emptyIssue);
            setMessage("Book issued successfully.");
            await loadBooks();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to issue book.");
        }
    };

    const returnBook = async (loanId) => {
        try {
            await api.patch(`/enterprise/library-loans/${loanId}/return`);
            setMessage("Book return recorded.");
            await loadBooks();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to return book.");
        }
    };

    return (
        <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="rounded-3xl border border-emerald-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-emerald-500/10">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div><p className="text-sm uppercase tracking-[0.35em] text-emerald-300/80">Library Management</p><h1 className="mt-3 text-4xl font-bold">Digital book inventory</h1><p className="mt-3 text-slate-300">Track titles, unique book IDs, copies, authors, and availability.</p></div>
                        {canManage && <button onClick={() => setShowForm((value) => !value)} className="rounded-2xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950">{showForm ? "Close form" : "Add book"}</button>}
                    </div>
                </header>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[["Titles", summary.titles], ["Total copies", summary.copies], ["Issued", summary.issued], ["Available", summary.available]].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-slate-900/80 p-5"><p className="text-sm text-slate-400">{label}</p><p className="mt-2 text-3xl font-bold text-emerald-300">{value}</p></div>)}</div>
                {canManage && showForm && <form onSubmit={addBook} className="grid gap-4 rounded-3xl border border-white/10 bg-slate-900/80 p-6 md:grid-cols-2">
                    {[["title", "Book name"], ["author", "Author"], ["category", "Category"], ["isbn", "ISBN"]].map(([name, placeholder]) => <input key={name} name={name} value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} placeholder={placeholder} required={name === "title" || name === "author"} className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />)}
                    <input type="number" min="1" name="availableCopies" value={form.availableCopies} onChange={(event) => setForm({ ...form, availableCopies: event.target.value })} placeholder="Number of copies" className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />
                    <button className="rounded-2xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950">Save book</button>
                </form>}
                {canManage && <form onSubmit={issueBook} className="grid gap-4 rounded-3xl border border-white/10 bg-slate-900/80 p-6 md:grid-cols-4">
                    <StudentPicker
                        students={students}
                        value={issueForm.studentId}
                        onChange={(studentId) => setIssueForm({ ...issueForm, studentId })}
                        placeholder="Search or choose a student"
                        required
                    />
                    <select value={issueForm.bookId} onChange={(event) => setIssueForm({ ...issueForm, bookId: event.target.value })} required className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3">
                        <option value="">Select available book</option>
                        {books.filter((book) => Number(book.availableCopies) > 0).map((book) => <option key={book._id} value={book._id}>{book.title} ({book.availableCopies} available)</option>)}
                    </select>
                    <input type="date" value={issueForm.dueAt} onChange={(event) => setIssueForm({ ...issueForm, dueAt: event.target.value })} className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />
                    <button className="rounded-2xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950">Issue book</button>
                </form>}
                {message && <p className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 px-4 py-3 text-cyan-200">{message}</p>}
                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                    <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search book ID, name, author, category, or ISBN" className="mb-6 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />
                    <div className="overflow-x-auto"><table className="w-full text-left"><thead className="border-b border-white/10 text-sm text-slate-400"><tr><th className="p-3">Book ID</th><th className="p-3">Book name</th><th className="p-3">Author</th><th className="p-3">Category</th><th className="p-3">ISBN</th><th className="p-3">Available</th><th className="p-3">Issued</th></tr></thead><tbody>{filteredBooks.map((book) => <tr key={book._id} className="border-b border-white/5"><td className="p-3 font-semibold text-emerald-300">{book.bookId || "Pending ID"}</td><td className="p-3">{book.title}</td><td className="p-3 text-slate-300">{book.author}</td><td className="p-3 text-slate-300">{book.category || "General"}</td><td className="p-3 text-slate-400">{book.isbn || "-"}</td><td className="p-3">{book.availableCopies || 0}</td><td className="p-3">{book.issuedCopies || 0}</td></tr>)}</tbody></table></div>
                </section>
                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                    <h2 className="mb-4 text-xl font-semibold">Book issues</h2>
                    <div className="overflow-x-auto"><table className="w-full text-left"><thead className="border-b border-white/10 text-sm text-slate-400"><tr>{!isStudent && <><th className="p-3">Student</th><th className="p-3">Roll number</th><th className="p-3">Course / year / section</th></>}<th className="p-3">Book</th><th className="p-3">Due</th><th className="p-3">Fine</th><th className="p-3">Status</th>{canManage && <th className="p-3">Action</th>}</tr></thead><tbody>{loans.map((loan) => <tr key={loan._id} className="border-b border-white/5">{!isStudent && <><td className="p-3">{loan.studentId?.name || "Student record unavailable"}</td><td className="p-3">{loan.studentId?.rollNumber || "-"}</td><td className="p-3">{[loan.studentId?.course, loan.studentId?.year, loan.studentId?.section].filter(Boolean).join(" / ") || "-"}</td></>}<td className="p-3">{loan.bookId?.title || "Book unavailable"}</td><td className="p-3">{loan.dueAt ? new Date(loan.dueAt).toLocaleDateString() : "-"}</td><td className="p-3">Rs. {Number(loan.fineAmount || 0).toLocaleString("en-IN")}</td><td className="p-3">{loan.status}</td>{canManage && <td className="p-3">{loan.status === "issued" && <button onClick={() => returnBook(loan._id)} className="text-cyan-300 hover:text-cyan-100">Record return</button>}</td>}</tr>)}</tbody></table></div>
                </section>
            </div>
        </main>
    );
}

export default Library;