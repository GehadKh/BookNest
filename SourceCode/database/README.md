# BookNest Database

## Overview

BookNest uses PostgreSQL 18.7 as its relational database
management system.

Database name: booknest_db

## Database Tables

| Table | Description |
|---|---|
| app_users | User accounts and roles |
| books | Book catalog, prices, and stock quantities |
| orders | Customer orders and transaction history |
| order_items | Individual items included in each order |
| book_questions | Customer questions and admin answers |

## Database Backup

File: booknest_db_backup.dump

Format: PostgreSQL Custom Format

The backup includes the database schema, demonstration
data, primary keys, foreign keys, unique constraints,
indexes, and sequences.

## Restore Instructions

1. Install PostgreSQL.
2. Open pgAdmin.
3. Create an empty database named booknest_db.
4. Right-click the new database and select Restore.
5. Select Custom as the backup format.
6. Select booknest_db_backup.dump.
7. Click Restore.

Alternatively, use the following command:

```powershell
pg_restore -U postgres -h localhost -p 5432 -d booknest_db --no-owner --exit-on-error booknest_db_backup.dump
```

Run this command from the database folder with PostgreSQL
command-line tools available.

## Backup Verification

The backup was successfully restored into a separate
test database on December 6, 2026.

The restored data was verified as follows:

| Data | Count |
|---|---:|
| User accounts | 7 |
| Books | 7 |
| Book questions | 4 |
| Orders | 5 |
| Order items | 7 |
| Total stock quantity | 114 |

## Security Notes

- All included user accounts are demonstration accounts.
- User passwords are stored as BCrypt hashes.
- Database credentials must not be committed to GitHub.
- The backend uses the DB_PASSWORD environment variable.
- The demonstration database is intended for local
  development and academic evaluation, not production.