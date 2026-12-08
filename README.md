# VaultPay Financial Core

**A full-stack invoice and payment management platform built for Nexus Corporate Services.**

VaultPay brings invoice administration, client-specific access, online payments, and receipt delivery into one workflow. The application is built with React, Node.js, Express, and MongoDB, with Stripe handling payment checkout and verified payment events.

<p align="center">
  <strong>Frontend:</strong> React + Vite &nbsp; · &nbsp;
  <strong>Backend:</strong> Node.js + Express &nbsp; · &nbsp;
  <strong>Database:</strong> MongoDB
</p>

---

## Live Application

| Resource | Link |
|---|---|
| Live frontend | [VaultPay on Vercel](https://vaultpay-financial-core-phi.vercel.app) |
| Backend service | [VaultPay API on Render](https://vaultpay-financial-core-zeu9.onrender.com) |
| Source code | [GitHub repository](https://github.com/btwitsnaushad/vaultpay-financial-core) |

> The backend URL points to the deployed API service. It is not a separate user-facing dashboard.

## Project Overview

VaultPay was developed to support two distinct user journeys:

- **Administrators** manage client records and create invoices.
- **Clients** sign in to view their own invoices, complete payments, and access their payment receipts.

The main engineering focus was to make the complete workflow dependable—not just to make the interface work. That meant enforcing permissions on the server, verifying Stripe webhook signatures, handling receipt generation, and connecting email delivery to the payment process.

## Key Capabilities

### Admin experience
- Admin authentication and protected administrative routes.
- Client directory access for authorized administrators.
- Invoice creation and invoice management.
- Administrative access controlled by backend role checks.

### Client experience
- Authenticated client access.
- Invoice listing scoped to the signed-in client.
- Invoice detail and payment access subject to ownership checks.
- Stripe Checkout payment flow.
- Downloadable PDF payment receipts.

### Payment and receipt workflow
- Stripe Checkout session creation.
- Stripe webhook signature verification using the original request body.
- Invoice status updated only after a verified `checkout.session.completed` event.
- PDF receipt generation with PDFKit.
- Receipt email delivery through the Resend API.
- Receipt attachment prepared from the generated PDF.

## Application Workflow

```text
Admin signs in
     |
     v
Creates an invoice for a client
     |
     v
Client signs in and views their own invoice
     |
     v
Client proceeds to Stripe Checkout
     |
     v
Stripe sends a payment event to the backend
     |
     v
Backend verifies the webhook signature
     |
     v
Invoice payment status is updated
     |
     v
PDF receipt is generated
     |
     v
Receipt is emailed through Resend
     |
     v
Client can download the receipt
```

The frontend success page is not treated as proof of payment. The backend relies on a verified Stripe event before changing the invoice payment status.

## Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React.js | User interface and application views |
| Frontend tooling | Vite | Local development and production build |
| Backend | Node.js, Express.js | REST API and business logic |
| Database | MongoDB, Mongoose | Persistent application records |
| Authentication | JWT, bcrypt | Authenticated sessions and password handling |
| Payments | Stripe | Checkout and payment event integration |
| Webhook verification | Stripe SDK | Verification of incoming Stripe events |
| PDF generation | PDFKit | Invoice payment receipt generation |
| Email delivery | Resend | Sending receipt emails |
| Frontend hosting | Vercel | Production frontend deployment |
| Backend hosting | Render | Production API deployment |

## Repository Structure

The repository keeps the frontend and backend separated so each application can be installed and run independently.

```text
vaultpay-financial-core/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vercel.json
│
├── server/
│   ├── assets/
│   ├── middleware/
│   ├── models/
│   ├── receipts/
│   ├── routes/
│   ├── .env.example
│   ├── db.js
│   ├── mailer.js
│   ├── receipt.js
│   ├── server.js
│   ├── stripe.js
│   └── package.json
│
├── .gitignore
├── Prompts.md
└── README.md
```

*This is a high-level view of the project structure; dependency folders and local environment files are intentionally excluded.*

## Run the Project Locally

### Prerequisites

Install the following before starting:

- Node.js and npm
- A MongoDB database (local MongoDB or MongoDB Atlas)
- Stripe test-mode credentials
- A Resend account and a verified sender address for email testing

### 1. Clone the repository

```bash
git clone https://github.com/btwitsnaushad/vaultpay-financial-core.git
cd vaultpay-financial-core
```

### 2. Configure the backend

Create a `.env` file inside the `server/` directory. Use the variable names below and provide your own development credentials:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=your_verified_sender_email
```

Install backend dependencies and start the development server:

```bash
cd server
npm install
npm run dev
```

The backend is configured to use port `5000` by default. If you change it, make sure the frontend API configuration and environment settings match.

### 3. Configure and run the frontend

Open a second terminal from the repository root:

```bash
cd client
npm install
npm run dev
```

Vite prints the local frontend address in the terminal. Open that address in your browser.

### 4. Stripe webhook testing

For local webhook testing, configure Stripe CLI or a Stripe test webhook endpoint to forward events to:

```text
POST /api/webhooks/stripe
```

Use the signing secret supplied by the Stripe listener or endpoint as `STRIPE_WEBHOOK_SECRET`. Do not use a live secret in a test environment.

## Environment Variable Reference

| Variable | Purpose |
|---|---|
| `PORT` | Backend server port |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign and verify JWTs |
| `CLIENT_URL` | Frontend origin used by the backend |
| `STRIPE_SECRET_KEY` | Stripe secret API key |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key |
| `STRIPE_WEBHOOK_SECRET` | Secret used to verify Stripe webhook signatures |
| `RESEND_API_KEY` | Resend API key for receipt email delivery |
| `EMAIL_FROM` | Verified sender address used by Resend |

**Credential safety:** Keep real values in `server/.env` and hosting-provider environment settings. Never commit `.env`, API keys, database passwords, JWT secrets, or webhook signing secrets. The committed `.env.example` should contain placeholders only.

## Security and Engineering Decisions

### Server-side authorization
Authentication and authorization are enforced by backend middleware. Administrative routes require an authorized admin account, while client invoice operations check that the requested invoice belongs to the authenticated user. Frontend route guards improve the user experience, but they do not replace backend access control.

### Verified payment events
The Stripe webhook route receives the raw request body required for signature verification. The backend verifies the Stripe signature before processing the event. Invoice payment status is not changed simply because the browser reaches a payment success page.

### Receipt generation and delivery
The receipt is generated with PDFKit and sent as an attachment through Resend. The backend checks that PDF generation has completed before using the file for delivery or download.

### Deployment storage consideration
The current receipt implementation uses the backend's local filesystem and includes recovery logic for missing receipt files. Render's ephemeral filesystem does not guarantee that locally saved files survive restarts or redeployments. For durable receipt storage, a persistent disk or object storage service should be introduced.

## Verification Performed

The following application scenarios were exercised during development:

| Scenario | Expected response or outcome | Result |
|---|---|---|
| Protected API request without a token | `401 Unauthorized` | Passed |
| Client requests an admin-only endpoint | `403 Forbidden` | Passed |
| Admin accesses the client directory | `200 OK` | Passed |
| Admin creates an invoice | `201 Created` | Passed |
| Client requests another client's invoice | `403 Forbidden` | Passed |
| Client retrieves permitted invoices | `200 OK` | Passed |
| Client attempts to open `/admin/dashboard` | `403 Access Forbidden` | Passed |
| Stripe test webhook delivery | `200 OK` | Passed |
| Receipt generation and email delivery | PDF generated and email accepted | Passed |
| Client downloads a receipt | Successful download | Passed |

These results describe the scenarios tested during development. They should not be interpreted as a complete independent security audit or formal penetration test.

## Deployment

- **Frontend:** deployed on Vercel.
- **Backend:** deployed on Render.
- **Database:** MongoDB connection configured through backend environment variables.
- **Production credentials:** configured in the hosting providers' environment settings, not stored in the repository.

The Vercel configuration includes a rewrite to serve the React application entry point for client-side routes.

## Development Notes

`Prompts.md` documents the major engineering challenges encountered during development, the AI prompts used to investigate them, the implementation approach, and the verification performed.

The project was developed iteratively: inspect the existing implementation, isolate the issue, make a focused change, test the affected workflow, and verify the deployed behaviour. The intention was to preserve working functionality and avoid unnecessary changes to the project structure.

## Future Improvements

The following are potential next steps rather than claims about features already implemented:

- Move generated receipts to durable object storage.
- Add automated tests for critical authentication, invoice ownership, and payment workflows.
- Add structured monitoring and alerting for webhook and email failures.
- Improve operational visibility for failed or delayed receipt delivery.

## Author

**Naushad Ahamad**  
Full Stack Developer  
**Project:** VaultPay Financial Core  
**Organization:** Nexus Corporate Services

---

<p align="center">
  Built with a focus on secure workflows, reliable payments, and maintainable full-stack engineering.
</p>
