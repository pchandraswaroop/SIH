# AyuTrace - Blockchain-Powered Ayurvedic Supply Chain

AyuTrace is a web platform designed to bring transparency and trust to the Ayurvedic supply chain. By leveraging blockchain technology, it provides an immutable, verifiable record for every herb and product, from the farm to the consumer. This project aims to combat fraud, ensure product authenticity, and empower all stakeholders in the Ayurvedic ecosystem.

## Table of Contents
- [The Problem](#the-problem)
- [The Solution](#the-solution)
- [Core Features](#core-features)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Frontend Setup](#frontend-setup)
  - [Backend Setup](#backend-setup)
- [Project Structure](#project-structure)
- [User Roles](#user-roles)

## The Problem

The Ayurvedic market is plagued by a lack of trust due to counterfeit products, false claims about ingredient quantities, and illegal sourcing. The traditional supply chain is opaque, making it nearly impossible for consumers and regulators to verify the authenticity and origin of products. This not only poses health risks but also devalues the work of honest farmers and producers.

## The Solution

AyuTrace introduces a permissioned blockchain network to create a single source of truth for the entire supply chain. Every participant and every unit of product is registered on the blockchain, and every transfer or transformation is recorded as an immutable transaction.

- **Immutable Ledger**: All transfers, confirmations, and transformations are written to the blockchain, creating a permanent and unalterable history.
- **Unique Digital Identity**: Each product unit is assigned a unique Blockchain ID (BID), making it individually traceable.
- **Transparency & Auditability**: Authorized parties, such as government regulators, can audit the entire chain of custody, while consumers can scan a QR code to view a product's journey.

## Core Features

- **User Registration & Identity**: Secure onboarding for all user roles (Farmers, Transporters, Merchants, Regulators).
- **Product Unitization**: Batches of herbs are split into traceable units, each with a unique BID and QR code.
- **On-Chain Transfers**: Secure, digitally signed transfers of ownership between participants.
- **Product Transformation**: A transparent process for recording the transformation of raw herbs into finished products, with mass-balance checks to prevent fraud.
- **Automated Alerts**: Smart contracts automatically flag suspicious activities, such as unusually high wastage, and notify regulators.
- **Public Traceability**: A simple QR code scan allows consumers to see a product's origin, processing history, and certifications.

## Technology Stack

This project uses a modern MERN-like stack to deliver a robust and scalable platform.

### Frontend
- **Framework**: [React](https://reactjs.org/) with [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **API Client**: [Axios](https://axios-http.com/)

### Backend
- **Framework**: [Node.js](https://nodejs.org/) with [Express.js](https://expressjs.com/)
- **Database**: [MongoDB Atlas](https://www.mongodb.com/atlas) with [Mongoose](https://mongoosejs.com/)
- **Authentication**: [JSON Web Tokens (JWT)](https://jwt.io/)
- **Password Hashing**: [bcrypt.js](https://github.com/dcodeIO/bcrypt.js)

## Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

- Node.js (v18 or later)
- npm
- A MongoDB Atlas account and connection string

### Frontend Setup

1. **Clone the repository:**
   ```sh
   git clone https://github.com/pchandraswaroop/SIH.git
   cd SIH
   ```

2. **Install NPM packages:**
   ```sh
   npm install
   ```

3. **Start the development server:**
   ```sh
   npm run dev
   ```
   The frontend will be available at `http://localhost:5173`.

### Backend Setup

1. **Navigate to the backend directory:**
   ```sh
   cd backend
   ```

2. **Install NPM packages:**
   ```sh
   npm install
   ```

3. **Create a `.env` file** in the `backend` directory and add your MongoDB connection string and a JWT secret:
   ```env
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_super_secret_jwt_key
   ```

4. **Configure MongoDB IP Access:**
   - Go to your MongoDB Atlas dashboard.
   - Navigate to **Network Access** under the "Security" section.
   - Click **Add IP Address** and select **Add Current IP Address**.
   - Wait for the status to become "Active".

5. **Start the backend server:**
   ```sh
   npm start
   ```
   The backend API will be running on `http://localhost:5000`.

## Project Structure

```
/
├── backend/
│   ├── models/         # Mongoose schemas
│   ├── middleware/     # Express middleware (e.g., auth)
│   ├── routes/         # API routes
│   └── server.js       # Backend entry point
│
├── src/
│   ├── components/     # React components
│   ├── App.tsx         # Main application component
│   ├── main.tsx        # Frontend entry point
│   └── api.ts          # Axios client configuration
│
└── README.md
```

## User Roles

- **Farmer / Wild Collector**: The producers who introduce new herbs into the supply chain.
- **Transporter / Carrier**: Responsible for moving products between locations.
- **Merchant / Processor**: Companies that transform raw herbs into finished goods.
- **Government / Regulatory Authority**: Auditors who can monitor the network for compliance and investigate discrepancies.
- **Consumer**: The end-user who can scan products to verify their authenticity.
