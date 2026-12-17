# Brivora: E-Commerce Platform

Brivora is a full-stack, premium e-commerce application built with a modern, responsive frontend and a robust, scalable backend. It provides a complete shopping experience for users alongside a comprehensive dashboard for administrators.

## 🚀 Architecture Overview

This project is divided into two distinct components:

### 1. [Backend Service](./backend/README.md)
A RESTful API built with **Java 17, Spring Boot 3, and PostgreSQL**.
- Handles all business logic, data persistence, and state management.
- Features complete CRUD operations for Users, Products, Categories, Shopping Cart, and Orders.
- Interactive API documentation powered by Swagger/OpenAPI.

### 2. [Frontend Application](./frontend/README.md)
A premium Single Page Application built with **React, Vite, Tailwind CSS, and Framer Motion**.
- Features a highly polished, glassmorphism-inspired design system.
- Implements role-based routing (Admin vs. Customer views).
- Includes fluid animations, interactive shopping carts, and dynamic data tables.

## 💻 Tech Stack Summary

**Frontend:** React, Tailwind CSS, Framer Motion, Axios, React Router v6, Vite  
**Backend:** Java 17, Spring Boot 3.2, Spring Data JPA, Hibernate, PostgreSQL, Swagger UI  

## 🛠️ Quick Start

### Prerequisites
- Java 17+
- Node.js 18+
- PostgreSQL

### 1. Create the database
```bash
psql -U postgres -c "CREATE DATABASE ecommerce_db"
```

### 2. Start the Backend
```bash
cd backend
mvn spring-boot:run
```
*The backend runs on `http://localhost:8081`. Defaults connect to `localhost:5432/ecommerce_db` as `postgres`/`root`; override them with the environment variables below.*

### 3. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
*The frontend runs on `http://localhost:5173` and proxies `/api` to the backend.*

### Run the tests
```bash
cd backend && mvn test     # integration tests on an in-memory H2 database
```

## 🔑 Demo Credentials

On first start the backend seeds demo data into an empty database (disable with `SEED_DATA=false`):

- 22 departments and about 836 products (803 live, the rest sold out or inactive). Brands and product names are invented. Products without a photo get a designed tile with the category's icon.
- 80 extra customers with about 580 orders spread over the past 12 months, so the admin dashboard has real numbers. Every generated customer uses the password `password123`.
- Set `SEED_BULK=false` to seed only the small starter catalog. The bulk set is generated once, while the catalog has fewer than 200 products.

Log in with:

**Admin Dashboard:**
- **Email:** `admin@ecommerce.com`
- **Password:** `admin123`

**Customer View:**
- **Email:** `john@example.com`
- **Password:** `john123`

> Change or delete these accounts before deploying anywhere public.

## 🔐 Security model

- Login returns a **JWT**; the frontend sends it as `Authorization: Bearer <token>`.
- Passwords are hashed with **BCrypt**. Self-registration always creates a `CUSTOMER`; only admins can create admins.
- Cart, orders and payments are tied to the logged-in user. Customers can only see and change their own.
- Catalog reads are public; catalog, user and order management, and `GET /api/admin/stats`, require the `ADMIN` role.

## 🚀 Production configuration

| Variable | Purpose | Default |
|---|---|---|
| `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` | PostgreSQL connection | local dev values |
| `JWT_SECRET` | Base64 signing key, ≥ 256 bits (`openssl rand -base64 48`). **Required in production**: without it a random key is used and everyone is logged out on restart. | random |
| `JWT_EXPIRATION_MS` | Token lifetime | `86400000` (24 h) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated frontend origins | `http://localhost:5173,http://localhost:3000` |
| `DDL_AUTO` | Hibernate schema mode (`update`, or `validate` with migrations) | `update` |
| `SEED_DATA` | Seed demo data into an empty database | `true` |
| `SEED_BULK` | Also generate the large demo dataset (22 departments, 800+ products, orders) | `true` |
| `API_DOCS_ENABLED` | Expose Swagger UI | `true` |
| `PORT` | HTTP port | `8081` |

Frontend: build with `VITE_API_BASE_URL=https://your-api.example.com npm run build` and serve `frontend/dist` as a static SPA (route unknown paths to `index.html`).
Health check: `GET /actuator/health`.

## 📄 License
This project is for educational and portfolio purposes.
