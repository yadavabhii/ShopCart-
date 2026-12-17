# ShopCart — full-stack test e-commerce upgrade

Based on your existing Create React App repository (main, commit 3aa10d6).
The existing logo, navigation, homepage banners, product photography, responsive
styles and category routes remain. The store now loads **36 clothing products**
from MongoDB, with distinct names, sizes and sample INR prices. Cart quantities
and size variants persist locally. Guest checkout creates orders in MongoDB.

## Windows / VS Code setup

1. Extract the ZIP to a new folder so your original copy stays safe. Open
   `ShopCart-FullStack` in VS Code with File > Open Folder. You should see
   `package.json`, `src`, `public` and `server`.
2. Check Node and npm in PowerShell: `node -v` and `npm.cmd -v`.
   Node 20+ is required; an actively supported Node LTS is recommended.
   `npm.cmd` avoids the PowerShell npm.ps1 restriction.
3. Set up **MongoDB Community Server** locally on Windows (install as a Windows
   service), or use a MongoDB Atlas connection string. MongoDB Compass alone is
   a graphical client, not the database server.
   - Community: https://www.mongodb.com/try/download/community
   - Atlas: https://www.mongodb.com/atlas/database
   - Local default: `mongodb://127.0.0.1:27017/shopcart`.
   - Atlas: create a database user, allow only your own IP and use the supplied
     connection string with the correct database name and URL-encoded password.
   - If installed as a Windows service, check `Get-Service MongoDB` and start it
     in an administrator PowerShell if required. Never disable security features.
4. Open terminal 1 in VS Code (Ctrl+J). From the project root:

   ```powershell
   cd server
   npm.cmd install
   Copy-Item .env.example .env
   ```

   Open `server/.env` and leave the local MongoDB URL and PAYMENT_MODE=demo
   unchanged, or replace MONGODB_URI with your own Atlas URI. Do not share it.

   ```powershell
   npm.cmd run seed
   npm.cmd start
   ```

   Expected: Catalog ready: 36 products; API ready on port 5000 (demo).
   Check http://localhost:5000/api/health and http://localhost:5000/api/products.
   Leave terminal 1 running.
5. Click + in the VS Code terminal panel to open **terminal 2**. Make sure you
   are in the root (not server; use `cd ..` only if needed).

   ```powershell
   npm.cmd ci
   npm.cmd start
   ```

   Go to http://localhost:3000/. Stop a server with Ctrl+C.
   After first setup you only need to start the two servers again.

## Demo mode (no payment API keys)

Select a product, pick a size, click Add to Cart or Buy Now; change quantities
in the cart, continue to checkout, enter **fictional** delivery details and
continue to payment. For example Demo User, demo@example.com, 9999999999,
Demo Street, Patna, 800001. Click simulate success or failure. The server stores
a demo_paid order only on simulated success. No real payment or UPI app is used.
Products and orders appear in MongoDB collections `products` and `orders`.

## Razorpay actual test-mode integration (free test keys, no live keys)

1. Open https://dashboard.razorpay.com/ and sign in/create your own account if
   you want to test with Razorpay. Switch to Test Mode and generate test API keys.
2. Open server/.env and set:

   ```dotenv
   PAYMENT_MODE=razorpay_test
   RAZORPAY_KEY_ID=rzp_test_REPLACE_WITH_YOUR_KEY_ID
   RAZORPAY_KEY_SECRET=REPLACE_WITH_YOUR_TEST_SECRET
   ```

   These are placeholders; replace them yourself. Keep the secret only in
   server/.env, never in src, GitHub, screenshots or chat. Live keys are rejected.
   Check Dashboard payment capture settings for automatic capture.
3. Restart the backend (Ctrl+C, then npm.cmd start in server). If a demo order
   was pending, first finish/leave it in demo mode; then switch modes.
4. Return to checkout and submit delivery details. The server creates a Razorpay
   order, and Checkout opens with UPI as the only configured payment method.
5. In the test UPI screen use **success@razorpay** to simulate success and
   **failure@razorpay** to test failure, when the option is offered by Razorpay.
   No real PIN or funds needed. On success, server validates callback signature
   and fetches payment status; only a matching captured UPI payment can become
   test_paid. If capture is delayed, close checkout and Check payment status.
6. Actual UPI deep links (PhonePe/Google Pay), QR transfers and settlement need
   an approved live integration and are not enabled here. Test checkout UI and
   supported payment options are controlled by Razorpay.

Official steps:
- https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/
- https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/configure-payment-methods/

## API and source layout

```
src/
  Context/ShopContext.jsx       Database catalog + local cart
  Pages/Checkout.jsx            Guest delivery form + payment/receipt
  components/CartItems/         Quantity controls
  components/ProductDisplay/    Size selection and Buy Now
  api.js                        HTTP client and INR formatting
  checkout.css                  New features matching existing red accent
server/
  index.js                      Product/order/payment/recovery API
  models.js                     Mongoose models
  catalog.json                  36 seed products
  seed.js                       Safe repeatable seed (does not overwrite)
  payment.js                    Validation, pricing and HMAC verification
  test/payment.test.js          Automated unit tests
  .env.example                  Local configuration
```

- GET /api/health
- GET /api/products
- POST /api/orders (items with productId, size, quantity, customer)
- POST /api/orders/:id/demo (demo only)
- POST /api/orders/:id/verify (signed Razorpay callback)
- POST /api/orders/:id/status (server-side status recovery)
Order-specific calls require the random X-Order-Token. The server stores its hash.
The server trusts MongoDB prices rather than browser totals; amounts are integer
paise. The Razorpay order ID must match the server record, must pass timing-safe
HMAC verification, and must have captured UPI status, currency and amount.
Repeated completion updates are guarded by pending status and unique payment ID.

## Testing

Backend unit tests:
```powershell
cd server
npm.cmd test
```

Manual checklist:
- [ ] API health responds, 36 products show and categories load.
- [ ] Select invalid/no size: cannot add item. Two sizes become distinct lines.
- [ ] Quantity +/- and refresh cart; total uses INR.
- [ ] Empty cart cannot start an order.
- [ ] Complete successful demo payment; see demo_paid in MongoDB.
- [ ] Failed demo payment remains pending; retry is possible.
- [ ] In Razorpay test mode: test success, failure and dismissal; check status.
- [ ] Never use real customer details, real UPI PINs, or live keys.

## Scope and limitations

This is a learning/test build, not a production retail system. Product names and
INR prices are sample catalog data chosen to fit original images. Cart is local
to the browser; orders are in MongoDB. Original login screen had no backend, so
it is replaced with a guest-shopping notice rather than pretending to log in.
No user accounts, admin UI, inventory reservation, real shipping/tax, refunds,
live payments or public production deployment are included. Pending checkout is
remembered in the current browser tab. Test order recovery uses the gateway
API, not webhooks; production would need webhooks, authenticated order history,
inventory, privacy/security review, HTTPS, deployment and a real merchant setup.

Do not commit server/.env or node_modules. To push this yourself, copy the
updated source into a backup branch of your existing Git project, then review
git diff before committing. Do not overwrite your working original blindly.

### Verification for this release

React dependencies installed and `npm run build` compiled successfully.
All five Node unit tests passed. MongoDB binaries could not start in the
restricted testing environment, so MongoDB-backed request/response testing
and a real Razorpay test transaction remain to be verified using the checklist
above on your Windows computer. No live credentials were used.
