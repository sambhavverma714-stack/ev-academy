# Payment Test Plan (Razorpay TEST MODE ONLY)

**Use only Razorpay TEST keys (`rzp_test_...`). Never use live keys for these tests.**  
Test payments are not real settlements. Do not expect real refunds/settlement.

## Preconditions
- Render backend has `RAZORPAY_KEY_ID=rzp_test_...` and `RAZORPAY_KEY_SECRET=...` (test).
- `RAZORPAY_WEBHOOK_SECRET` set if testing webhook.
- Frontend points to backend; CORS allows frontend origin.
- A test student account exists and is email-verified.

## Manual test cases

| # | Scenario | Steps | Expected result | Result | Screenshot |
|---|---|---|---|---|---|
| 1 | Successful card payment | Buy a paid course, choose Card, pay with Razorpay test card success flow | Payment verified, enrollment unlocked, receipt/payment appears in admin payments, course accessible |  |  |
| 2 | Failed payment | Start checkout, use a failing test method/card | Payment not marked paid, course remains locked, failure shown safely |  |  |
| 3 | Cancelled checkout | Open checkout and close/cancel Razorpay modal | No enrollment, no paid record |  |  |
| 4 | Duplicate verify | Complete payment, repeat verify call (or refresh/return) | No double enrollment, no duplicate paid record |  |  |
| 5 | Tampered signature (API) | Call `/api/payments/verify` with wrong signature | 400, payment not marked paid |  |  |
| 6 | Amount/price tampering | Attempt to pay with modified client amount (server creates order from DB price) | Server order uses DB course price; mismatch cannot mark paid |  |  |
| 7 | Already-owned course | Try to buy an already enrolled course | 409 / friendly "already enrolled" |  |  |
| 8 | Webhook payment.captured | Send valid signed webhook for an order | Order marked paid, enrollment unlocked |  |  |
| 9 | Webhook invalid signature | Send webhook with bad signature | 400 rejected |  |  |
| 10 | Webhook replay | Send same valid webhook twice | Idempotent; no duplicate enrollment/payment |  |  |
| 11 | Close browser after pay (webhook) | Pay successfully but close tab before frontend verify; webhook configured | Webhook marks paid; student sees course unlocked after refresh |  |  |

## Razorpay test details
- Use Razorpay test mode dashboard and test cards/UPI per Razorpay docs.
- Test UPI IDs commonly used by Razorpay: `success@razorpay` (success), `failure@razorpay` (failure) — confirm in current Razorpay dashboard/docs.
- Check: Razorpay Dashboard (test) payment/order, Admin > Payments, student dashboard/course access.

## Webhook setup (manual)
1. Razorpay Dashboard (test mode) > Developers > Webhooks > Add New Webhook.
2. URL: `https://ev-academy-backend.onrender.com/api/payments/webhook`
3. Secret: generate a strong secret; set same value as `RAZORPAY_WEBHOOK_SECRET` on Render.
4. Active events: `payment.captured`, `payment.failed`, `order.paid`.
5. Save and send a test webhook.

## Go-live note
- Real payments require Razorpay KYC/account activation and LIVE keys on Render only.
- Switch webhook to live mode with live secret.
- Test-mode payments cannot be settled/refunded as real money.
