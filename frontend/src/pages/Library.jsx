import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

const emptyBook = { title: "", author: "", category: "", isbn: "", availableCopies: 1 };

function Library() {
    const [books, setBooks] = useState([]);
    const [form, setForm] = useState(emptyBook);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [message, setMessage] = useState("");

    const loadBooks = async () => {
        try {
            const response = await api.get("/enterprise/books");
            setBooks(response.data?.data || []);
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to load library books.");
        }
    };

    useEffect(() => { loadBooks(); }, []);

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

    return (
        <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
            <div className="mx-auto max-w-7xl space-y-8">
                <header className="rounded-3xl border border-emerald-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-emerald-500/10">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div><p className="text-sm uppercase tracking-[0.35em] text-emerald-300/80">Library Management</p><h1 className="mt-3 text-4xl font-bold">Digital book inventory</h1><p className="mt-3 text-slate-300">Track titles, unique book IDs, copies, authors, and availability.</p></div>
                        <button onClick={() => setShowForm((value) => !value)} className="rounded-2xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950">{showForm ? "Close form" : "Add book"}</button>
                    </div>
                </header>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[["Titles", summary.titles], ["Total copies", summary.copies], ["Issued", summary.issued], ["Available", summary.available]].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-slate-900/80 p-5"><p className="text-sm text-slate-400">{label}</p><p className="mt-2 text-3xl font-bold text-emerald-300">{value}</p></div>)}</div>
                {showForm && <form onSubmit={addBook} className="grid gap-4 rounded-3xl border border-white/10 bg-slate-900/80 p-6 md:grid-cols-2">
                    {[["title", "Book name"], ["author", "Author"], ["category", "Category"], ["isbn", "ISBN"]].map(([name, placeholder]) => <input key={name} name={name} value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} placeholder={placeholder} required={name === "title" || name === "author"} className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />)}
                    <input type="number" min="1" name="availableCopies" value={form.availableCopies} onChange={(event) => setForm({ ...form, availableCopies: event.target.value })} placeholder="Number of copies" className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />
                    <button className="rounded-2xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950">Save book</button>
                </form>}
                {message && <p className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 px-4 py-3 text-cyan-200">{message}</p>}
                <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
                    <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search book ID, name, author, category, or ISBN" className="mb-6 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3" />
                    <div className="overflow-x-auto"><table className="w-full text-left"><thead className="border-b border-white/10 text-sm text-slate-400"><tr><th className="p-3">Book ID</th><th className="p-3">Book name</th><th className="p-3">Author</th><th className="p-3">Category</th><th className="p-3">ISBN</th><th className="p-3">Available</th><th className="p-3">Issued</th></tr></thead><tbody>{filteredBooks.map((book) => <tr key={book._id} className="border-b border-white/5"><td className="p-3 font-semibold text-emerald-300">{book.bookId || "Pending ID"}</td><td className="p-3">{book.title}</td><td className="p-3 text-slate-300">{book.author}</td><td className="p-3 text-slate-300">{book.category || "General"}</td><td className="p-3 text-slate-400">{book.isbn || "-"}</td><td className="p-3">{book.availableCopies || 0}</td><td className="p-3">{book.issuedCopies || 0}</td></tr>)}</tbody></table></div>
                </section>
            </div>
        </main>
    );
}

export default Library;