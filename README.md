
# Fleet Fuel Consumption Tracker

A web-based fleet management system designed to monitor vehicles, record fuel usage, and analyze fuel consumption.

## Project Overview

The Fleet Fuel Consumption Tracker helps fleet managers monitor vehicle fuel usage, maintain fuel records, and identify vehicles with high fuel consumption. Drivers can also participate in recording fuel information.

## Technologies Used

### Frontend
- Next.js
- React
- TypeScript
- Supabase Authentication

### Backend
- Python
- Django
- Django REST Framework
- Gunicorn

### Database and Hosting
- Supabase PostgreSQL
- Vercel (Frontend)
- Render (Backend)
- GitHub (Version Control)

## Main Features

- User authentication and login
- Password recovery
- Vehicle management
- Fuel log management
- Fuel consumption monitoring
- Fleet dashboard
- Analytics and reporting
- Driver management

## Project Structure

```text
fleet-fuel-tracker/
├── config/
├── fuel/
├── frontend/
│   ├── app/
│   │   ├── dashboard/
│   │   ├── login/
│   │   ├── signup/
│   │   └── reset-password/
│   └── ...
├── requirements.txt
├── manage.py
└── README.md
```

## Live Application

- **Frontend:** https://fleet-fuel-tracher.vercel.app
- **Backend API:** https://fleet-fuel-backend-ih5h.onrender.com
- **GitHub Repository:** https://github.com/Jeangh14/Fleet-fuel-tracher

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Jeangh14/Fleet-fuel-tracher.git
cd Fleet-fuel-tracker
```

### 2. Set up the Django backend

Create and activate a virtual environment:

```bash
python -m venv venv
```

On Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables in a `.env` file.

Run database migrations:

```bash
python manage.py migrate
```

Start the backend:

```bash
python manage.py runserver
```

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend environment variables in `frontend/.env.local`.

Start the frontend:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Environment Variables

Configure these variables using your own credentials. Never commit secret keys or passwords to GitHub.

### Frontend

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_API_URL=
```

### Backend

Configure the Django secret key, database connection, allowed hosts, and CORS settings in your backend environment.

## Project Purpose

This project demonstrates the development of a full-stack fleet management application integrating a web frontend, REST API, database, and authentication system.

## Author

**Jean Paul MUNYEMANA**

## License

This project was developed for academic purposes.
