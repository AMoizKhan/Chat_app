# Chat App

A **WhatsApp-style** real-time chat application with support for **text**, **photos**, and **videos**. Built with **Next.js**, **TypeScript**, **Tailwind CSS**, **Socket.io**, and **MongoDB**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Running the App](#running-the-app)
- [File Upload (Photos & Videos)](#file-upload-photos--videos)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)

---

## Features

| Feature | Description |
|--------|-------------|
| **Real-time chat** | Instant messaging powered by Socket.io WebSockets. |
| **Rooms** | Create and join multiple chat rooms. |
| **Online status** | See who is currently online in the sidebar. |
| **Real-time notifications** | Toasts when someone joins/leaves a room or when you receive a message in another room. |
| **Typing indicators** | See when others are typing in the current room. |
| **Photo & video sharing** | Attach images or videos to messages (WhatsApp-style). Optional caption. |
| **Media in chat** | Images show as thumbnails (click to open); videos are playable inline. |

---

## Tech Stack

- **Next.js 16** — App Router, API routes, React server/client components
- **TypeScript** — Type-safe codebase
- **Tailwind CSS 4** — Styling
- **Socket.io** — Real-time bidirectional communication (custom Node server)
- **MongoDB** — Database
- **Mongoose** — ODM for MongoDB

---

## Prerequisites

- **Node.js** 18+
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))
- **npm** (or yarn/pnpm)

---

## Setup

### 1. Install dependencies

```bash
cd chat-app
npm install
```

### 2. Configure environment

Copy the example env file and set your MongoDB URI:

```bash
cp .env.example .env.local
```

Edit `.env.local` and set:

```env
MONGODB_URI=mongodb://localhost:27017/chat-app
```

- **Local MongoDB:** `mongodb://localhost:27017/chat-app`
- **MongoDB Atlas:** `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/chat-app?retryWrites=true&w=majority`

Ensure MongoDB is running (or your Atlas cluster is reachable) before starting the app.

### 3. (Optional) Create uploads folder

Uploaded files are stored in `public/uploads/`. The folder is created automatically on first upload. To create it beforehand:

```bash
mkdir -p public/uploads
```

---

## Running the App

### Development

Starts the custom server (Next.js + Socket.io) in development mode:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Enter a username to join, then create or select a room and start chatting.

### Production

```bash
npm run build
npm start
```

The app runs on the port set in `PORT` (default `3000`).

---

## File Upload (Photos & Videos)

The app supports **photo and video** attachments in messages, similar to WhatsApp.

### How it works

1. Click the **attach** (📎) button next to the message input.
2. Choose an **image** or **video** from your device.
3. Optionally add a **caption** (text).
4. Click **Send**. The file is uploaded, then the message (with optional caption) is saved and broadcast in real time.

### Supported formats

| Type  | Formats | Max size |
|-------|---------|----------|
| Image | JPEG, PNG, GIF, WebP | 10 MB |
| Video | MP4, WebM, MOV        | 50 MB |

### Storage

- Files are uploaded via **POST `/api/upload`** and stored under **`public/uploads/`**.
- Each file is saved with a unique name (UUID + original extension).
- Messages store the **URL** (e.g. `/uploads/abc-123.jpg`) and **type** (`image` or `video`).
- Files in `public/uploads/` are served as static assets by Next.js.

### Security notes (production)

- For production, consider storing files in **cloud storage** (e.g. S3, Cloudinary) and saving only the URL in the database.
- Add **authentication** and **authorization** so only allowed users can upload and view media.
- You can keep using the same API shape; only the upload implementation (and optionally the URL format) would change.

---

## API Reference

### Rooms

| Method | Endpoint       | Description        |
|--------|----------------|--------------------|
| GET    | `/api/rooms`   | List all rooms     |
| POST   | `/api/rooms`   | Create a room      |
|        | Body: `{ "name": "Room name" }` | |

### Messages

| Method | Endpoint       | Description |
|--------|----------------|-------------|
| GET    | `/api/messages?roomId=<id>` | Get messages for a room (latest 100) |
| POST   | `/api/messages` | Send a message |
|        | Body: `{ "roomId", "userId", "username", "text" }` or with `"attachment": { "url", "type", "filename?" }` | |

### Users

| Method | Endpoint       | Description |
|--------|----------------|-------------|
| POST   | `/api/users`   | Register / get user by username |
|        | Body: `{ "username": "alice" }` | |

### Upload

| Method | Endpoint       | Description |
|--------|----------------|-------------|
| POST   | `/api/upload`  | Upload a photo or video (multipart form with `file`). Returns `{ url, type, filename }`. |

---

## Project Structure

```
chat-app/
├── server.js                 # Custom Node server: Next.js + Socket.io
├── public/
│   └── uploads/               # Uploaded photos and videos (created on first upload)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── messages/     # GET/POST messages
│   │   │   ├── rooms/        # GET/POST rooms
│   │   │   ├── upload/       # POST file upload
│   │   │   └── users/        # POST register user
│   │   ├── layout.tsx
│   │   ├── page.tsx          # Main chat UI (login + chat)
│   │   └── globals.css
│   ├── components/
│   │   └── chat/
│   │       ├── CreateRoomModal.tsx
│   │       ├── MessageInput.tsx   # Text + attach photo/video
│   │       ├── MessageList.tsx    # Messages + image/video display
│   │       ├── NotificationToast.tsx
│   │       ├── OnlineStatus.tsx
│   │       └── RoomList.tsx
│   ├── context/
│   │   └── SocketContext.tsx # Socket.io client provider
│   ├── lib/
│   │   └── mongodb.ts        # MongoDB connection helper
│   └── models/
│       ├── Message.ts        # Message schema (text + optional attachment)
│       ├── Room.ts
│       └── User.ts
├── .env.local                # MONGODB_URI (use your real URI)
├── .env.example
└── README.md
```

---

## Environment Variables

| Variable     | Description                          | Example                    |
|-------------|--------------------------------------|----------------------------|
| `MONGODB_URI` | MongoDB connection string (required) | `mongodb://localhost:27017/chat-app` |
| `PORT`        | Server port (optional)               | `3000`                     |
| `HOSTNAME`    | Hostname (optional)                  | `localhost`                |

Replace the dummy `MONGODB_URI` in `.env.local` with your real MongoDB connection string before running the app.
