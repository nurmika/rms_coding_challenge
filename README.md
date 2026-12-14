# RMS Coding Challenge

[![Cypress Tests](https://github.com/nurmika/rms_coding_challenge/actions/workflows/run_tests.yaml/badge.svg)](https://github.com/nurmika/rms_coding_challenge/actions/workflows/run_tests.yaml)

Automated UI and API test suite built with **Cypress** and **TypeScript** for two publicly available demo targets, executed continuously via **GitHub Actions**.

## How to Run

```bash
# Install dependencies (Cypress, TypeScript)
npm install

# Run all tests headlessly
npx cypress run

# Open the interactive Cypress Test Runner
npx cypress open
```

### Prerequisites

- Node.js and npm (LTS)
- Google Chrome (used for headless test execution)

## CI/CD

Tests run automatically on GitHub Actions (ubuntu-latest) using headless Chrome.

## UI Testing

Target: [https://www.demoblaze.com/index.html](https://www.demoblaze.com/index.html)

### Covered Scenarios

- **Full E2E checkout flow:**
  1. Create a new account (using a unique generated username)
  2. Log in
  3. Add three items (one from each category) to the cart
  4. Verify the cart total
  5. Remove one item from the cart
  6. Verify the updated cart total
  7. Place the order and confirm the purchase dialog

- **Category integrity:** Verifies that items across `Phones`, `Laptops`, and `Monitors` do not intersect and match the complete paginated homepage catalog.
- **Image loading:** Verifies all catalog product images load cleanly (`complete === true`, `naturalWidth > 0`) across all pages.
- **Carousel navigation:** Verifies forward/backward navigation and wrap-around across all slides.
- **Form validation (negative):** Verifies order submission is blocked when required fields (`Name` / `Credit card`) are empty.
- **Authentication validation (negative):** Verifies duplicate signup (`"This user already exist."`), non-existent user login (`"User does not exist."`), and wrong-password login (`"Wrong password."`) are rejected.

### Bugs Found

#### BUG-001: Checkout succeeds with an empty cart

_(Covered by a skipped test in the UI spec)_

- **Steps to reproduce:**
  1. Open the homepage with an empty cart and navigate to **Cart**.
  2. Click **Place Order**.
  3. Fill in valid order details and click **Purchase**.
- **Expected:** Order placement is disabled or rejected when the cart is empty.
- **Actual:** Purchase succeeds and displays `"Thank you for your purchase!"`.

#### BUG-002: Order form accepts whitespace-only values for Name and Credit Card

- **Steps to reproduce:**
  1. Add any product to the cart and open **Cart** -> **Place Order**.
  2. Enter only spaces (e.g., `"   "`) in **Name** and **Credit card**.
  3. Click **Purchase**.
- **Expected:** Whitespace is trimmed and validation rejects the form with `"Please fill out Name and Creditcard."`.
- **Actual:** Purchase succeeds without error.

#### BUG-003: Missing format validation on Credit Card field

_(While fake card details are expected on a demo store, the field does not even enforce basic numeric/length validation)_

- **Steps to reproduce:**
  1. Add any product to the cart and open **Cart** -> **Place Order**.
  2. Enter a valid name and arbitrary non-numeric text (e.g., `"abc"`) in **Credit card**.
  3. Click **Purchase**.
- **Expected:** Form rejects non-numeric or invalid card numbers.
- **Actual:** Purchase succeeds with any non-empty string.

## API Testing

Target: [https://simple-books-api.click/](https://simple-books-api.click/). The API Documentation can be found [here](https://github.com/vdespa/introduction-to-postman-course/blob/main/simple-books-api.md).

### Covered Scenarios

- **Health & catalog contract:** `GET /status`, `GET /books`, and `GET /books/:bookId` verifying status codes, JSON `Content-Type`, required fields, data types, unique IDs, and optional fields (`isbn`).
- **Query parameters & boundaries:** Positive filtering (`?type=fiction`, `?limit=2`) and invalid inputs (`?type=invalidType`, `?limit=25` -> `400`).
- **Authentication & registration:** Dynamic client registration (`POST /api-clients` using `crypto.randomUUID()`), duplicate email rejection (`409`), and unauthorized access enforcement (`401`).
- **Order CRUD lifecycle:** Dynamically selects an in-stock book, creates an order (`POST /orders`), verifies listing (`GET /orders`) and retrieval (`GET /orders/:orderId`), updates `customerName` (`PATCH`), deletes the order (`DELETE`), and confirms removal (`404`).
- **Negative lookups & stock rules:** Non-existent book ID (`404`) and ordering an out-of-stock book (`404`).
- **Cross-client order isolation (negative):** Registers a second client, places an order under it, and verifies another authenticated client cannot access that order (`404`).

### API Observations

- `GET /books/:bookId` exposes internal database attributes (`PK`, `SK`, `GSI1PK`, `GSI1SK`, `entityType`) in the public JSON response.
