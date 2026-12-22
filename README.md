# DevTrack

A full-stack MERN application for task management and bug tracking, featuring JWT authentication and automated backend testing.

## Live Demo

https://devtrack-frontend-seven.vercel.app

## Features

- User registration and login
- JWT-based authentication
- Create, update and delete tasks
- Task status and priority management
- Search, filter and sort tasks
- Due date tracking
- Kanban board
- Dashboard statistics
- Responsive interface

## Technology Stack

- Frontend: React, Vite, Axios
- Backend: Node.js, Express.js
- Database: MongoDB Atlas, Mongoose
- Authentication: JWT, bcrypt
- Testing: Jest, Supertest
- Deployment: Vercel and Render

## Architecture

React Frontend (Vercel)
        |
        v
Express REST API (Render)
        |
        v
MongoDB Atlas

## Project Structure

- frontend/ — React application
- backend/ — Express API, models, controllers and tests

## Local Setup

### Prerequisites

- Node.js
- npm
- MongoDB database

### Clone the Repository

```bash
git clone https://github.com/Rushikesh0110/DevTrack.git
cd DevTrack
```

### Backend Setup

```bash
cd backend
npm install
```

Create a .env file inside the backend folder:

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_secret
CLIENT_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

### Frontend Setup

Open another terminal:

```bash
cd ~/DevTrack/frontend
npm install
```

Create a .env file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5001/api
```

Start the frontend:

```bash
npm run dev
```

Open http://localhost:5173

## API Endpoints

- POST /api/auth/register
- POST /api/auth/login
- GET /api/tasks
- POST /api/tasks
- PUT /api/tasks/:id
- DELETE /api/tasks/:id

## Automated Testing

```bash
cd backend
npm test
```

The backend includes 35 automated tests.

## Deployment

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

## Known Limitations

- Free-tier backend hosting may experience cold starts.
- The application requires an internet connection for its hosted database.

## Author

Rushikesh Babar
