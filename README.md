# E-Commerce Microservices Platform

A backend-focused e-commerce platform built with NestJS and a microservices architecture. The project demonstrates service-to-service communication, asynchronous event processing, inventory reservation, payment workflows, caching, API documentation, and containerized deployment.

## Architecture

The system consists of seven NestJS applications:

- **API Gateway** - the main entry point for client requests.
- **Auth Service** - user registration, authentication, JWT access and refresh tokens.
- **Product Service** - product management, filtering, sorting, pagination, and Redis caching.
- **Order Service** - order management and order status updates.
- **Inventory Service** - stock management and inventory reservations.
- **Payment Service** - payment creation and payment status processing.
- **Notification Service** - asynchronous processing of order-related events.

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

### Infrastructure

- Docker
- Docker Compose
- Nginx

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

- **HTTP/REST** - client requests through Nginx and API Gateway.
- **TCP** - request-response communication between Payment Service and Order Service.
- **RabbitMQ** - asynchronous events between services, including order, inventory, payment, and notification workflows.

## API Documentation

The project uses Swagger / OpenAPI to provide interactive API documentation.

After starting the application, open:

```text
http://localhost/api/docs
```

Swagger documentation is organized into five groups:

- Authentication
- Products
- Orders
- Inventory
- Payments

It allows developers to explore available endpoints, review their descriptions, and send API requests directly from the browser.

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
├── nginx/
│   └── nginx.conf
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── .dockerignore
├── .env.example
├── .gitattributes
├── .gitignore
├── .oxlintrc.json
├── .prettierrc
├── Dockerfile
├── docker-compose.yml
├── jest.config.js
├── nest-cli.json
├── package.json
├── package-lock.json
├── prisma.config.ts
├── tsconfig.build.json
├── tsconfig.jest.json
├── tsconfig.json
├── tsconfig.spec.json
├── vitest.config.e2e.ts
├── vitest.config.ts
└
```
