Watch My Bus — Complete package (Admin login + Dashboard + ETA + Student + Driver)

Run:
1. unzip
2. cd watch-my-bus-complete
3. npm install
4. npm run dev
5. Open http://localhost:5173

Notes:
- Admin sign-up requires the secret in .env (VITE_ADMIN_SECRET). Admin login is normal email/password.
- Use Admin -> Routes to add routes and stops with etaFromStart (minutes).
- Create drivers, buses, assign them under Admin -> Assign. Driver Start Trip will set startedAt and push live location.
- Student selects a bus in Student App to see live location and ETA/Remaining times for each stop (based on startedAt and etaFromStart).
- This is a frontend-only React + Firebase RTDB build. Make sure your RTDB rules allow appropriate reads/writes during testing.
