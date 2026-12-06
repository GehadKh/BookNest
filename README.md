# BookNest

BookNest is a responsive online bookstore developed as an
individual project for the Web Design and Programming course.

The application provides an integrated shopping experience
for customers and a dedicated management dashboard for
administrators.

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript
- React
- Material UI (MUI)
- Vite

### Backend
- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- Hibernate
- Maven Wrapper

### Database
- PostgreSQL 18.7

## Main Features

### Guest Features

- Browse the book catalog.
- Search books by title, author, or topic.
- Filter books by category.
- View book details and availability.
- Read product questions and answers.
- Add books to a local shopping cart.
- Register or sign in.

### Customer Features

- Secure registration and login.
- Personalized shopping cart.
- Add, remove, and update cart items.
- Place orders.
- Automatic stock updates after checkout.
- View personal order history with transaction dates.
- Submit questions about books.
- View administrator answers.

### Administrator Features

- Secure administrator authentication.
- Role-based access control.
- Administrative dashboard.
- View catalog and inventory statistics.
- Add new books.
- Modify product stock quantities.
- View customer questions.
- Respond to and edit answers.
- Filter answered and unanswered questions.

### User Interface

- Responsive design for different screen sizes.
- Light and dark modes.
- Persistent theme preference.
- Material UI components.
- Loading and empty states.
- Form validation.
- Success and error notifications.
- Session expiration handling.

## Backend Architecture

The backend follows a layered architecture:

| Layer | Responsibility |
|---|---|
| Controller | Handles REST API requests |
| Service | Implements business logic |
| Repository | Handles database operations |
| Entity | Represents database entities |
| DTO | Transfers and validates data |
| Security | Handles authentication and authorization |
| Exception | Provides centralized error handling |

## Project Structure

```text
BookNest/
├── README.md
└── SourceCode/
    ├── backend/
    │   ├── .mvn/
    │   ├── src/
    │   ├── mvnw
    │   ├── mvnw.cmd
    │   └── pom.xml
    ├── frontend/
    │   ├── public/
    │   ├── src/
    │   ├── index.html
    │   ├── package.json
    │   ├── package-lock.json
    │   └── vite.config.js
    └── database/
        ├── booknest_db_backup.dump
        └── README.md
```

## Database Design

The PostgreSQL database contains five main tables:

- app_users
- books
- orders
- order_items
- book_questions

The database uses primary keys, foreign keys, unique
constraints, indexes, and relationships to maintain
data integrity.

The supplied backup contains demonstration data for
academic evaluation.

## Prerequisites

Install the following software before running the project:

- Java Development Kit (JDK) 21
- Node.js 22.12 or later in the 22.x release line
- npm
- PostgreSQL 18
- pgAdmin (optional)

An independent Maven installation is not required because
the project includes Maven Wrapper.

## Installation and Setup

### 1. Database Setup

Start PostgreSQL and create an empty database named:

```text
booknest_db
```

Restore the supplied backup file:

```text
SourceCode/database/booknest_db_backup.dump
```

The backup can be restored using pgAdmin or pg_restore.

See SourceCode/database/README.md for detailed instructions.

### 2. Backend Setup

Open PowerShell in the project root directory.

Navigate to the backend folder:

```powershell
cd SourceCode\backend
```

Set the PostgreSQL password for the current session:

```powershell
$env:DB_PASSWORD = "YOUR_POSTGRESQL_PASSWORD"
```

The default database configuration is:

| Setting | Value |
|---|---|
| Host | localhost |
| Port | 5432 |
| Database | booknest_db |
| Username | postgres |
| Backend Port | 8080 |

If your PostgreSQL configuration is different, update:

```text
src/main/resources/application.properties
```

Start the backend:

```powershell
.\mvnw.cmd spring-boot:run
```

The backend runs at:

```text
http://localhost:8080
```

### 3. Frontend Setup

Open a second PowerShell window in the project root.

Navigate to the frontend folder:

```powershell
cd SourceCode\frontend
```

Install dependencies:

```powershell
npm.cmd install
```

Start the development server:

```powershell
npm.cmd run dev
```

Open the URL displayed by Vite, normally:

```text
http://127.0.0.1:5173
```

The Vite development server forwards API requests to
the Spring Boot backend on port 8080.

## Build Commands

### Backend

From the backend directory:

```powershell
.\mvnw.cmd clean package
```

### Frontend

From the frontend directory:

```powershell
npm.cmd run build
```

## Demo Accounts

The restored database includes the following demonstration
accounts for local testing and academic evaluation.

| Role | Username | Password |
|---|---|---|
| Customer | testcustomer | BookNest123! |
| Administrator | bookadmin | AdminBook123! |

### Customer Account

Use this account to explore the shopping cart, checkout,
order history, and product questions.

### Administrator Account

Use this account to access the admin dashboard, add books,
manage stock quantities, and respond to customer questions.

These accounts are intended exclusively for local
demonstration and academic evaluation.

Do not reuse these passwords in production environments.

## Security

BookNest implements:

- BCrypt password hashing.
- Session-based authentication.
- Spring Security authorization.
- Customer and administrator roles.
- CSRF protection.
- Backend input validation.
- Protected administrator endpoints.
- Customer-specific order history.
- Environment-based database password configuration.

Database passwords must never be committed to GitHub.

## Order Processing

When a customer places an order, the backend:

1. Validates the requested items and quantities.
2. Checks product availability.
3. Calculates the total using database prices.
4. Creates the order and its associated items.
5. Updates product stock quantities.
6. Saves the transaction in the customer's order history.

Order processing uses database transactions to maintain
data consistency.

BookNest demonstrates order placement and does not
integrate a real payment gateway.

## Testing

Functional testing was performed for:

- User registration and login.
- Authentication and role-based authorization.
- Book search and category filtering.
- Shopping cart operations and account isolation.
- Checkout and stock validation.
- Personal order history.
- Product questions and administrator answers.
- Administrator product and stock management.
- API validation and exception handling.
- Session expiration handling.
- Responsive layouts.
- Light and dark modes.
- Database backup and restoration.

The database backup was successfully restored into a
separate test database.

## Project Status

The main application features have been implemented
and functionally tested.

BookNest is intended for educational and demonstration
purposes rather than production deployment.

## Academic Information

Course: Web Design and Programming

Project: BookNest - Online Bookstore

Project Type: Individual Project

Year: 2026

## Book Cover Illustrations

All book cover illustrations are AI-generated, unofficial designs created for educational demonstration purposes. They are not official publisher covers.