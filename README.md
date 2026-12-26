# Workit

A freelance marketplace where clients post gigs, freelancers pitch their work, and both sides track delivery through shared milestones.

**[Open Workit](https://workit-neon.vercel.app/)** · [How it works](#how-it-works) · [Tech stack](#tech-stack) · [Run locally](#run-locally)

## How it works

| Stage | For clients | For freelancers |
| --- | --- | --- |
| Discover | Publish a brief with a budget. | Search gigs, filter by budget, and save promising projects. |
| Hire | Compare proposals and choose a freelancer. | Showcase your portfolio, submit a bid, and track its status. |
| Collaborate | Set milestones with due dates and amounts. | Discuss details in chat and submit work for review. |
| Review | Approve a milestone or request changes. | Track feedback and resubmit revised work. |

Each assigned gig has a shared milestone list, so both sides can see what’s in progress, what needs review, and what’s been approved. Direct messages keep the conversation going, and real-time notifications let freelancers know when they’re hired.

## Tech stack

| Area | Technologies |
| --- | --- |
| [Frontend](./Workit-Frontend) | React 19, Vite, React Router, Tailwind CSS |
| State and data fetching | Redux Toolkit, TanStack Query, Axios |
| [Backend](./Workit-Backend) | Node.js, Express, MongoDB, Mongoose |
| Authentication | Clerk |
| Real-time updates | Socket.IO |

## Run locally

Use Node.js 22.12 or newer, npm, a running MongoDB instance (local or [Atlas](https://www.mongodb.com/atlas)), and a [Clerk development application](https://dashboard.clerk.com/).

### 1. Install dependencies

```bash
git clone https://github.com/Surya1087/Workit.git
cd Workit
npm ci --prefix Workit-Backend
npm ci --prefix Workit-Frontend
```

### 2. Configure the app

Copy the environment templates from the repository root.

```bash
cp Workit-Backend/.env.example Workit-Backend/.env
cp Workit-Frontend/.env.example Workit-Frontend/.env
```

Use keys from the same Clerk development application in both files.

| File | Setting | What to use |
| --- | --- | --- |
| `Workit-Backend/.env` | `MONGODB_URI` | Keep the default for local MongoDB or enter your Atlas connection string. |
| `Workit-Backend/.env` | `CLERK_SECRET_KEY` | Your Clerk secret key. Keep it on the server. |
| `Workit-Frontend/.env` | `VITE_CLERK_PUBLISHABLE_KEY` | Your Clerk publishable key. |

The templates pair the frontend on port `5173` with the backend on port `5000`. If you change either port, update the matching URL in the other app’s environment file.

### 3. Start both services

Open two terminals in the repository root. Start the backend in the first.

```bash
npm run dev --prefix Workit-Backend
```

Start the frontend in the second.

```bash
npm run dev --prefix Workit-Frontend
```

Open [Workit on localhost](http://localhost:5173). To explore both sides of a gig, post one from a client account and use a second account in a private browser window to submit a proposal.
