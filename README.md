# E-commerce Order Processing System

A production-grade, zero-dependency background job processing system built with Node.js and Express. Handles high-concurrency order placement, asynchronous background workers, priority queues, automatic retries with exponential backoff, dead letter queue (DLQ), custom cron scheduling, and state persistence across server restarts.

---

## Features & Architecture

- **Synchronous vs Asynchronous Separation**: Order validation, creation, and payment verification execute synchronously to provide instant API responses. Notifications, analytics, inventory adjustments, and invoice generation run asynchronously in the background.
- **In-Memory Priority Queue**: Supports `HIGH`, `MEDIUM`, and `LOW` priority channels. High-priority jobs (e.g. inventory updates) are always processed before lower-priority tasks (e.g. analytics).
- **Worker Pool**: Configurable worker concurrency using environment variables. Workers continuously poll the priority queue.
- **Retry Mechanism & DLQ**: Automatic retries (up to 3 times by default) with exponential backoff on transient failures (e.g. SMTP server down). Jobs exceeding retry limits are automatically moved to the Dead Letter Queue (DLQ) for manual inspection and re-queueing.
- **Idempotency & Deduplication**: Deterministic job ID generation (`SHA-256` hash of job type and payload) prevents duplicate execution when duplicate webhooks or requests arrive.
- **Custom Cron Scheduler**: Built-in scheduler (`setInterval`) without external libraries. Runs scheduled background jobs such as midnight order archiving and daily sales report generation.
- **Graceful Shutdown & Persistence**: Flushes queue state to disk (`queue_state.json`) on `SIGTERM`/`SIGINT` signals and restores pending jobs on startup.
- **Observability**: Exposes metrics and real-time worker health endpoints (`GET /metrics`, `GET /workers`).

---

## Requirements & Tech Stack

- **Node.js**: `v18.0.0` or higher
- **Framework**: Express (HTTP API Layer)
- **Built-in Modules**: `node:crypto`, `node:fs`, `node:http`, `node:test`, `node:assert` (Zero external queue or cron libraries)

---

## Running the Application

### Option A — Docker (No Node.js installation required)

> Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/) only.

```bash
git clone https://github.com/satishd01/OrderProcessingTask.git
cd OrderProcessingTask

docker compose up --build
```

App starts at `http://localhost:3000`. All env variables are pre-configured inside `docker-compose.yml`.

To stop:
```bash
docker compose down
```

---

### Option B — Local Node.js (v18+)

```bash
git clone https://github.com/satishd01/OrderProcessingTask.git
cd OrderProcessingTask

npm install
npm start
```

App starts at `http://localhost:3000`.

**Development mode** (auto-restarts on file changes):
```bash
npm run dev
```

**Environment variables** (optional — all have defaults):

Copy `.env.example` to `.env` and adjust as needed:
```env
PORT=3000
WORKER_COUNT=4
RETRY_COUNT=3
RETRY_DELAY_MS=1000
JOB_TIMEOUT_MS=30000
CRON_INTERVAL_MS=60000
QUEUE_PERSISTENCE_FILE=./queue_state.json
```

---

## Running Tests

Executes unit and integration tests using Node.js built-in test runner (`node:test`):

```bash
npm test
```

Test coverage includes:
- Priority Queue sorting & cancellation
- Worker execution & status tracking
- Retry backoff & DLQ routing
- Custom Cron Scheduler ticks and deduplication per day
- End-to-end REST API endpoints

---

## API Documentation

### 1. Place Order (Sync API + Async Jobs)
- **POST** `/orders`
- **Request Body**:
  ```json
  {
    "userId": "usr_9921",
    "customerEmail": "customer@example.com",
    "totalAmount": 149.99,
    "items": [
      { "productId": "prod_101", "quantity": 2 }
    ]
  }
  ```
- **Response** `(201 Created)`:
  ```json
  {
    "order": {
      "orderId": "3a7b9f82-...",
      "userId": "usr_9921",
      "items": [{ "productId": "prod_101", "quantity": 2 }],
      "totalAmount": 149.99,
      "status": "CREATED",
      "createdAt": "2026-08-13T12:00:00.000Z"
    },
    "enqueuedJobs": [
      { "jobId": "a1b2c3...", "type": "SEND_EMAIL", "priority": "LOW" },
      { "jobId": "d4e5f6...", "type": "GENERATE_INVOICE", "priority": "LOW" },
      { "jobId": "g7h8i9...", "type": "REDUCE_INVENTORY", "priority": "MEDIUM" },
      { "jobId": "j0k1l2...", "type": "UPDATE_ANALYTICS", "priority": "LOW" },
      { "jobId": "m3n4o5...", "type": "NOTIFY_WAREHOUSE", "priority": "LOW" }
    ]
  }
  ```

---

### 2. Job Management & Monitoring
- **GET** `/jobs`: Retrieve all jobs (Optional query parameter: `?status=PENDING|RUNNING|COMPLETED|FAILED|CANCELLED`).
- **GET** `/jobs/:jobId`: Get single job details.
- **DELETE** `/jobs/:jobId`: Cancel a pending job before worker processing starts.
- **GET** `/jobs/dlq`: List all jobs in the Dead Letter Queue.
- **POST** `/jobs/:jobId/retry`: Re-queue a failed job from DLQ back into the main priority queue.

---

### 3. System Observability & Health
- **GET** `/workers`: Get active worker counts and individual worker status (`IDLE` / `BUSY`).
- **GET** `/metrics`: Retrieve system metrics including queue size, pending/running/completed/failed job counts, DLQ size, and average job processing time.
- **GET** `/health`: Basic system uptime check.

---

## Project Structure

```
.
├── server.js               # Application bootstrap & graceful shutdown hooks
├── src
│   ├── api                 # Express API Routes (Orders, Jobs, Workers, Metrics)
│   ├── config.js           # Environment configuration parser
│   ├── jobs                # Job handlers (Email, Invoice, Inventory, Analytics, Warehouse)
│   ├── logger              # Structured JSON logging utility
│   ├── queue               # Priority Queue, Job Store, and DLQ implementations
│   ├── scheduler           # Built-in Cron Scheduler & recurring tasks
│   ├── services            # In-memory Order service
│   └── workers             # Worker & WorkerPool implementations
└── tests                   # Built-in Node.js test suite
```
