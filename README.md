# Daily Tasks App

> *"Make things easy, just by writing them"* — made by Arpit

A clean, relaxing 3-quadrant daily task manager with user authentication and real-time cloud sync built with React, Vite, Tailwind CSS, and Supabase.

## Features
- **Calming Entry Page:** Minimal white and soft light-blue design with quick Login and Register access.
- **3-Quadrant Dashboard:**
  - **Most Important** (top full-width section)
  - **Less Important** (bottom-left)
  - **Can be skipped today** (bottom-right)
- **Full Task Management:** Add unlimited one-liner tasks, tick off completed items, edit inline, and delete anytime.
- **Drag-and-Drop:** Move tasks within or between quadrants with automatic re-numbering starting from 1.
- **Persistent Backend:** Every change is saved directly to Supabase PostgreSQL with Row Level Security (RLS) so each user only sees their own tasks.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS
- **Backend & Auth:** Supabase (PostgreSQL + Supabase Auth)
- **Hosting:** Vercel

## Local Setup
1. Clone the repository:
   ```bash
   git clone [https://github.com/ArpitSahu72/daily-tasks-app.git](https://github.com/ArpitSahu72/daily-tasks-app.git)
   cd daily-tasks-app
