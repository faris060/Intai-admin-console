# INTAi Admin Console - User Manual

## 1. Introduction
Welcome to the **INTAi Admin Console**. This application provides a centralized, professional interface to monitor and manage visitors, users, system alerts, and overall activity within the INTAi ecosystem.

### Key Features
- **Dashboard Analytics**: Real-time daily metrics and charts.
- **Visitor Management**: Differentiate between Valid and Flagged visitors with actionable insights.
- **User Enrollment**: Comprehensive form and table interfaces for registered users.
- **System Audit**: Track changes and administrative actions through a detailed Audit Log.
- **System Settings & Backup**: Manage account details and ensure data safety with integrated backup solutions.
- **Dark/Light Mode Support**: A professional and responsive UI with INTAi emerald green branding.

---

## 2. Getting Started

### 2.1 Starting the System
1. Open your terminal/command prompt.
2. Navigate to the `intai-admin-console` directory.
3. Start the application by running:
   ```bash
   npm run dev
   ```
4. Open your web browser and go to: `http://localhost:3000`

### 2.2 Logging In
Upon accessing the console, you will be presented with a secure login screen. Use the following demo credentials (or your assigned administrative credentials):

- **Username**: `admin` (or `operator`)
- **Password**: `admin123`

*Note: For the demo environment, any username paired with the `admin123` password will grant full administrative access.*

---

## 3. General Interface Navigation

The INTAi Admin Console is designed with a responsive, modern interface. 

- **Sidebar Menu**: On the left side (or collapsed in a hamburger menu on mobile), you'll find navigation links to all core modules: Dashboard, Valid Visitors, Flagged Visitors, Enrolled Users, Audit Log, and Settings.
- **Dark/Light Mode**: Use the theme toggle (often located in the top navigation or sidebar) to switch between Light mode (optimized for daylight) and Dark mode (ideal for low-light environments).
- **Responsive Layout**: The console automatically adapts to Desktop, Tablet, and Mobile screens.

---

## 4. Core Modules

### 4.1 Dashboard
The **Dashboard** is your operations center.
- **Daily Metrics Chart**: Visualizes recent activity trends, system traffic, and flagged events. 
- Use the dashboard to get a quick, high-level overview of system status as soon as you log in.

### 4.2 Valid Visitors
The **Valid Visitors** module tracks authorized individuals.
- **View Records**: Browse ID-based visitor logs.
- **Enrollment Details**: Check the access history and specific profile parameters of valid guests.
- **Manage Entries**: Administrators have the capability to delete or modify visitor records if data corrections are needed.

### 4.3 Flagged Visitors
The **Flagged Visitors** module is crucial for security tracking.
- **Alerts**: Displays streamlined, high-priority alerts for unrecognized or flagged individuals.
- **Streamlined Details**: Provides quick access to incidents so security personnel can act swiftly.

### 4.4 Enrolled Users
The **Enrolled Users** module manages internal staff or registered personnel details.
- **User Table**: Displays an organized list of everyone registered in the system.
- **Personal Info Form**: Add or edit user details, managing their full personal information securely.

### 4.5 Audit Log
The **Audit Log** provides accountability and tracking for system events.
- **Clean Table Format**: Displays essential columns like timestamp, user action, and event details.
- Use this module to review who performed specific actions (e.g., deleted a record, updated a setting) and when.

### 4.6 Settings
The **Settings** module handles configuration and data preservation.
- **Account Info**: Review the current administrator's profile information.
- **Data Backup**: Initiate and manage system backups to ensure that visitor logs, audit records, and user enrollments are securely archived and can be restored if necessary.

---

## 5. Troubleshooting & Support

**The Application Will Not Start:**
- Ensure you have Node.js 18+ installed.
- Verify nothing else is running on port `3000`.
- Run `npm install` again if dependencies are missing, followed by `npm run dev:clean` to clear previous caches.

**Login Issues:**
- Ensure the Caps Lock key is not active. Double-check your credentials format.

**Display/UI Glitches:**
- Clear your browser's cache or attempt accessing the dashboard in an Incognito/Private window.
