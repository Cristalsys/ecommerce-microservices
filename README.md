# E-Commerce Microservices Platform

A backend-focused e-commerce platform built with NestJS and a microservices architecture. The project demonstrates service-to-service communication, asynchronous event processing, inventory reservation, payment workflows, caching, API documentation, automated testing, monitoring, and containerized deployment.

## Architecture

The system consists of seven NestJS applications:

- **API Gateway** — the main entry point for client requests.
- **Auth Service** — user registration, authentication, and JWT access and refresh tokens.
- **Product Service** — product management, filtering, sorting, pagination, and Redis caching.
- **Order Service** — order management and order status updates.
- **Inventory Service** — stock management and inventory reservations.
- **Payment Service** — payment creation and payment status processing.
- **Notification Service** — asynchronous processing of order-related events.

Nginx acts as the external reverse proxy and forwards incoming HTTP requests to the API Gateway.

### Architecture Diagram

```mermaid
flowchart TB
    Client[Client]
    Nginx[Nginx Reverse Proxy]
    Gateway[API Gateway]

    Client --> Nginx
    Nginx --> Gateway

    Gateway --> Auth[Auth Service]
    Gateway --> Product[Product Service]
    Gateway --> Order[Order Service]
    Gateway --> Inventory[Inventory Service]
    Gateway --> Payment[Payment Service]

    Order <-->|TCP| Payment

    Order -->|Events| RabbitMQ[(RabbitMQ)]
    Payment -->|Events| RabbitMQ
    RabbitMQ --> Inventory
    RabbitMQ --> Notification[Notification Service]

    Auth --> PostgreSQL[(PostgreSQL)]
    Product --> PostgreSQL
    Order --> PostgreSQL
    Inventory --> PostgreSQL
    Payment --> PostgreSQL

    Product <--> Redis[(Redis)]

    Prometheus[(Prometheus)] -->|Scrapes metrics| Gateway
    Grafana[Grafana] -->|Queries| Prometheus
```

## Tech Stack

### Backend

- Node.js 22
- TypeScript
- NestJS
- REST API
- TCP microservice transport

### Database and Caching

- PostgreSQL
- Prisma ORM
- Prisma Migrate
- Redis
- ioredis

### Messaging

- RabbitMQ
- AMQP
- Asynchronous event-driven communication

### Infrastructure and Monitoring

- Docker
- Docker Compose
- Nginx
- Prometheus
- Grafana

### Security and Validation

- JWT access and refresh tokens
- Argon2 password hashing
- Passport
- class-validator
- Helmet

### API Documentation and Code Quality

- Swagger / OpenAPI
- Oxlint
- Prettier
- TypeScript compiler

### CI/CD

- GitHub Actions
- Continuous Integration (CI)

## Key Features

### Authentication

- User registration and login.
- Password hashing with Argon2.
- JWT access and refresh tokens.
- Refresh token hashing and validation.
- Token refresh and logout functionality.

### Product Management

- Product CRUD operations.
- Filtering and sorting.
- Pagination.
- Redis caching for product lists and individual products.
- Cache invalidation after product updates.

### Order Management

- Order creation and status management.
- Communication with other services through RabbitMQ and TCP.
- Publishing order-related events.

### Inventory Management

- Inventory tracking.
- Stock reservation and release.
- Reservation confirmation.
- Idempotent event processing.
- Retry and dead-letter queue handling for failed messages.

### Payment Processing

- Payment creation.
- Payment success and failure handling.
- Communication with Order Service over TCP.
- Publishing payment events through RabbitMQ.

**Note:** Payment processing is simulated. The project does not currently integrate a real payment provider.

### Notification Processing

- Asynchronous event consumption.
- RabbitMQ acknowledgements.
- Retry handling.
- Dead-letter queue support.
- Duplicate event protection.

## Communication Patterns

The project uses different communication patterns depending on the task:

- **HTTP/REST** — client requests through Nginx and API Gateway.
- **TCP** — request-response communication between Payment Service and Order Service.
- **RabbitMQ** — asynchronous events between services, including order, inventory, payment, and notification workflows.

## Monitoring

The project includes Prometheus and Grafana for basic API Gateway monitoring.

### Prometheus

- Collects metrics from the API Gateway.
- Scrapes the metrics endpoint every 15 seconds.
- Stores HTTP request counters and request duration histograms.
- Collects Node.js runtime metrics.

### Grafana

- Connected to Prometheus as a data source.
- Provides dashboards for visualizing application metrics.

### Metrics Endpoint

```text
http://localhost/api/metrics
```

### Monitoring Interfaces

| Tool               | URL                           |
| ------------------ | ----------------------------- |
| Prometheus         | http://localhost:9090         |
| Prometheus Targets | http://localhost:9090/targets |
| Grafana            | http://localhost:3007         |

Default local Grafana credentials:

```text
Username: admin
Password: admin
```

Change the default password when using the application outside a local development environment.

**Note:** Metrics instrumentation currently covers the API Gateway, not every microservice.

## API Documentation

The project uses Swagger / OpenAPI to provide interactive API documentation.

After starting the application, open:

```text
http://localhost/api/docs
```

Swagger documentation includes five groups:

- Authentication
- Products
- Orders
- Inventory
- Payments

It allows developers to explore available endpoints, review their descriptions, and send API requests directly from the browser.

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js 22
- npm
- Docker Desktop
- Docker Compose

### 1. Clone the Repository

```bash
git clone https://github.com/Cristalsys/ecommerce-microservices.git
cd ecommerce-microservices
```

### 2. Configure Environment Variables

Create the Docker environment file from the example:

**Windows PowerShell:**

```powershell
Copy-Item .env.docker.example .env.docker
```

**Linux / macOS:**

```bash
cp .env.docker.example .env.docker
```

Update the JWT secrets in `.env.docker` with your own random values.

The Docker configuration uses the following environment variables:

```env
DATABASE_URL="postgresql://admin:secret@postgres:5432/ecommerce?schema=public"
JWT_ACCESS_SECRET="your_access_secret"
JWT_REFRESH_SECRET="your_refresh_secret"
```

The PostgreSQL credentials in the example are intended only for local development. The Docker Compose configuration must also be updated if you change the database credentials.

### 3. Start the Application

Build and start all services:

```bash
docker compose up -d --build
```

Check the container status:

```bash
docker compose ps
```

### 4. Apply Database Migrations

After PostgreSQL is running, apply the existing Prisma migrations:

```bash
docker compose exec auth-service npx prisma migrate deploy
```

### 5. Access the Application

| Component             | URL                       |
| --------------------- | ------------------------- |
| API Gateway           | http://localhost          |
| Swagger Documentation | http://localhost/api/docs |
| Prometheus            | http://localhost:9090     |
| Grafana               | http://localhost:3007     |
| RabbitMQ Management   | http://localhost:15672    |

Default local RabbitMQ credentials:

```text
Username: admin
Password: secret
```

### Useful Docker Commands

Stop all services:

```bash
docker compose down
```

View service logs:

```bash
docker compose logs -f
```

View logs for a specific service:

```bash
docker compose logs -f api-gateway
```

Restart a service:

```bash
docker compose restart api-gateway
```

## Testing

The project uses Vitest for automated testing.

### Available Commands

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run tests with coverage:

```bash
npm run test:cov
```

Run end-to-end tests:

```bash
npm run test:e2e
```

### Test Coverage Areas

The implemented tests cover:

- Authentication service and controller unit tests.
- Product service and controller unit tests.
- Authentication integration testing.
- Authentication end-to-end flow.
- Product end-to-end operations, including database interaction and Redis caching.

The project uses a dedicated test database configuration. Integration and E2E tests should use the test database rather than the development database.

## Code Quality

Run the linter:

```bash
npm run lint
```

Format TypeScript files:

```bash
npm run format
```

Build the NestJS applications:

```bash
npm run build
```

Run TypeScript type checking:

```bash
npx tsc --noEmit
```

## Project Structure

```text
ecommerce-microservices/
├── .github/
│   └── workflows/
│       └── ci.yml
├── apps/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── inventory-service/
│   ├── notification-service/
│   ├── order-service/
│   ├── payment-service/
│   └── product-service/
├── monitoring/
│   └── prometheus/
│       └── prometheus.yml
├── nginx/
│   └── nginx.conf
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── .env.docker.example
├── package.json
├── nest-cli.json
├── prisma.config.ts
├── tsconfig.json
└── README.md
```

## Current Limitations

- Payment processing is simulated; no real payment provider is integrated.
- Prometheus instrumentation currently covers the API Gateway rather than every microservice.
- The project is intended as a development and portfolio project, not a production-ready deployment.

## Author

**Nazar**

GitHub: [Cristalsys](https://github.com/Cristalsys)
