# TypeMaster Feature & Test Checklist

## Implemented
- [x] Responsive landing page
- [x] Timed typing test (15/30/60/120 seconds)
- [x] Easy, Medium and Hard passages
- [x] Live character feedback, WPM and accuracy
- [x] Result summary
- [x] JWT registration/login
- [x] PostgreSQL result persistence
- [x] Personal history and summary
- [x] Performance chart
- [x] Community leaderboard
- [x] Environment template and Git ignore rules

## Manual verification before GitHub push
- [ ] Create database and execute database/schema.sql
- [ ] Configure backend/.env
- [ ] `cd backend && npm install && npm run dev`
- [ ] Confirm http://localhost:4000/api/health returns database connected
- [ ] `cd frontend && npm install && npm run dev`
- [ ] Complete 15-second test and confirm timer ends
- [ ] Check correct and incorrect character colours
- [ ] Register a new account
- [ ] Complete a test while signed in
- [ ] Confirm result appears in analytics history
- [ ] Confirm leaderboard shows saved best WPM
- [ ] Test mobile-width layout
- [ ] `npm run build` in frontend
- [ ] Check `git status` and confirm no `.env` or credentials are staged
