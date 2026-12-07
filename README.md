
<div align="center">

# ⚡ AgentFlow
### Your Intelligent AI Automation Platform

**Build intelligent AI agents. Automate workflows. Connect AI to the tools you use.**

<p>
  <img src="https://img.shields.io/badge/MERN-Stack-3C873A?style=for-the-badge" alt="MERN Stack" />
  <img src="https://img.shields.io/badge/LangChain-AI-1C3C3C?style=for-the-badge" alt="LangChain" />
  <img src="https://img.shields.io/badge/LangGraph-Agent_Workflows-7C3AED?style=for-the-badge" alt="LangGraph" />
  <img src="https://img.shields.io/badge/MCP-Tool_Integration-2563EB?style=for-the-badge" alt="MCP" />
</p>

<p>
  <a href="#-overview">Overview</a> •
  <a href="#-features">Features</a> •
  <a href="#-screenshots">Screenshots</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-getting-started">Getting Started</a>
</p>

</div>

---

## 🚀 Overview

**AgentFlow** is a powerful AI automation platform built with modern web development and AI technologies. It provides an interactive AI chat experience, a custom AI agents builder, and intelligent workflow automation—helping users create AI-powered solutions for everyday tasks.

With **LangChain, LangGraph, and the Model Context Protocol (MCP)**, AgentFlow connects AI agents to external tools and services, enabling them to do more than just generate text.

## ✨ Features

- 💬 **Interactive AI Chat** — Chat with AI through a modern, responsive interface.
- 🤖 **Custom AI Agents Builder** — Create and configure agents with custom instructions, knowledge, and tools.
- 🔄 **AI-Powered Automation** — Build intelligent workflows to streamline repetitive tasks.
- 🔌 **MCP Integration** — Connect AI agents with external tools and services through the Model Context Protocol.
- 🧠 **Agentic Workflows** — Orchestrate multi-step AI tasks with LangGraph.
- 📎 **File & Attachment Support** — Work with uploaded documents and supported file content.
- 📧 **Email Integration** — Enable AI-assisted email reading and sending with approval flows.
- 📅 **Calendar Integration** — Support calendar reading and event creation with approval flows.
- 🔐 **Authentication** — Secure user authentication with Firebase.
- 💳 **Subscription Billing** — Razorpay payment integration.
- 🎨 **Modern Dashboard UI** — Clean dashboard experience powered by Shadcn UI.
- ⚡ **State Management** — Predictable application state using Redux Toolkit.


## 🖼️ Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <b>Login Page</b><br/>
      <img src="docs/screenshots/login.png" alt="AgentFlow Login Page" width="100%" />
    </td>
    <td align="center" width="50%">
      <b>Home Dashboard</b><br/>
      <img src="docs/screenshots/home.png" alt="AgentFlow Home Dashboard" width="100%" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>Create AI Agent</b><br/>
      <img src="docs/screenshots/create-agent.png" alt="AgentFlow Create AI Agent" width="100%" />
    </td>
    <td align="center" width="50%">
      <b>Chat With AI Agent</b><br/>
      <img src="docs/screenshots/chat-agent.png" alt="AgentFlow AI Agent Chat" width="100%" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>Agent Dashboard</b><br/>
      <img src="docs/screenshots/agents-dashboard.png" alt="AgentFlow Agents Dashboard" width="100%" />
    </td>
    <td align="center" width="50%">
      <b>Integrations</b><br/>
      <img src="docs/screenshots/integrations.png" alt="AgentFlow Integrations" width="100%" />
    </td>
  </tr>
</table>


## 🛠️ Tech Stack

### Frontend
- **React.js** — UI library
- **Vite** — Frontend tooling
- **Redux Toolkit** — State management
- **React Router** — Client-side routing
- **Shadcn UI** — Reusable UI components
- **Tailwind CSS** — Utility-first styling
- **Lucide React** — Icons

### Backend
- **Node.js** — JavaScript runtime
- **Express.js** — Backend API framework
- **MongoDB** — NoSQL database
- **Mongoose** — MongoDB object modeling
- **Firebase Admin SDK** — Authentication verification

### AI & Automation
- **LangChain** — LLM application framework
- **LangGraph** — Stateful agent and workflow orchestration
- **Model Context Protocol (MCP)** — External tool integration
- **Groq** — LLM inference
- **Tavily** — Web search integration

### Services & Integrations
- **Razorpay** — Payment and subscription integration
- **Google APIs** — Gmail and Google Calendar integration
- **Cloudinary** — File and attachment storage
- **Firebase** — Authentication

## 🧱 Architecture

```mermaid
flowchart TD
    U[User] --> FE[React + Vite Frontend]
    FE --> RT[Redux Toolkit]
    FE --> API[Express REST API]
    API --> AUTH[Firebase Authentication]
    API --> DB[(MongoDB)]
    API --> LG[LangChain + LangGraph]
    LG --> LLM[Groq LLM]
    LG --> MCP[MCP Server]
    MCP --> WEB[Tavily Web Search]
    MCP --> G[Google APIs: Gmail / Calendar]
    API --> CL[Cloudinary Attachments]
    API --> PAY[Razorpay Payments]
```

## 📂 Project Structure

```text
AgentFlow/
├── backend/
│   ├── config/          # Database and service configuration
│   ├── controllers/     # Request handlers
│   ├── models/          # Mongoose models
│   ├── routes/          # API routes
│   ├── middleware/      # Authentication and other middleware
│   ├── mcp/             # MCP client and server
│   ├── services/        # Business logic and integrations
│   └── server.js        # Backend entry point
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/          # Store and app configuration
│       ├── components/   # Shared UI components
│       ├── features/     # Feature modules
│       ├── pages/        # Application pages
│       ├── hooks/        # Custom React hooks
│       └── lib/          # Utilities
│
├── docs/
│   └── screenshots/      # README screenshots
│
└── README.md
```

> The structure above is a high-level example. Adjust it to match the actual folders in your repository.

## ⚙️ Getting Started

Follow these steps to run AgentFlow locally.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/) (LTS recommended)
- npm
- [MongoDB](https://www.mongodb.com/) (local or Atlas)
- [Git](https://git-scm.com/)

### 1. Clone the repository

```bash
git clone https://github.com/yeasin-riyad/Agent-Flow.git
cd Agent-Flow
```

### 2. Install dependencies

Backend:

```bash
cd backend
npm install
```

Frontend:

```bash
cd ../frontend
npm install
```

### 3. Configure environment variables

Create a `.env` file in the `backend/` directory. Add the environment variables required by your setup:

```env
# Server
PORT=8000
FRONTEND_URL=http://localhost:5173

# Database
MONGODB_URI=your_mongodb_connection_string

# AI
GROQ_API_KEY=your_groq_api_key
TAVILY_API_KEY=your_tavily_api_key

# Firebase Admin
FIREBASE_SERVICE_ACCOUNT=your_service_account_json

# Google OAuth / APIs
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:8000/api/integrations/google/callback

# Token Encryption
GOOGLE_TOKEN_ENCRYPTION_KEY=your_token_encryption_key

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

Create a `.env` file in `frontend/`:

```env
VITE_API_URL=http://localhost:8000/api
```

> **Security:** Never commit `.env` files, Firebase service-account credentials, API keys, OAuth secrets, or payment secrets. Use environment variables in your deployment provider.

> Environment variable names may differ based on your implementation. Check your backend and frontend configuration before running.

### 4. Run the application

Start the backend (from `backend/`):

```bash
npm run dev
```

Start the frontend (from `frontend/`):

```bash
npm run dev
```

Open the frontend URL printed by Vite—typically:

```text
http://localhost:5173
```

## 🔐 Integrations & Approval

AgentFlow can connect AI agents to external services and tools. For sensitive actions—such as sending emails, creating calendar events, or publishing content—use an explicit user approval step before execution.

## 🌱 Roadmap

- [x] Interactive AI chat
- [x] Custom AI agents builder
- [x] LangChain and LangGraph integration
- [x] MCP-based tool integration
- [x] Google integrations (Gmail / Calendar)
- [x] File attachment support
- [x] Razorpay payment integration
- [ ] Visual workflow builder
- [ ] More third-party integrations
- [ ] Agent templates and marketplace
- [ ] Advanced workflow monitoring

> Update the roadmap to reflect the current implementation status of your project.

## 🤝 Contributing

Contributions, ideas, and feedback are welcome!

1. Fork the repository.
2. Create a feature branch:

   ```bash
   git checkout -b feature/your-feature
   ```

3. Commit your changes:

   ```bash
   git commit -m "feat: add your feature"
   ```

4. Push your branch:

   ```bash
   git push origin feature/your-feature
   ```

5. Open a Pull Request.

## 📄 License

This project is currently not associated with a specified license. Add a `LICENSE` file if you intend to distribute it as open-source software.

## 👨‍💻 Author

**Md. Yeasin Mazumder**

- GitHub: (https://github.com/yeasin-riyad)
- Email: mazumderyeasin98@gmail.com

---

<div align="center">

### ⭐ If you like AgentFlow, consider giving it a star!

**Built with ❤️ using MERN Stack and AI technologies.**

</div>
