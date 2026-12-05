# Loan Department Management System

A full-stack professional loan department management web application built with Django REST Framework + React.

## Tech Stack

### Backend
- Django 4.2 + Django REST Framework
- PostgreSQL
- JWT Authentication (SimpleJWT)
- django-filter, drf-yasg (Swagger)
- Excel/PDF export (openpyxl, reportlab)

### Frontend
- React 18 + Vite
- Tailwind CSS (Dark Blue + Orange theme)
- React Router v6
- Zustand (state management)
- Recharts (charts)
- Axios (HTTP client)
- Lucide React (icons)
- react-hot-toast (notifications)

## Features

### Authentication & Security
- JWT-based login/refresh
- Role-based access control (Admin, Employee, Super Admin)
- Protected API routes
- Password hashing & validation
- Secure file uploads

### Role Capabilities

**Admin**
- View all users and loan files
- Filter loans by user, bank/NBFC, status, date
- Dashboard with KPIs and charts
- Manage users, institutions, loan statuses
- Export reports to Excel/PDF
- View activity logs

**Employee**
- Personal dashboard with loan statistics
- CRUD own loan files only
- Upload customer documents
- Search/filter own loans
- Profile management

### Core Modules
- Loan Application Management
- Customer Management
- Bank/NBFC Management
- Document Upload
- Status History Tracking
- Notes/Comments on Loans
- Activity Logs
- Report Export (Excel/PDF)

## Installation

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 14+

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
.\venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your database credentials

# Run migrations
python manage.py makemigrations accounts institutions loans documents shared
python manage.py migrate

# Seed sample data
python manage.py seed_data

# Create superuser (optional)
python manage.py createsuperuser

# Start development server
python manage.py runserver
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Access the Application

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000/api/
- Swagger Docs: http://localhost:8000/api/docs/
- Admin Panel: http://localhost:8000/admin/

## Default Credentials (after seeding)

| Role       | Email                | Password   |
|------------|----------------------|------------|
| Admin      | admin@loanmgmt.com   | Admin@123  |
| Employee 1 | emp1@loanmgmt.com    | Emp@123    |
| Employee 2 | emp2@loanmgmt.com    | Emp@123    |

## API Endpoints

### Authentication
- `POST /api/auth/login/` - Login
- `POST /api/auth/logout/` - Logout
- `POST /api/auth/refresh/` - Refresh token
- `GET /api/auth/profile/` - Get profile
- `PATCH /api/auth/profile/` - Update profile
- `POST /api/auth/change-password/` - Change password

### User Management (Admin)
- `GET /api/auth/users/` - List users
- `POST /api/auth/users/` - Create user
- `GET /api/auth/users/:id/` - Get user
- `PUT /api/auth/users/:id/` - Update user
- `DELETE /api/auth/users/:id/` - Delete user
- `POST /api/auth/reset-password/` - Reset user password

### Institutions
- `GET /api/institutions/` - List institutions
- `POST /api/institutions/` - Create institution (Admin)
- `GET /api/institutions/:id/` - Get institution
- `PUT /api/institutions/:id/` - Update institution (Admin)
- `DELETE /api/institutions/:id/` - Delete institution (Admin)

### Loans
- `GET /api/loans/` - List loans (own or all for admin)
- `POST /api/loans/` - Create loan
- `GET /api/loans/:id/` - Loan detail
- `PUT /api/loans/:id/` - Update loan
- `DELETE /api/loans/:id/` - Delete loan
- `PATCH /api/loans/:id/status/` - Update status
- `GET /api/loans/:id/notes/` - List notes
- `POST /api/loans/:id/notes/` - Add note
- `GET /api/loans/dashboard/stats/` - Dashboard statistics

### Documents
- `GET /api/documents/` - List documents
- `POST /api/documents/` - Upload document
- `DELETE /api/documents/:id/` - Delete document

### Reports (Admin)
- `GET /api/shared/activity-logs/` - Activity logs
- `GET /api/shared/export/excel/?type=loans` - Export Excel
- `GET /api/shared/export/pdf/?type=loans` - Export PDF

## Project Structure

```
backend/
├── loan_management/          # Django project settings
│   ├── management/commands/  # Seed data command
│   ├── settings.py
│   ├── urls.py
│   └── admin.py
├── apps/
│   ├── accounts/            # Auth & user management
│   ├── institutions/        # Banks & NBFCs
│   ├── loans/               # Loan applications, customers
│   ├── documents/           # File uploads
│   └── shared/              # Activity logs, reports
├── .env.example
├── manage.py
└── requirements.txt

frontend/
├── src/
│   ├── components/
│   │   ├── ui/              # Reusable components
│   │   ├── layouts/         # Dashboard layout, sidebar
│   │   └── charts/          # Recharts components
│   ├── pages/
│   │   ├── auth/            # Login page
│   │   ├── user/            # Employee pages
│   │   └── admin/           # Admin pages
│   ├── services/            # API client
│   ├── store/               # Zustand stores
│   ├── hooks/               # Custom hooks
│   └── utils/               # Helpers
├── tailwind.config.js
└── package.json
```

## Theme Colors

- Dark Blue: `#0F172A` (bg-dark-900), `#1E293B` (bg-dark-800)
- Orange: `#F97316` (orange-500), `#EA580C` (orange-600)
```
Login Credentials:
  Super Admin: superadmin@loanmgmt.com / SuperAdmin@123
  Admin:       admin@loanmgmt.com / Admin@123
  Employee 1:  emp1@loanmgmt.com / Emp@123
  Employee 2:  emp2@loanmgmt.com / Emp@123
  Employee 3:  emp3@loanmgmt.com / Emp@123


  aman12@gmail.com
  pass--aman123456
  ```              