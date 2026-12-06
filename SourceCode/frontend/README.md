# BookNest Frontend

A responsive online bookstore interface built with React
and Material UI, connected to the BookNest Spring Boot REST API.

## Technologies

- HTML5
- CSS3
- JavaScript
- React
- Material UI
- Vite

## Features

- Responsive book catalog.
- Book search and category filtering.
- Book details and cover images.
- User registration and login.
- Role-based user interface.
- Personalized shopping cart.
- Checkout and order placement.
- Customer order history.
- Product questions and answers.
- Administrator dashboard.
- Product and stock management.
- Light and dark modes.
- Persistent theme preference.
- Loading, error, and empty states.
- Session expiration handling.

## Project Structure

```text
frontend/
├── public/
│   └── images/
├── src/
│   ├── utils/
│   │   └── apiErrors.js
│   ├── AdminDashboard.jsx
│   ├── AdminQuestions.jsx
│   ├── App.jsx
│   ├── AuthDialog.jsx
│   ├── BookQuestions.jsx
│   ├── OrderHistory.jsx
│   ├── main.jsx
│   └── styles.css
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

## Run Locally

1. Start PostgreSQL.
2. Start the Spring Boot backend on port 8080.
3. Open PowerShell in the frontend directory.
4. Install dependencies:

```powershell
npm.cmd install
```

5. Start the development server:

```powershell
npm.cmd run dev
```

6. Open the local address displayed by Vite, normally:

```text
http://127.0.0.1:5173
```

## Production Build

```powershell
npm.cmd run build
```

The generated build files are stored in the dist directory.

## API Integration

The frontend communicates with the Spring Boot backend
through REST API endpoints.

The Vite development proxy forwards /api requests to:

```text
http://localhost:8080
```

Authentication uses server-side sessions and CSRF protection.

Shopping cart data and theme preferences are stored in
browser local storage. User accounts, books, orders,
questions, and answers are stored in PostgreSQL.

## Responsive Design

The interface supports mobile, tablet, and desktop screens
using Material UI components and responsive CSS.

## Testing

Functional testing covered authentication, catalog browsing,
shopping cart operations, checkout, order history, product
questions, administrator operations, responsive layouts,
theme switching, and error handling.

## Notes

The node_modules and dist directories are generated locally
and are not included in the source code submission.

BookNest is an academic demonstration project and does
not integrate a real payment gateway.