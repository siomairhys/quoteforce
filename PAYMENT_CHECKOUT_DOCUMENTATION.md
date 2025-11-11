# Payment Checkout System Documentation

## Overview

This document describes the complete implementation of the public payment link checkout system, which supports dual payment processor integration with Stripe and QuickBooks. The system allows clients to pay quotes via a secure, tokenized public link after signing.

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Payment Flow](#payment-flow)
3. [Configuration](#configuration)
4. [API Endpoints](#api-endpoints)
5. [Client-Facing Pages](#client-facing-pages)
6. [Security](#security)
7. [Payment Processors](#payment-processors)
8. [Testing](#testing)
9. [Troubleshooting](#troubleshooting)

---

## System Architecture

### Components

```
┌─────────────────┐
│  Quote Created  │
└────────┬────────┘
         │
         ▼
┌─────────────────────┐
│ Generate Tokens:    │
│ - signingToken      │
│ - paymentToken      │
└────────┬────────────┘
         │
         ▼
┌─────────────────────────┐
│ Email Sent to Client    │
│ with Signing Link       │
└────────┬────────────────┘
         │
         ▼
┌──────────────────────────┐
│ Client Signs Quote       │
│ /sign/:signingToken      │
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Payment Method Selection         │
│ /choose-payment/:paymentToken    │
└────────┬─────────────────────────┘
         │
         ├──────────────┬───────────────┐
         │              │               │
         ▼              ▼               ▼
    ┌────────┐    ┌──────────┐   ┌──────────┐
    │ Stripe │    │QuickBooks│   │  Single  │
    │        │    │          │   │ Processor│
    │        │    │          │   │ Auto-    │
    │        │    │          │   │ Redirect │
    └───┬────┘    └────┬─────┘   └────┬─────┘
        │              │               │
        ▼              ▼               ▼
┌─────────────────────────────────────────┐
│ Payment Page                            │
│ /pay-quote/:paymentToken?processor=X    │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────┐
│ Payment Success │
│ Quote Marked    │
│ as Paid         │
└─────────────────┘
```

### Database Schema

#### Quotes Table
- `signingToken`: Unique token for signing page (SHA-256 hash)
- `paymentToken`: Unique token for payment page (SHA-256 hash)
- `signedAt`: Timestamp when quote was signed
- `paidAt`: Timestamp when payment was completed

#### Payment Settings Table
- `userId`: Owner of the payment configuration
- `stripeEnabled`: Boolean flag for Stripe
- `quickbooksEnabled`: Boolean flag for QuickBooks
- `stripeSecretKey`: Encrypted Stripe secret key
- `stripePublishableKey`: Encrypted Stripe publishable key
- `quickbooksAccessToken`: OAuth access token
- `quickbooksRefreshToken`: OAuth refresh token
- `quickbooksRealmId`: QuickBooks company ID
- `quickbooksTokenExpiresAt`: Token expiration timestamp

---

## Payment Flow

### Step 1: Quote Signing

**Public URL**: `https://your-domain.com/sign/:signingToken`

1. Client receives email with signing link
2. Client views quote preview
3. Client provides signature (4-field form for quotes, full form for proposals)
4. Server validates signature and updates quote status to "approved"
5. Server returns `paymentUrl` in response

**API Endpoint**: `POST /api/sign/:token`

**Request Body**:
```json
{
  "clientSignature": "data:image/png;base64,..."
}
```

**Response**:
```json
{
  "success": true,
  "message": "Quote signed successfully!",
  "paymentUrl": "https://your-domain.com/choose-payment/:paymentToken",
  "paymentToken": "abc123..."
}
```

### Step 2: Payment Method Selection

**Public URL**: `https://your-domain.com/choose-payment/:paymentToken`

This page determines which payment processors are enabled for the quote owner and shows appropriate UI:

#### Scenario A: Both Processors Enabled
Shows choice screen with two options:
- **Credit or Debit Card** (Stripe) - Pay with Visa, Mastercard, American Express, or Discover
- **QuickBooks Payments** (QuickBooks) - Pay with Bank Account (ACH), PayPal, Venmo, or eCheck

#### Scenario B: Only One Processor Enabled
Automatically redirects to that processor's payment page (no choice shown)

#### Scenario C: No Processors Enabled
Shows error message: "Payment Not Available"

**API Endpoint**: `GET /api/payment-settings/enabled/:paymentToken`

**Response**:
```json
{
  "stripe_enabled": true,
  "quickbooks_enabled": true
}
```

### Step 3: Payment Processing

**Public URL**: `https://your-domain.com/pay-quote/:paymentToken?processor=stripe`
or
`https://your-domain.com/pay-quote/:paymentToken?processor=quickbooks`

#### Stripe Payment Flow

1. **Fetch Quote Data**: `GET /api/pay-quote/:paymentToken`
2. **Create Payment Intent**: `POST /api/stripe/create-payment-intent`
3. **Load Stripe Elements**: Client-side Stripe.js initialization
4. **Collect Card Details**: Stripe Elements UI (CardNumberElement, CardExpiryElement, CardCvcElement)
5. **Confirm Payment**: Client-side `stripe.confirmCardPayment()`
6. **Mark as Paid**: `POST /api/pay-quote/:paymentToken/complete`

#### QuickBooks Payment Flow

1. **Fetch Quote Data**: `GET /api/pay-quote/:paymentToken`
2. **Collect Card Details**: Custom form (name, card number, expiry, CVC, address)
3. **Tokenize Card**: `POST /api/quickbooks/create-token`
4. **Create Charge**: `POST /api/quickbooks/create-charge`
5. **Mark as Paid**: Quote automatically marked as paid on successful charge

---

## Configuration

### 1. Stripe Configuration

#### Via Database (Recommended)
1. Navigate to Settings → Payment Processors
2. Click "Configure API Keys" on Stripe card
3. Enter:
   - **Stripe Secret Key**: `sk_test_...` or `sk_live_...`
   - **Stripe Publishable Key**: `pk_test_...` or `pk_live_...`
4. Click Save
5. Toggle Stripe to "Enabled"

Keys are encrypted with AES-256-CBC before storage.

#### Via Environment Variables (Fallback)
```bash
STRIPE_SECRET_KEY=sk_test_51...
VITE_STRIPE_PUBLIC_KEY=pk_test_51...
```

### 2. QuickBooks Configuration

#### OAuth Connection
1. Navigate to Settings → Payment Processors
2. Click "Connect QuickBooks"
3. Authenticate with QuickBooks (popup window)
4. Select your QuickBooks company
5. Authorize the application
6. System stores OAuth tokens automatically
7. Toggle QuickBooks to "Enabled"

#### OAuth Token Management
- **Access Token**: Valid for ~1 hour, auto-refreshes
- **Refresh Token**: Valid for ~100 days
- **Realm ID**: QuickBooks company identifier

#### Environment Variables
```bash
QUICKBOOKS_CLIENT_ID=your_client_id
QUICKBOOKS_CLIENT_SECRET=your_client_secret
QUICKBOOKS_ENVIRONMENT=sandbox  # or 'production'
```

### 3. Encryption Configuration

**Required Environment Variable**:
```bash
ENCRYPTION_KEY=64-character-hex-string
```

Generate with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## API Endpoints

### Public Endpoints (No Authentication)

#### Get Quote for Signing
```http
GET /api/sign/:token
```

**Response**:
```json
{
  "quote": {
    "id": "uuid",
    "title": "Project Quote",
    "total": "1000.00",
    "client": {
      "name": "John Doe",
      "email": "john@example.com"
    }
  },
  "alreadySigned": false
}
```

#### Submit Quote Signature
```http
POST /api/sign/:token
Content-Type: application/json

{
  "clientSignature": "data:image/png;base64,..."
}
```

**Response**:
```json
{
  "success": true,
  "paymentUrl": "https://your-domain.com/choose-payment/:paymentToken",
  "paymentToken": "token123"
}
```

#### Get Enabled Payment Processors
```http
GET /api/payment-settings/enabled/:paymentToken
```

**Response**:
```json
{
  "stripe_enabled": true,
  "quickbooks_enabled": false
}
```

#### Get Quote for Payment
```http
GET /api/pay-quote/:paymentToken
```

**Response**:
```json
{
  "quote": {
    "id": "uuid",
    "title": "Project Quote",
    "total": "1000.00",
    "client": {
      "name": "John Doe",
      "email": "john@example.com",
      "company": "Acme Corp"
    },
    "signedAt": "2025-11-11T10:00:00Z",
    "paidAt": null
  },
  "alreadyPaid": false,
  "requiresSignature": false
}
```

### Stripe Endpoints

#### Get Stripe Public Key
```http
GET /api/stripe/public-key
```

**Response**:
```json
{
  "publicKey": "pk_test_51..."
}
```

#### Create Payment Intent
```http
POST /api/stripe/create-payment-intent
Content-Type: application/json

{
  "amount": 100000,
  "metadata": {
    "quoteId": "uuid",
    "paymentToken": "token123"
  }
}
```

**Response**:
```json
{
  "clientSecret": "pi_123_secret_456"
}
```

#### Complete Payment
```http
POST /api/pay-quote/:paymentToken/complete
Content-Type: application/json

{
  "paymentIntentId": "pi_123"
}
```

**Response**:
```json
{
  "success": true
}
```

### QuickBooks Endpoints

#### Create Card Token
```http
POST /api/quickbooks/create-token
Content-Type: application/json

{
  "paymentToken": "token123",
  "card": {
    "name": "John Doe",
    "number": "4111111111111111",
    "expMonth": "12",
    "expYear": "2025",
    "cvc": "123",
    "address": {
      "streetAddress": "123 Main St",
      "city": "Sunnyvale",
      "region": "CA",
      "postalCode": "94086",
      "country": "US"
    }
  }
}
```

**Response**:
```json
{
  "token": "qb_token_123"
}
```

#### Create Charge
```http
POST /api/quickbooks/create-charge
Content-Type: application/json

{
  "paymentToken": "token123",
  "cardToken": "qb_token_123",
  "amount": "1000.00"
}
```

**Response**:
```json
{
  "success": true,
  "chargeId": "charge_123"
}
```

### Protected Endpoints (Require Authentication)

#### Get Payment Settings
```http
GET /api/payment-settings
Authorization: Required (session)
```

#### Update Payment Settings
```http
PUT /api/payment-settings
Authorization: Required (session)
Content-Type: application/json

{
  "processor": "stripe",
  "enabled": true
}
```

#### Save API Keys
```http
POST /api/payment-keys
Authorization: Required (session)
Content-Type: application/json

{
  "processor": "stripe",
  "stripeSecretKey": "sk_test_...",
  "stripePublishableKey": "pk_test_..."
}
```

---

## Client-Facing Pages

### Signing Page (`/sign/:token`)

**Features**:
- Quote preview display
- Signature capture (DocuSign-style 4-field form)
- Validation and submission
- Auto-redirect to payment selection after signing

**UI Components**:
- Quote details (title, client, amount)
- Signature input (canvas-based)
- Submit button
- Success confirmation

### Payment Method Selection (`/choose-payment/:token`)

**Features**:
- Displays available payment processors
- Large, clear selection buttons
- Automatic redirect if only one processor enabled
- Security reassurance message

**UI Components**:
- Stripe option (Credit/Debit Card)
- QuickBooks option (ACH/PayPal/Venmo/eCheck)
- Security badge

### Payment Page (`/pay-quote/:token`)

**Stripe Version** (`?processor=stripe`):
- Quote summary
- Cardholder name input
- Email input
- Stripe Elements integration:
  - Card number (with brand detection)
  - Expiry date
  - CVC
- Submit button with amount display
- Error handling

**QuickBooks Version** (`?processor=quickbooks`):
- Quote summary
- Cardholder name
- Card number (formatted)
- Expiry (month/year separate)
- CVC
- Billing address (street, city, state, zip)
- Submit button with amount display
- Error handling

**Common Features**:
- Loading states
- Error messages
- Success confirmation
- Already paid detection
- Signature requirement enforcement

---

## Security

### Token Generation

**Signing Token**:
```javascript
const signingToken = crypto.randomBytes(48).toString('base64url');
```

**Payment Token**:
```javascript
const paymentToken = crypto.randomBytes(48).toString('base64url');
```

### API Key Encryption

**Algorithm**: AES-256-CBC
**Key Size**: 32 bytes (256 bits)
**IV**: Random 16 bytes per record

**Encryption Flow**:
```javascript
const algorithm = 'aes-256-cbc';
const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex'); // 32 bytes
const iv = crypto.randomBytes(16);
const cipher = crypto.createCipheriv(algorithm, key, iv);
const encrypted = Buffer.concat([
  cipher.update(plaintext, 'utf8'),
  cipher.final()
]);
return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
```

**Decryption Flow**:
```javascript
const [ivHex, encryptedHex] = encryptedValue.split(':');
const iv = Buffer.from(ivHex, 'hex');
const encrypted = Buffer.from(encryptedHex, 'hex');
const decipher = crypto.createDecipheriv(algorithm, key, iv);
const decrypted = Buffer.concat([
  decipher.update(encrypted),
  decipher.final()
]);
return decrypted.toString('utf8');
```

### Payment Verification

**Stripe**:
- Server-side payment intent verification
- Amount validation (must match quote total exactly)
- Metadata validation (quoteId must match)
- Status check (must be 'succeeded')

**QuickBooks**:
- OAuth token validation and auto-refresh
- Amount validation
- Charge ID verification
- Realm ID association

### HTTPS Requirements

All public payment pages must be served over HTTPS in production to protect:
- Payment card data
- Personal information
- API keys and tokens

---

## Payment Processors

### Stripe Integration

**Supported Features**:
- Credit cards (Visa, Mastercard, Amex, Discover)
- Debit cards
- SCA compliance (Strong Customer Authentication)
- 3D Secure support
- Automatic currency detection

**Limitations**:
- Maximum transaction: $999,999.99 USD
- Minimum transaction: $0.50 USD
- Test mode vs. live mode keys

**Test Cards**:
```
Success: 4242 4242 4242 4242
Decline: 4000 0000 0000 0002
SCA Required: 4000 0025 0000 3155
```

**Error Handling**:
- Card declined: Display user-friendly message
- Insufficient funds: Suggest alternative payment method
- Network error: Retry mechanism
- Invalid card: Real-time validation

### QuickBooks Integration

**Supported Features**:
- Credit/debit card processing via custom form
- Card tokenization (server-side with QuickBooks Payments API)
- OAuth 2.0 authentication
- Automatic token refresh

**Payment Methods (Via API)**:
- ✅ Credit cards (Visa, Mastercard, Amex, Discover)
- ✅ Debit cards
- ❌ ACH bank transfers (NOT available via Payments API - requires invoice email workflow)
- ❌ PayPal (NOT available via Payments API - requires invoice email workflow)
- ❌ Venmo (NOT available via Payments API - requires invoice email workflow)
- ❌ eCheck (NOT available via Payments API - requires invoice email workflow)

**Important Limitation**: Despite the QuickBooks Payments branding suggesting multiple payment methods, the QuickBooks Payments API only supports credit/debit card processing. ACH, PayPal, Venmo, and eCheck are only available when customers receive invoice emails directly from QuickBooks Online and pay through the QuickBooks-hosted payment page (not via API)

**API Limitations**:
- US merchants only
- Requires OAuth approval
- Sandbox vs. production environments
- Token expiration (1 hour for access, ~100 days for refresh)

**OAuth Scopes Required**:
```
com.intuit.quickbooks.payment
com.intuit.quickbooks.accounting
```

**Environments**:
- Sandbox: `https://sandbox.api.intuit.com`
- Production: `https://api.intuit.com`

**Token Refresh**:
Automatic refresh occurs when:
- Access token expires (1 hour)
- Token expiring within 5 minutes
- Failed API call due to expired token

---

## Testing

### Test Quote Flow

1. **Create Test Quote**:
   - Amount: $100.00 (avoid Stripe's $999,999.99 limit)
   - Client email: Your test email
   - Send quote

2. **Sign Quote**:
   - Open signing link from email
   - Draw signature
   - Submit

3. **Select Payment Method**:
   - Choose Stripe or QuickBooks

4. **Complete Payment**:
   - **Stripe**: Use `4242 4242 4242 4242`, any future date, any 3-digit CVC
   - **QuickBooks**: Use test card from QuickBooks sandbox

5. **Verify**:
   - Check quote status updated to "paid"
   - Verify `paidAt` timestamp set
   - Check payment processor dashboard for transaction

### Testing Payment Processor Availability

**Both Enabled**:
```javascript
// Settings page should show both toggles ON
// Payment method selection page shows 2 options
```

**Only Stripe**:
```javascript
// Automatically redirects to Stripe payment page
// No selection screen shown
```

**Only QuickBooks**:
```javascript
// Automatically redirects to QuickBooks payment page
// No selection screen shown
```

**Neither Enabled**:
```javascript
// Shows "Payment Not Available" error
```

### Testing Error Scenarios

**Quote Not Signed**:
```
/pay-quote/:token → Shows "Signature Required" message
```

**Quote Already Paid**:
```
/pay-quote/:token → Shows "Already Paid" with date
```

**Invalid Token**:
```
/pay-quote/invalid → Shows "Payment Link Invalid"
```

**Amount Too Large (Stripe)**:
```
Amount > $999,999.99 → Shows "Payment Error" with clear message
```

**Expired QuickBooks Token**:
```
System auto-refreshes → Payment continues normally
```

---

## Troubleshooting

### Stripe Issues

**Problem**: "Failed to initialize payment system"
**Solution**: 
- Check Stripe public key is configured
- Verify environment variable `VITE_STRIPE_PUBLIC_KEY` or database entry
- Check browser console for Stripe.js loading errors

**Problem**: "Amount must be no more than $999,999.99"
**Solution**: 
- Reduce quote amount
- Consider splitting into multiple invoices
- Use QuickBooks for higher amounts

**Problem**: Payment intent stuck loading
**Solution**:
- Check server logs for Stripe API errors
- Verify Stripe secret key is valid
- Check quote amount is valid (min $0.50, max $999,999.99)

### QuickBooks Issues

**Problem**: "QuickBooks not connected"
**Solution**:
- Go to Settings → Payment Processors
- Click "Connect QuickBooks"
- Complete OAuth flow
- Verify connection shows "Connected"

**Problem**: "Failed to connect QuickBooks" in OAuth popup
**Solution**:
- Check `QUICKBOOKS_CLIENT_ID` and `QUICKBOOKS_CLIENT_SECRET`
- Verify redirect URI matches exactly in QuickBooks Developer Portal
- Ensure redirect URI includes `https://` protocol

**Problem**: "QuickBooks OAuth redirect URI mismatch"
**Solution**:
1. Go to developer.intuit.com
2. Navigate to your app → Keys & OAuth
3. Update Redirect URI to: `https://your-domain.com/api/quickbooks/callback`
4. Save changes
5. Retry connection

**Problem**: Token expired errors
**Solution**:
- System should auto-refresh tokens
- If persisting, disconnect and reconnect QuickBooks
- Check `quickbooksTokenExpiresAt` in database

### General Issues

**Problem**: "Payment method selection not showing"
**Solution**:
- Verify at least one processor is enabled in Settings
- Check `/api/payment-settings/enabled/:token` response
- If only one enabled, auto-redirect is intentional

**Problem**: "Signature required" after signing
**Solution**:
- Check quote `signedAt` field in database
- Verify signing endpoint returned success
- Clear browser cache and retry

**Problem**: "Already paid" but quote not marked
**Solution**:
- Check `paidAt` field in database
- Verify payment completion endpoint was called
- Check payment processor dashboard for actual charge

### Database Encryption Issues

**Problem**: "Decryption failed"
**Solution**:
- Verify `ENCRYPTION_KEY` is exactly 64 hex characters (32 bytes)
- Ensure key hasn't changed since encryption
- Check database entry format is `iv:encrypted`

**Problem**: "Encryption key missing"
**Solution**:
```bash
# Generate new key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Add to environment
export ENCRYPTION_KEY=<generated-key>
```

---

## Deployment Checklist

### Pre-Production

- [ ] Set `QUICKBOOKS_ENVIRONMENT=production`
- [ ] Update QuickBooks app to production keys
- [ ] Replace Stripe test keys with live keys
- [ ] Generate production encryption key
- [ ] Configure production database
- [ ] Set up HTTPS/SSL certificate
- [ ] Test complete flow in staging environment

### Production

- [ ] All payment processors tested with real cards
- [ ] Email delivery confirmed working
- [ ] Error monitoring configured
- [ ] Backup strategy in place
- [ ] Security audit completed
- [ ] PCI compliance verified (for card handling)
- [ ] Terms of service and privacy policy published

### Post-Deployment

- [ ] Monitor error logs
- [ ] Track payment success rates
- [ ] Review payment processor dashboards
- [ ] Set up alerts for failed payments
- [ ] Document any issues and resolutions

---

## Support & Resources

### Stripe
- Dashboard: https://dashboard.stripe.com
- API Docs: https://stripe.com/docs/api
- Test Cards: https://stripe.com/docs/testing

### QuickBooks
- Developer Portal: https://developer.intuit.com
- Payments API: https://developer.intuit.com/app/developer/qbpayments/docs/get-started
- OAuth Guide: https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization

### Internal
- Settings Page: `/settings` (Payment Processors tab)
- Database Schema: `shared/schema.ts`
- API Routes: `server/routes.ts`
- Encryption Utilities: `server/crypto.ts`

---

## Version History

**Version 1.0** (November 2025)
- Initial implementation
- Dual processor support (Stripe + QuickBooks)
- Database-stored encrypted API keys
- OAuth 2.0 for QuickBooks
- Two-step quote approval (signature → payment)
- Payment method selection page
- Automatic single-processor redirect
- Security enhancements (token-based, encrypted storage)

---

## Future Enhancements

### Potential Features
- ACH bank account payments via QuickBooks API
- Partial payments / payment plans
- Multiple payment methods per quote
- Payment reminder emails
- Payment receipt generation
- Refund processing
- Subscription/recurring payments
- Mobile-optimized payment pages
- Multiple currency support
- Payment analytics dashboard

### API Wishlist
- QuickBooks hosted checkout URL via API (currently not available)
- QuickBooks PayPal/Venmo direct integration (currently invoice-only)
- Stripe ACH Direct Debit support
- Webhook notifications for payment status changes
