# 🚀 AstroX – Voice-First AI Space Exploration

AstroX is an interactive, voice-first space exploration and learning platform designed to make exploring the universe more accessible and engaging.

It combines an interactive space experience with an AI-powered assistant that helps users navigate the website through voice commands and understand astronomy-related topics through conversational AI.

## 🌌 Key Features

### 1. Voice-First Navigation
- Navigate website sections using natural voice commands.
- Open pages such as Home, Explore Space and Earth.
- Designed to make website navigation easier and more interactive.

### 2. AI-Powered Space Assistant
- Ask astronomy and space-related questions.
- Get conversational explanations powered by the Google Gemini API.
- Supports English, Hindi and Hinglish interactions.

### 3. Interactive Space Exploration
- Explore space-related content through an interactive website.
- Experience visual elements and 3D space representations.
- Learn about space in an engaging way.

### 4. Conversational Experience
- Interact with the assistant using voice and text.
- Combine website navigation with astronomy-related questions.
- Get a more natural learning experience.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | HTML, CSS |
| 3D Visualization | Three.js |
| Backend | Node.js, Express.js |
| AI Integration | Google Gemini API |
| API Communication | REST API |
| Deployment Setup | Docker, Docker Compose, Nginx |

## 📁 Project Structure

```text
AstroX/
│
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   └── ...
│
├── server/
│   ├── server.js
│   └── .env.example
│
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── .dockerignore
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

Make sure you have:

- Node.js 22 or later
- npm
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/vinitagiri28/AstroX-voice-first.git
cd AstroX-voice-first
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server` folder.

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
```

Replace the placeholder with your own Gemini API key.

### 4. Start the Backend

```bash
node server/server.js
```

### 5. Start the Frontend

Open another terminal in the project directory:

```bash
npm run dev
```

Open the local URL displayed by Vite.

## 🐳 Docker Deployment

AstroX includes Docker support for running the frontend and backend as separate services.

### Prerequisites

- Docker Desktop
- Docker Compose

### 1. Configure Backend Environment

Create `server/.env` using `server/.env.example` as a reference.

Add your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
```

### 2. Build and Run

From the project root:

```bash
docker compose up --build
```

### 3. Open AstroX

Visit:

```text
http://localhost:8080
```

### 4. Stop Containers

```bash
docker compose down
```

## 🔗 Backend API

The Express backend provides:

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/agent` | POST | Assistant/agent interaction |
| `/api/ask` | POST | AI question and answer interaction |

The frontend communicates with the backend through API requests.

## 🔐 Environment Variables

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Authenticates requests to the Gemini API |
| `PORT` | Backend server port (default: 5000) |

**Security:** Never commit actual `.env` files or API keys to GitHub. Use environment variables for sensitive configuration.

## 🎯 Project Objective

The objective of AstroX is to create a more accessible and engaging way to explore space through voice-first interaction, interactive visual experiences and AI-powered astronomy learning.

## 👩‍💻 Team

Developed as a collaborative project by the AstroX team.

## 📜 License

No license has been specified yet.