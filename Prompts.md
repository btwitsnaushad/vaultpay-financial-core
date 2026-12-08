# VaultPay Financial Core

## AI Engineering Prompts & Development Log

**Project:** VaultPay Financial Core\
**Organization:** Nexus Corporate Services\
**Role:** Full Stack Developer\
**Technology Stack:** React.js, Vite, Node.js, Express.js, MongoDB, JWT,
Stripe, PDFKit, Resend\
**Deployment:** Vercel (Frontend) · Render (Backend)\
**GitHub:** https://github.com/btwitsnaushad/vaultpay-financial-core

------------------------------------------------------------------------

## 1. Project Overview

VaultPay Financial Core is a full-stack invoice and payment management
application. Administrators can manage clients and create invoices,
while clients can securely view their own invoices, complete payments,
and download payment receipts.

The project involved more than building screens and APIs. Important work
included securing invoice access, verifying payment events, generating
receipts, delivering emails, and resolving issues that appeared after
deployment.

AI was used as a technical assistant during development: to investigate
errors, discuss implementation approaches, and review focused changes.
Suggested solutions were adapted to the existing codebase and checked
through API testing, backend logs, and live deployments.

## 2. Major Technical Challenges

### Challenge 1: Stripe Webhook Signature Verification

**Why it was challenging**

A payment must not be marked as Paid just because the frontend reaches a
success page. The backend must verify that the event genuinely came from
Stripe. Signature verification also requires the original request body;
parsing it with `express.json()` before the webhook handler can cause
verification to fail.

**Prompt used**

> Help me review Stripe webhook signature verification in my existing
> Express backend. The endpoint is `POST /api/webhooks/stripe`. Ensure
> the raw request body reaches `stripe.webhooks.constructEvent()` before
> JSON parsing middleware handles other API requests. Verify the Stripe
> signature using the webhook signing secret, and update an invoice to
> Paid only after a valid `checkout.session.completed` event. Preserve
> the existing project structure and payment flow.

**Solution and verification**

-   Configured the webhook route to receive the raw request body before
    the global JSON middleware.
-   Verified the Stripe signature before processing the event.
-   Updated invoice payment status only after successful verification.
-   Replayed a Stripe test-mode event and confirmed successful delivery
    with HTTP `200 OK`.

### Challenge 2: IDOR Prevention and Backend Access Control

**Why it was challenging**

A logged-in client must not be able to view or pay another client's
invoice by changing an invoice ID in the request. Hiding buttons in
React is not a security control; the backend must verify the
authenticated user's ownership of the requested invoice.

**Prompt used**

> Review my existing VaultPay invoice APIs for IDOR and role-based
> access issues. A client must only access invoices belonging to their
> authenticated user ID. Check invoice listing, invoice details, Stripe
> checkout, and receipt download. Admin-only routes must remain
> restricted to admins. If Client A requests Client B's invoice, return
> 403 Forbidden. Keep the existing architecture and make only necessary
> changes.

**Solution and verification**

-   JWT authentication middleware verifies the token and loads the
    current user.
-   Admin middleware protects administrative endpoints.
-   Invoice ownership is checked against the authenticated user's ID.
-   Postman testing confirmed that Client A attempting to access another
    client's invoice received `403 Forbidden`.
-   A client attempting to access the admin-only client directory also
    received `403 Forbidden`.

### Challenge 3: PDF Receipt Generation and Missing Files on Render

**Why it was challenging**

The receipt needed to look like a proper corporate document, include
invoice and client details, Nexus branding, and a visible PAID stamp.
Another issue appeared after deployment: Render's free filesystem is
ephemeral, so a PDF saved locally may no longer exist after a restart or
redeployment. The dashboard could then return `Receipt file not found`.

**Prompt used**

> Review my existing PDFKit receipt generator and invoice receipt
> download flow. Ensure PDF generation completes before the file is read
> or emailed. If a saved receipt path points to a missing local file,
> handle regeneration safely where appropriate and update the invoice's
> receipt path. Preserve the existing receipt design and ownership
> checks. Explain the limitations of Render's local filesystem.

**Solution and verification**

-   Used PDFKit to generate the receipt with invoice details, client
    information, Nexus branding, and a PAID stamp.
-   Ensured the PDF write process completes before the file is used.
-   Added a missing-file check in the Stripe webhook flow so the receipt
    can be regenerated when needed.
-   Later updated the receipt download route to check for a missing PDF,
    regenerate it, save the new path, and then stream the file.
-   Deployed the change and confirmed that the dashboard displayed a
    successful receipt download message.

**Important limitation:** The current implementation stores receipts on
the local filesystem. Regeneration improves recovery, but it does not
provide permanent storage. Persistent cloud storage such as S3 or
Cloudinary would be a future improvement.

### Challenge 4: Email Delivery Failure and Resend Integration

**Why it was challenging**

After payment confirmation, the application also needed to email the
generated PDF receipt to the client. The initial SMTP-based delivery
timed out during webhook delivery, so the email integration needed to be
made more reliable.

**Prompt used**

> Investigate the email delivery timeout in my existing Stripe webhook
> workflow. Replace the SMTP-based delivery with the Resend API while
> keeping the existing PDF generation flow. Read the PDF only after it
> has finished writing, attach it in Base64 format, handle Resend API
> errors, and use environment variables for credentials. Do not hardcode
> secrets or change unrelated files.

**Solution and verification**

-   Switched receipt email delivery to the Resend API.
-   Read the completed PDF and converted its buffer to Base64 for the
    attachment.
-   Added checks for required environment variables and logging for
    delivery errors and success.
-   Replayed the Stripe test event.
-   Render logs confirmed successful email acceptance, and the receipt
    arrived in Gmail with a PDF attachment that opened correctly.

### Challenge 5: Vercel SPA Routing and Production Refresh

**Why it was challenging**

The React application worked during normal navigation, but refreshing a
route such as `/dashboard` returned Vercel's `404: NOT_FOUND`. The
deployment needed a rewrite so Vercel would serve the React entry point
for client-side routes.

**Prompt used**

> Help me fix direct-route and browser-refresh 404 errors in my deployed
> React + Vite application. Add the minimum Vercel SPA rewrite
> configuration so routes such as `/dashboard` resolve to `index.html`.
> Do not change the existing React Router setup or unrelated frontend
> files.

**Solution and verification**

Added `client/vercel.json` with this rewrite:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

The configuration was committed and deployed to Vercel. The production
deployment reached Ready status. The dashboard route was then checked
after refresh.

------------------------------------------------------------------------

## 3. Other Development Work

Alongside the major challenges, the project also required several
important implementation and finishing tasks.

| Area | Work completed |
|---|---|
| Authentication | JWT login, protected routes, and current-user verification |
| Role permissions | Separate Admin and Client access through backend middleware |
| Invoice management | Admin invoice creation and client-specific invoice listing |
| Payment integration | Stripe Checkout session creation and test-mode payment flow |
| Receipt experience | Receipt download endpoint with authentication and ownership checks |
| Frontend deployment | React + Vite application deployed on Vercel |
| Backend deployment | Express API deployed on Render and connected to MongoDB |
| Browser branding | Updated page title to `VaultPay \| Nexus Corporate Services` and added a custom purple shield favicon |
| Configuration | Used environment variables for deployment credentials and service configuration |

These tasks were important to complete the product, even though the most
difficult debugging work involved security, webhooks, receipts, email
delivery, and deployment behaviour.

## 4. Security and Integration Testing

The following scenarios were tested during development using Postman,
Stripe test mode, backend logs, and the deployed application.

| Test scenario | Expected result | Observed result |
|---|---|---|
| Protected endpoint without token | `401 Unauthorized` | Passed |
| Client accessing admin-only client directory | `403 Forbidden` | Passed |
| Admin accessing client directory | `200 OK` | Passed |
| Admin creating an invoice | `201 Created` | Passed |
| Client accessing another client's invoice | `403 Forbidden` | Passed |
| Client retrieving permitted invoices | `200 OK` | Passed |
| Client attempting to open `/admin/dashboard` | `403 Access Forbidden` | Passed |
| Verified Stripe webhook delivery | `200 OK` | Passed |
| PDF receipt generation and email delivery | Successful generation and delivery | Passed |
| Dashboard receipt download after the fix | Successful download | Passed |

*These results describe the scenarios tested during development; they
are not a claim of a complete independent penetration test.*

## 5. AI Collaboration and Development Approach

I used AI as a problem-solving assistant rather than treating its output
as code to copy without review.

My development approach was:

1.  Understand the requirement and inspect the existing implementation.
2.  Identify the actual issue using API responses, logs, or browser
    behaviour.
3.  Ask for a focused solution that fits the current project structure.
4.  Review the suggested change and avoid unrelated modifications.
5.  Test locally or through Postman.
6.  Verify the result again after deployment.
7.  Commit and push only the intended changes.

One important learning from this project was that a production issue can
involve several connected systems. The receipt download problem, for
example, involved the Stripe webhook, invoice record, local filesystem,
PDF generation, email service, and deployment environment.

## 6. Conclusion

VaultPay Financial Core gave me practical experience in building and
deploying a full-stack financial application. The most demanding work
was protecting invoice ownership, verifying Stripe payment events,
handling missing receipt files, resolving email delivery timeouts, and
fixing production routing behaviour.

The project also involved the everyday engineering work needed to bring
the application together: authentication, invoice APIs, frontend
integration, deployment configuration, and product branding.

AI assistance helped me investigate and evaluate solutions, while the
final changes were checked against the running application through
Postman, Stripe test events, Render logs, email delivery, and Vercel
deployment.

**The focus throughout development was to solve real issues, preserve
working functionality, and deliver a secure and testable application
without unnecessary complexity.**
