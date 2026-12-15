<div align="center">
  <img src="assets/banner.svg" alt="Munafa POS Mobile" width="100%" />
</div>

<div align="center">

**Cross-platform mobile app for restaurant owners to monitor and manage their business, built with React Native and powered by a custom POS backend.**

![React Native](https://img.shields.io/badge/React_Native-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-000020?style=flat-square&logo=expo&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

<br/>


</div>

---

## Overview

Munafa POS Mobile is the mobile extension of **Munafa POS**, a desktop Point of Sale system I designed and built for pizza shops and fast food businesses (Electron, React, Node.js, Express).

Cashiers use the desktop POS at the counter. This app gives the **owner or admin** a live view of the same business data on their phone: sales, orders, menu, customers, staff, shifts, purchases and suppliers. Both clients share a single backend, so there is one source of truth and no data duplication.

<p>
  <a href="https://github.com/Halima144/munafa-pos">
    <img src="https://img.shields.io/badge/Backend_and_POS-munafa--pos-ea580c?style=for-the-badge&logo=github&logoColor=white" alt="Munafa POS backend repository" />
  </a>
  <a href="https://github.com/Halima144/Demo-POS">
    <img src="https://img.shields.io/badge/Desktop_POS_Demo-Demo--POS-16a34a?style=for-the-badge&logo=github&logoColor=white" alt="Demo POS repository" />
  </a>
</p>

---

## Key Highlights

- **Admin-only access.** Role is verified at login and non-admin accounts are rejected.
- **Secure session handling.** The auth token is stored in encrypted device storage (`expo-secure-store`), restored on app launch, and cleared automatically when the server returns `401`.
- **Resilient networking.** Every request has a 10-second timeout and returns clear, user-friendly error messages.
- **Reusable architecture.** Shared UI components, a centralized API client, a theme file and modular navigation.
- **Environment-based configuration.** The backend URL is not hardcoded and is supplied through `EXPO_PUBLIC_API_URL`.

---

## Screenshots

<div align="center">

| Login | Home | Business |
|:---:|:---:|:---:|
| <img src="screenshots/login.jpeg" width="220" /> | <img src="screenshots/home.jpeg" width="220" /> | <img src="screenshots/business.jpeg" width="220" /> |

| Reports | Menu | Customers |
|:---:|:---:|:---:|
| <img src="screenshots/report.jpeg" width="220" /> | <img src="screenshots/menu.jpeg" width="220" /> | <img src="screenshots/customer.jpeg" width="220" /> |

| Staff | Shifts | Suppliers |
|:---:|:---:|:---:|
| <img src="screenshots/staff.jpeg" width="220" /> | <img src="screenshots/shift.jpeg" width="220" /> | <img src="screenshots/suppliers.jpeg" width="220" /> |

| Purchases | Payments | More |
|:---:|:---:|:---:|
| <img src="screenshots/purchases.jpeg" width="220" /> | <img src="screenshots/payment.jpeg" width="220" /> | <img src="screenshots/more.jpeg" width="220" /> |

| Business Profile | Receipt Settings | Receipt Settings (2) |
|:---:|:---:|:---:|
| <img src="screenshots/businessprofile.jpeg" width="220" /> | <img src="screenshots/receiptsetting.jpeg" width="220" /> | <img src="screenshots/receiptsetting2.jpeg" width="220" /> |

</div>

---

## Modules

| Module | Description |
|---|---|
| Authentication | Admin login, token storage, session restore, auto logout |
| Dashboard | Sales summary and key business stats |
| Reports | Sales reports filtered by custom date range, with daily sales chart and key stats |
| Orders | Order list and detailed order view |
| Menu | Menu items management |
| Customers | Customer records |
| Staff and Shifts | Staff management and shift tracking |
| Purchases and Suppliers | Purchase records and supplier details |
| Payments | Payments overview |
| Settings | Business profile and receipt settings |

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Mobile | React Native, Expo, JavaScript (ES6+) |
| Navigation | React Navigation (stack and bottom tabs) |
| State | React Context API, React Hooks |
| Storage | expo-secure-store |
| Networking | Fetch API, async/await, AbortController |
| Backend | Node.js, Express (REST API) |
| Database | PostgreSQL |

---

## Architecture

```mermaid
flowchart LR
    A[Mobile App<br/>React Native] -- REST / JSON<br/>Bearer token --> C[Munafa POS Backend<br/>Node.js + Express]
    B[Desktop POS<br/>Electron + React] -- REST / JSON --> C
    C --> D[(Database)]
```

### Authentication flow

1. User submits credentials on the login screen.
2. Backend validates them and returns a user object and a token.
3. App checks that the user role is `admin`, otherwise login is rejected.
4. Token is saved in secure storage and attached to every request as `Authorization: Bearer <token>`.
5. On `401`, the token is cleared and the user is returned to the login screen.

---

## Project Structure

```
MunafaApp/
├── App.js
├── index.js
├── api.js                 # API client, token handling, request helpers
├── src/
│   ├── components/        # Reusable UI: StatCard, OrderTable, DateRangePicker, ResourceList
│   ├── navigation/        # Root, tab and stack navigators, AuthContext
│   ├── screens/           # Home, Reports, Menu, Customers, Staff, Shifts, ...
│   ├── theme.js           # Colors and shared styles
│   └── utils.js           # Helper functions
├── screenshots/
└── assets/
    └── banner.svg
```

---

## Getting Started

### Installation

```bash
git clone https://github.com/Halima144/MunafaApp.git
cd MunafaApp
npm install
```

### Configuration

Copy `.env.example` to `.env` and set your PC's IPv4 address (run `ipconfig` on Windows):

```env
EXPO_PUBLIC_API_URL=http://YOUR_PC_IP:5000/api
```

### Run

```bash
npx expo start -c
```

Scan the QR code with Expo Go and log in with an **admin** account.

---

## API Reference

All endpoints except login require a Bearer token.

| Method | Endpoint | Description |
|:---:|---|---|
| `POST` | `/api/login` | Authenticate and receive user and token |
| `GET` | `/api/reports/sales?from=&to=` | Sales report for a date range |
| `GET` | `/api/orders/:id` | Single order details |

Other modules use standard REST `GET`, `POST`, `PUT` and `DELETE` endpoints.

---

## Roadmap

**Near term**
- [ ] Push notifications for new orders
- [ ] Real-time live order updates (WebSockets) on the home dashboard
- [ ] Unit tests for the API client

**Platform**
- [ ] Offline caching
- [ ] iOS build and testing
- [ ] Secure remote access outside the shop WiFi (cloud-hosted backend)

**Online ordering and AI**
- [ ] Web live orders, shown in the app as they arrive
- [ ] AI-powered WhatsApp bot for taking and tracking customer orders
- [ ] AI business assistant, for example asking "today's best selling item?" in plain language
