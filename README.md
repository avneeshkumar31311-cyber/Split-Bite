# SplitBite

**Group order. Fairly settled.**

SplitBite is a student-first group food ordering and transparent bill-splitting platform. Friends, hostel roommates, or classmates can spin up a shared ordering room, add individual or shared dishes in real time, split taxes/fees/discounts deterministically to the exact paisa, and settle up via 1-tap UPI links.

> **Note:** SplitBite is a financial transparency layer—not a wallet, escrow service, or payment gateway. The host completes checkout with the food provider, and participants reimburse the host.

---

## Features

- **Guest & Registered Access:** Join any group order with a display name (no forced signup), or register to save your UPI ID and order history.
- **Live Shared Cart (Socket.IO):** Real-time item additions, quantity edits, shared dish splits (equal or custom weights), participant presence, and host cart locking.
- **Deterministic Bill Engine (`@splitbite/shared`):**
  - All monetary math uses **integer paise** (`1 INR = 100 paise`)—zero floating-point drift.
  - Proportional GST & discounts; configurable **Proportional** or **Equal** delivery/packaging/platform fees.
  - **Hamilton Largest Remainder** rounding with deterministic tie-breaking so `sum(participantTotals) === grandTotalPaise`.
- **Immutable Bill Snapshots & Settlements:** Finalizing creates a versioned `BillSnapshot` in PostgreSQL and generates `Settlement` rows (`PENDING` → `CLAIMED_PAID` → `CONFIRMED` / `DISPUTED`) with UPI deep-links (`upi://pay?...`) and QR codes.
- **Demo Mode & Swiggy Food MCP Adapter:** Works out of the box with seeded student-friendly restaurants and a prominent **DEMO MODE** banner; configurable for a live Swiggy Food MCP server via `SWIGGY_MODE` and `SWIGGY_MCP_URL`.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Zustand, TanStack Query, Socket.IO Client, Lucide React, `qrcode.react`
- **Backend:** Node.js, TypeScript, Express.js, Socket.IO, Prisma ORM, PostgreSQL, Zod, JWT, `bcryptjs`, Helmet, CORS, Express Rate Limit, `@modelcontextprotocol/sdk`
- **Shared:** TypeScript package (`@splitbite/shared`) with Zod schemas, Socket/API types, currency helpers, and `splitEngine.ts`
- **Testing:** Vitest & Supertest

---

## Project Structure

```
SplitBite/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # DemoModeBanner, StatusBadge, VegBadge
│       ├── hooks/           # useRoomSocket
│       ├── layouts/         # AppLayout (responsive top + mobile bottom nav)
│       ├── pages/           # All 19 application pages
│       ├── services/        # Typed REST API client
│       └── store/           # Zustand auth & room stores
├── server/                  # Express + Socket.IO + Prisma backend
│   ├── prisma/              # schema.prisma, migrations, seed.ts
│   └── src/
│       ├── config/          # env.ts, prisma.ts
│       ├── middleware/      # auth.ts, validate.ts
│       ├── providers/       # FoodProvider, DemoFoodProvider, SwiggyMcpProvider
│       ├── routes/          # auth, restaurants, rooms, settlements, history
│       ├── services/        # roomService.ts, roomMapper.ts
│       ├── sockets/         # socketServer.ts
│       └── utils/           # errors.ts, jwt.ts
├── shared/                  # Shared types, schemas, currency & splitEngine
│   └── src/
│       ├── __tests__/       # splitEngine.test.ts
│       ├── schemas/
│       ├── types/
│       ├── utils/
│       └── splitEngine.ts
├── .env.example
├── .gitignore
├── docker-compose.yml
└── package.json
```

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Key variables:
- `DATABASE_URL`: PostgreSQL connection string (e.g. `postgresql://postgres:postgres@localhost:5432/splitbite`)
- `JWT_SECRET`: Secure random string (16+ chars)
- `SWIGGY_MODE`: `demo` (default), `live`, or `auto`
- `SWIGGY_MCP_URL` / `SWIGGY_MCP_TOKEN`: Optional Swiggy Food MCP endpoint & bearer token

### 3. Start PostgreSQL
**Option A — Docker:**
```bash
docker compose up -d
```
**Option B — Local PostgreSQL (e.g. Homebrew on macOS):**
```bash
brew services start postgresql@16
createdb splitbite
```

### 4. Generate Prisma Client, Run Migrations & Seed Demo Data
```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

Seeded demo login:
- **Email:** `avneesh@splitbite.demo`
- **Password:** `password123`
- **Sample Room Code:** `DEMO8800` (₹840 subtotal + ₹120 charges - ₹80 discount = ₹880.00 across 4 friends)

### 5. Run Development Servers
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend:** `http://localhost:4000`

### 6. Run Tests & Builds
```bash
npm test
npm run typecheck
npm run build
```

---

## Demo Mode vs Swiggy Food MCP

- **Demo Mode (`SWIGGY_MODE=demo`):** Serves seeded campus restaurants, menus, GST/delivery fee simulation, and demo coupons (`CAMPUS80`, `HOSTEL50`, `SPLIT10`). Every response includes `mode: "demo"` and the UI displays a persistent **DEMO MODE** banner. No real Swiggy order or payment is ever placed.
- **Swiggy MCP Mode (`SWIGGY_MODE=live` or `auto`):** Uses `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport`) to connect to `SWIGGY_MCP_URL` and discover available MCP tools (`search_restaurants`, `get_restaurant`, `get_menu`, `quote_order`, and optional `create_checkout_handoff`).

---

## Security Notes

- Client-submitted item prices, fees, discounts, and split totals are never trusted—the server resolves prices from the active `FoodProvider` and computes bills authoritatively.
- Room mutations and lock/finalize transitions use Prisma transactions and `HOST` / `MEMBER` role checks.
- Finalized `BillSnapshot` records are immutable; duplicate finalization and duplicate settlement creation are blocked by state checks and database unique constraints.
