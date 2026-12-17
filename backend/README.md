# Brivora Backend API

The backend for the Brivora e-commerce platform. This is a monolithic REST API built using modern Java and Spring Boot practices. It handles all data persistence, business rules, and serves as the single source of truth for the frontend application.

## 🚀 Tech Stack

- **Framework:** Spring Boot 3.2
- **Language:** Java 17
- **Database:** PostgreSQL
- **ORM:** Spring Data JPA / Hibernate
- **API Documentation:** Swagger / OpenAPI 3.0
- **Build Tool:** Maven

## 🏗️ Architecture

The backend follows a strict layered architecture:
- **Controllers:** Expose REST endpoints and handle HTTP requests/responses using DTOs.
- **Services:** Contain the core business logic. Interfaces are defined for flexibility.
- **Repositories:** Spring Data JPA interfaces for database interactions.
- **Entities:** JPA domain models representing database tables.
- **DTOs:** Request and Response objects to decouple database models from API contracts.

## 📦 Core Modules

- **User Management:** CRUD operations for customers and administrators.
- **Product Catalog:** Management of products, including stock levels, prices, and relationships to categories.
- **Categories:** Grouping of products for easy navigation.
- **Authentication:** `POST /api/auth/register`, `POST /api/auth/login` (returns a JWT), `GET/PUT /api/auth/me`. BCrypt password hashing, role-based access (`ADMIN`, `CUSTOMER`).
- **Shopping Cart:** `/api/cart`, always the authenticated user's cart, with stock and availability checks.
- **Order Processing:** `POST /api/orders` atomically reserves stock, creates the order and its payment, and empties the cart. Lifecycle `PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED`, with invalid jumps rejected. Cancelling (`PUT /api/orders/{id}/cancel`) restocks items and refunds online payments. Admins list orders with `GET /api/orders?page=&size=&status=` (paged).
- **Catalog search:** `GET /api/products` accepts `keyword`, `categoryId`, `minPrice`, `maxPrice`, `inStock=true`, `page`, `size` (max 100), `sortBy` and `direction`.
- **Admin dashboard:** `GET /api/admin/stats` returns revenue, order counts by status, revenue for the last 12 months, best sellers, recent orders and low-stock counts.
- **Safe deletes:** categories with products, users with orders, and the last admin cannot be deleted. Products on past orders are deactivated instead of deleted.

## ⚙️ Configuration & Setup

1. **Database Setup**
   Ensure PostgreSQL is running and create a database named `ecommerce_db`.
   
2. **application.properties**
   The configuration is located in `src/main/resources/application.properties`. Ensure the credentials match your local setup:
   ```properties
   spring.datasource.url=jdbc:postgresql://localhost:5432/ecommerce_db
   spring.datasource.username=postgres
   spring.datasource.password=your_password
   ```

3. **Running the Application**
   ```bash
   mvn spring-boot:run
   ```
   All settings can be overridden with environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `DDL_AUTO`, `SEED_DATA`, `SEED_BULK`, `PORT`). See the root README.

4. **Tests**
   ```bash
   mvn test
   ```
   Integration tests run against an in-memory H2 database. They cover auth, authorization, CRUD and the order lifecycle.
   The server will start on port `8081`.

## 📚 API Documentation

Once the server is running, you can explore and test the API endpoints interactively via Swagger UI:
👉 **[http://localhost:8081/swagger-ui/index.html](http://localhost:8081/swagger-ui/index.html)**

Call `POST /api/auth/login`, then paste the returned token into the **Authorize** button to try protected endpoints.

## 🌱 Data Seeding

The application includes a `DataLoader` component that automatically seeds the database with initial users, categories, and products on the first run, making it immediately ready for frontend consumption. Passwords are stored hashed; any plaintext passwords left by older versions are hashed automatically on startup.
