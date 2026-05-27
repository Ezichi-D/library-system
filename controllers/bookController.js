const Book = require("../models/Book");
const Student = require("../models/Student");
const LibraryAttendant = require("../models/LibraryAttendant");

// Helper: build populate query for a book
const populateBook = (query) =>
  query
    .populate("authors", "name bio")
    .populate("borrowedBy", "name email studentId")
    .populate("issuedBy", "name staffId");

// POST /books
const createBook = async (req, res) => {
  try {
    const { title, isbn, authors } = req.body;

    if (!authors || !Array.isArray(authors) || authors.length === 0) {
      return res.status(400).json({ success: false, message: "At least one author ID is required" });
    }

    // Prevent duplicate ISBN
    if (isbn) {
      const existing = await Book.findOne({ isbn });
      if (existing) {
        return res.status(400).json({ success: false, message: "A book with this ISBN already exists" });
      }
    }

    const book = await Book.create({ title, isbn, authors });
    const populated = await populateBook(Book.findById(book._id));
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// GET /books — with pagination and search
const getAllBooks = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const { search, status } = req.query;

    // Build filter
    const filter = {};
    if (status && ["IN", "OUT"].includes(status.toUpperCase())) {
      filter.status = status.toUpperCase();
    }
    if (search) {
      filter.title = { $regex: search, $options: "i" };
    }

    const total = await Book.countDocuments(filter);
    const books = await populateBook(
      Book.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
    );

    // Add overdue flag and optionally filter by author name search
    let results = books.map((b) => b.toObject());
    if (search) {
      // Also match by author name
      const byAuthor = results.filter((b) =>
        b.authors.some((a) => a.name.toLowerCase().includes(search.toLowerCase()))
      );
      // Merge unique results
      const ids = new Set(results.map((b) => b._id.toString()));
      byAuthor.forEach((b) => {
        if (!ids.has(b._id.toString())) results.push(b);
      });
    }

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      count: results.length,
      data: results,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /books/:id
const getBookById = async (req, res) => {
  try {
    const book = await populateBook(Book.findById(req.params.id));
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }

    const bookData = book.toObject();

    // If book is OUT, include borrowing details explicitly
    const response = { success: true, data: bookData };
    if (bookData.status === "OUT") {
      response.borrowingDetails = {
        student: bookData.borrowedBy,
        attendant: bookData.issuedBy,
        returnDate: bookData.returnDate,
        isOverdue: bookData.isOverdue,
      };
    }

    res.status(200).json(response);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /books/:id
const updateBook = async (req, res) => {
  try {
    const { title, isbn, authors } = req.body;

    // Check duplicate ISBN if changing it
    if (isbn) {
      const existing = await Book.findOne({ isbn, _id: { $ne: req.params.id } });
      if (existing) {
        return res.status(400).json({ success: false, message: "A book with this ISBN already exists" });
      }
    }

    const book = await populateBook(
      Book.findByIdAndUpdate(
        req.params.id,
        { title, isbn, authors },
        { new: true, runValidators: true }
      )
    );

    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }
    res.status(200).json({ success: true, data: book });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// DELETE /books/:id
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }
    if (book.status === "OUT") {
      return res.status(400).json({ success: false, message: "Cannot delete a book that is currently borrowed" });
    }
    await book.deleteOne();
    res.status(200).json({ success: true, message: "Book deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /books/:id/borrow
const borrowBook = async (req, res) => {
  try {
    const { studentId, attendantId, returnDate } = req.body;

    if (!studentId || !attendantId || !returnDate) {
      return res.status(400).json({
        success: false,
        message: "studentId, attendantId, and returnDate are required",
      });
    }

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }
    if (book.status === "OUT") {
      return res.status(400).json({ success: false, message: "Book is already borrowed" });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    const attendant = await LibraryAttendant.findById(attendantId);
    if (!attendant) {
      return res.status(404).json({ success: false, message: "Library attendant not found" });
    }

    const parsedReturnDate = new Date(returnDate);
    if (isNaN(parsedReturnDate.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid return date format" });
    }
    if (parsedReturnDate <= new Date()) {
      return res.status(400).json({ success: false, message: "Return date must be in the future" });
    }

    book.status = "OUT";
    book.borrowedBy = student._id;
    book.issuedBy = attendant._id;
    book.returnDate = parsedReturnDate;
    await book.save();

    const updatedBook = await populateBook(Book.findById(book._id));
    res.status(200).json({
      success: true,
      message: "Book borrowed successfully",
      data: updatedBook,
      borrowingDetails: {
        student,
        attendant,
        returnDate: book.returnDate,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /books/:id/return
const returnBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: "Book not found" });
    }
    if (book.status === "IN") {
      return res.status(400).json({ success: false, message: "Book is not currently borrowed" });
    }

    const wasOverdue = book.returnDate && new Date() > new Date(book.returnDate);

    book.status = "IN";
    book.borrowedBy = null;
    book.issuedBy = null;
    book.returnDate = null;
    await book.save();

    const updatedBook = await populateBook(Book.findById(book._id));
    res.status(200).json({
      success: true,
      message: wasOverdue ? "Book returned successfully (was overdue)" : "Book returned successfully",
      wasOverdue,
      data: updatedBook,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /books/overdue — Bonus: list overdue books
const getOverdueBooks = async (req, res) => {
  try {
    const overdueBooks = await populateBook(
      Book.find({ status: "OUT", returnDate: { $lt: new Date() } }).sort({ returnDate: 1 })
    );
    res.status(200).json({ success: true, count: overdueBooks.length, data: overdueBooks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createBook,
  getAllBooks,
  getBookById,
  updateBook,
  deleteBook,
  borrowBook,
  returnBook,
  getOverdueBooks,
};
