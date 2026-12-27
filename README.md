# TypeMaster – Smart Typing Speed & Accuracy Analyzer

A full-stack typing practice application built with React, Vite, Node.js, Express and PostgreSQL.

## Features
- Timed typing tests: 15, 30, 60 and 120 seconds
- Easy, Medium and Hard passages
- Live WPM, accuracy, correct/incorrect character feedback
- Results summary with net/gross WPM
- JWT registration and login
- Saved typing history and personal best
- Performance analytics chart
- Global leaderboard
- Responsive dark interface

## Requirements
- Node.js 20+
- PostgreSQL 14+

## 1. Database setup
Create a PostgreSQL database:
```sql
CREATE DATABASE typemaster;
```
Then execute `database/schema.sql` against that database.

## 2. Configure backend
```bash
cd backend
copy .env.example .env
npm install
```
Edit `backend/.env` and set your PostgreSQL username/password and a long random JWT_SECRET.

## 3. Start backend
```bash
npm run dev
```
Backend runs at http://localhost:4000.

## 4. Start frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite (normally http://localhost:5173).

## Demo without an account
The typing test can be used without signing in. Sign in or register to save scores, view personal history and appear on the leaderboard.

## API overview
- `GET /api/health`
- `GET /api/passages?difficulty=easy`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (JWT)
- `POST /api/results` (JWT)
- `GET /api/results/history` (JWT)
- `GET /api/results/summary` (JWT)
- `GET /api/leaderboard`

## Security notes
- Never commit `.env` or real credentials.
- Change the default JWT secret before use.
- Passwords are hashed with bcrypt.
- JWT-protected routes validate the bearer token.
