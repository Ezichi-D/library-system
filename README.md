# 📚 School Library Management API

A RESTful API built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)** for managing a school library system.

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js (v18+)
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas))

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/school-library-management-api.git
cd school-library-management-api

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret

# 4. Start the server
npm run dev      # development (nodemon)
npm start        # production
```

The server runs on `http://localhost:3000` by default.

---

## 🗄️ Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/school-library` |
| `JWT_SECRET` | JWT signing secret | *(required)* |
| `JWT_EXPIRES_IN` | JWT expiry | `7d` |

---

## 📁 Project Structure

```
library-system/
├── config/
│   └── db.js                  # MongoDB connection
├── controllers/
│   ├── authorController.js
│   ├── bookController.js
│   ├── studentController.js
│   └── attendantController.js
├── middleware/
│   ├── auth.js                # JWT authentication
│   ├── validate.js            # express-validator rules
│   └── errorHandler.js        # Global error handler
├── models/
│   ├── Author.js
│   ├── Book.js
│   ├── Student.js
│   └── LibraryAttendant.js
├── routes/
│   ├── authorRoutes.js
│   ├── bookRoutes.js
│   ├── studentRoutes.js
│   └── attendantRoutes.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

---

## 📖 API Documentation

**Base URL:** `http://localhost:3000`

All responses follow this structure:
```json
{
  "success": true | false,
  "data": { ... }   // or "message" on error
}
```

---

### 👤 Authors

#### `POST /authors` — Create an author
```json
// Request Body
{
  "name": "Chinua Achebe",
  "bio": "Nigerian novelist and poet"
}

// Response 201
{
  "success": true,
  "data": {
    "_id": "664a...",
    "name": "Chinua Achebe",
    "bio": "Nigerian novelist and poet",
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

#### `GET /authors` — Get all authors
```json
// Response 200
{
  "success": true,
  "count": 2,
  "data": [ { ... }, { ... } ]
}
```

#### `GET /authors/:id` — Get a single author
#### `PUT /authors/:id` — Update an author
#### `DELETE /authors/:id` — Delete an author

---

### 📘 Books

#### `POST /books` — Create a book
```json
// Request Body
{
  "title": "Things Fall Apart",
  "isbn": "978-0-385-47454-2",
  "authors": ["664a1234...", "664a5678..."]
}
```

#### `GET /books` — Get all books (with pagination & search)
```
Query Parameters:
  ?page=1          Page number (default: 1)
  ?limit=10        Results per page (default: 10)
  ?search=achebe   Search by title or author name
  ?status=OUT      Filter by status (IN | OUT)
```

```json
// Response 200
{
  "success": true,
  "total": 25,
  "page": 1,
  "pages": 3,
  "count": 10,
  "data": [ { ... } ]
}
```

#### `GET /books/:id` — Get a single book

**When book status is `"OUT"`**, the response includes extra borrowing details:
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "title": "Things Fall Apart",
    "status": "OUT",
    "authors": [ { "name": "Chinua Achebe" } ],
    "borrowedBy": { "name": "John Doe", "studentId": "STU001" },
    "issuedBy": { "name": "Jane Smith", "staffId": "STF001" },
    "returnDate": "2026-06-01T00:00:00.000Z",
    "isOverdue": false
  },
  "borrowingDetails": {
    "student": { "name": "John Doe", "email": "john@school.edu", "studentId": "STU001" },
    "attendant": { "name": "Jane Smith", "staffId": "STF001" },
    "returnDate": "2026-06-01T00:00:00.000Z",
    "isOverdue": false
  }
}
```

#### `PUT /books/:id` — Update a book
#### `DELETE /books/:id` — Delete a book *(cannot delete if currently borrowed)*

---

### 📤 Borrow a Book — `POST /books/:id/borrow`

```json
// Request Body
{
  "studentId": "664b1111...",
  "attendantId": "664b2222...",
  "returnDate": "2026-06-01"
}

// Response 200
{
  "success": true,
  "message": "Book borrowed successfully",
  "data": { ... },
  "borrowingDetails": {
    "student": { ... },
    "attendant": { ... },
    "returnDate": "2026-06-01T00:00:00.000Z"
  }
}
```

**Rules:**
- Book must have `status: "IN"`
- `returnDate` must be a future date
- Student and Attendant must exist

---

### 📥 Return a Book — `POST /books/:id/return`

```json
// No request body needed

// Response 200
{
  "success": true,
  "message": "Book returned successfully",
  "wasOverdue": false,
  "data": { ... }
}
```

**Rules:**
- Book must have `status: "OUT"`
- Clears `borrowedBy`, `issuedBy`, `returnDate`

---

### 🎓 Students

#### `POST /students` — Create a student
```json
{
  "name": "John Doe",
  "email": "john@school.edu",
  "studentId": "STU2026001"
}
```

#### `GET /students` — Get all students
#### `GET /students/:id` — Get a single student

---

### 🏫 Library Attendants

#### `POST /attendants` — Create an attendant
```json
{
  "name": "Mrs. Jane Smith",
  "staffId": "STF001"
}
```

#### `GET /attendants` — Get all attendants

---

### ⚠️ Overdue Books — `GET /books/overdue`

Returns all books currently borrowed past their return date.

```json
{
  "success": true,
  "count": 3,
  "data": [ { ... } ]
}
```

---

## ✅ Bonus Features Implemented

| Feature | Status |
|---------|--------|
| Pagination (`?page` & `?limit`) | ✅ |
| Search by title or author name (`?search`) | ✅ |
| Filter by status (`?status=IN/OUT`) | ✅ |
| Duplicate ISBN prevention | ✅ |
| Validation middleware (express-validator) | ✅ |
| Overdue books endpoint | ✅ |
| JWT authentication middleware | ✅ |
| Global error handler | ✅ |
| Virtual `isOverdue` field on Book | ✅ |

---

## 🔐 Authentication (Bonus)

A JWT `protect` middleware is available in `middleware/auth.js`. To protect any route:

```js
const { protect } = require("../middleware/auth");
router.post("/books", protect, bookValidation, createBook);
```

Include the token in the `Authorization` header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 🧪 Testing with Postman

Import the following base URL: `http://localhost:3000`

**Suggested test flow:**
1. `POST /authors` → save `authorId`
2. `POST /books` (use `authorId`) → save `bookId`
3. `POST /students` → save `studentId`
4. `POST /attendants` → save `attendantId`
5. `POST /books/:bookId/borrow` (pass `studentId`, `attendantId`, `returnDate`)
6. `GET /books/:bookId` → see populated borrowing details
7. `POST /books/:bookId/return` → book back to "IN"
8. `GET /books/overdue` → check overdue books

---

## 📜 License

MIT
