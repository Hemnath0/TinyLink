# TinyLink

## About
TinyLink is a URL shortener that lets you create custom short links and track their performance. It's built to be simple but functional, with a clean dashboard for managing your links.

The app supports **SQLite** for local development (no setup needed) and **PostgreSQL** for production. The UI is styled to look professional and clean, similar to tools like Bitly.

## Features
- **Create Short Links**: Turn long URLs into short, manageable codes.
- **Custom Codes**: Choose your own short code (e.g., `/mysite`).
- **Dashboard**: View all your links, click counts, and stats in one place.
- **Stats**: Detailed view for each link.
- **Responsive**: Works great on phones, tablets, and laptops.

## Tech Stack
- **Backend**: Node.js, Express.js
- **Frontend**: EJS (Templating), Vanilla CSS
- **Database**: SQLite (Local), PostgreSQL (Production)
- **Testing**: Jest, Supertest

## How to Run

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Start the App**:
    ```bash
    npm run dev
    ```

3.  **Open in Browser**:
    Visit [http://localhost:3001]

## Project Structure
- `server.js`: The main entry point of the application.
- `routes/`: Contains the API and page logic.
- `views/`: The HTML templates (EJS) for the frontend.
- `public/`: CSS styles and client-side JavaScript.
- `data.db`: The local database file (SQLite).

## Deployment
1.  **GitHub Account**: Push your code to a GitHub repository.
2.  **Neon Account**: Sign up at [neon.tech](https://neon.tech) to get a free Postgres database.

## Step 1: Set up Database (Neon Postgres)
1.  Create a new project in Neon.
2.  Copy the **Connection String** (it looks like `postgres://user:pass@...`).
3.  You will need this for the `DATABASE_URL` environment variable in the steps below.

## Render (Recommended for Node/Express)
Render is great for Node.js apps.

1.  Sign up at [render.com](https://render.com).
2.  Click **New +** -> **Web Service**.
3.  Connect your GitHub repository.
4.  **Settings**:
    - **Name**: `tinylink` (or whatever you want)
    - **Region**: Closest to you
    - **Branch**: `main`
    - **Runtime**: `Node`
    - **Build Command**: `npm install`
    - **Start Command**: `npm start`
5.  **Environment Variables** (Scroll down):
    - Key: `DATABASE_URL`
    - Value: (Paste your Neon connection string)
    - Key: `BASE_URL`
    - Value: (Leave empty for now, or paste your Render URL once you know it, e.g., `https://tinylink.onrender.com`)
6.  Click **Create Web Service**.
