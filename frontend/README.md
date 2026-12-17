# Frontend Application

A premium, highly interactive frontend for the Brivora e-commerce platform. Built with a focus on aesthetics, smooth animations, and a seamless user experience.

## 🚀 Tech Stack

- **Core:** React 18
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **Routing:** React Router v6
- **HTTP Client:** Axios
- **State Management:** React Context API

## ✨ Key Features

- **Premium UI/UX:** Warm editorial look: paper and ink neutrals with a terracotta accent, Fraunces serif headings with Plus Jakarta Sans body text, and pill-shaped controls. Products without a photo get a designed tile tinted by their category.
- **Role-Based Routing:**
  - **User Portal:** Clean Top-Navbar navigation, product browsing, dynamic cart, and checkout flow.
  - **Admin Dashboard:** Collapsible side-navigation, statistical overviews, and data tables for managing inventory and orders.
- **Fluid Animations:** Page transitions, list staggering, hover micro-interactions, and animated modals powered by Framer Motion.
- **Responsive Design:** Fully mobile-optimized layout, including a slide-out hamburger menu for mobile users.
- **Centralized API Services:** All backend calls are abstracted into clean, reusable service classes.

## 📂 Project Structure

```text
src/
├── components/
│   ├── auth/         # ProtectedRoute logic
│   ├── layout/       # Navbar, Footer, UserLayout, AdminLayout
│   └── ui/           # Reusable generic components (Button, Card, Modal, etc.)
├── context/          # AuthContext: JWT session, login/register/profile
├── hooks/            # useCartContext for cart management
├── pages/
│   ├── admin/        # Admin-specific pages (Dashboard, Products, Users)
│   └── user/         # Customer-facing pages (Home, Shop, Cart, Checkout, Orders, Profile)
├── services/         # Axios client (attaches the JWT, handles 401) and API wrappers
├── utils/            # Formatting helpers
└── index.css         # Global Tailwind directives
```

## ⚙️ Setup & Running

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Variables**
   Create a `.env` file in the root based on `.env.example`:
   ```env
   # Leave empty in development (Vite proxies /api to the backend).
   # In production set it to the backend origin, e.g. https://api.example.com
   VITE_API_BASE_URL=
   ```

3. **Start Development Server**
   ```bash
   npm run dev
   ```
   The application will be accessible at `http://localhost:5173`.
   Vite's proxy is configured to route `/api` requests to the backend at port `8081` to bypass CORS issues during local development.

## 🎨 Design System

The application strictly uses Tailwind CSS utility classes. Custom configurations (like primary colors, the warm stone and terracotta palette, fonts, soft shadows, and animation keyframes) are centrally defined in `tailwind.config.js`. 
