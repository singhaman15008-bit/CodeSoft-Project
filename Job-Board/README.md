# Simple Job Board Project

A simple full-stack job board project using:
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js (`http` module)
- Database: In-memory arrays (for demo)

## Features Implemented
- Home page with welcome + featured jobs
- Job listings + search
- Job detail page
- Employer dashboard (post jobs)
- Candidate dashboard (apply for jobs)
- Job application form with resume file name input
- Email notifications simulation
- Basic authentication simulation
- Mobile responsive UI

## Run Locally

1. Open terminal in project folder:
   ```bash
   cd /Users/apple/Desktop/CodeSoft/Job-Board
   ```

2. If port `3000` is already in use, stop old process:
   ```bash
   lsof -ti :3000 | xargs kill -9
   ```

3. Start server:
   ```bash
   node server.js
   ```

4. Open in browser:
   ```
   http://localhost:3000
   ```

5. Optional quick API check (new terminal):
   ```bash
   curl http://localhost:3000/api/health
   curl http://localhost:3000/api/jobs
   ```

## Demo Login
- Employer: `employer@example.com` / `123456`
- Candidate: `candidate@example.com` / `123456`

## Notes
- Data resets when the server restarts.
- This is a beginner-friendly version aligned with your task screenshot.
