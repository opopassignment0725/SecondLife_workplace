# Multi-role account workflow

- An email identifies one account. New accounts register as buyers only.
- Profile → Start Selling requires the existing validated Malaysian city/state.
- The existing `Users.role` column stores entitlement: BUYER is buyer-only, SELLER grants both buyer and seller workspaces, ADMIN is admin-only. Existing seller accounts automatically have both capabilities. No physical database schema migration or seed reset is required.
- Sign-in starts non-admins in Buyer. Switch to Seller / Switch to Buyer calls the authenticated server endpoint, which verifies the stored entitlement and issues a signed mode-specific access token. Old tokens without a mode default to Buyer (Admin stays Admin).
- The same user ID and password are retained. The active workspace determines navigation and command permission. Orders and offers in the UI are scoped to the active workspace; profile deactivation checks both roles. Self-cart and self-offer operations are denied on the server, and checkout already denies self-purchase.
- The admin list displays dual-role accounts as both buyer and seller. Seller eligibility is not granted to admins or via arbitrary role switching.
- This change does not alter passwords, database credentials, or real records during installation. Activating a seller updates that account's existing role and region; if the old main application uses the same database, it will interpret that account as seller-only until it receives compatible code. Use designated test accounts.

## Local verification (Windows)

From the repository root:

```cmd
cd backend
.venv\Scripts\python.exe -m unittest discover -s tests -v
cd ..\frontend\web
npm run typecheck
npm test
npm run build
```

Restart the local backend and frontend. Test with a new email: register, inspect profile, reject an invalid seller region, activate with a valid location, switch back to Buyer, refresh, switch to Seller again, log out and log in (Buyer). Confirm same email and user ID, and that admin access is rejected for non-admins. Test an existing seller, ordinary buyer, and administrator. Use a second test account to test cart/offer/checkout across roles; verify own products cannot be purchased or offered on. Database credentials and .env must remain excluded from git.

This is an application-level entitlement change, not a new table. DBML and data dictionary document the revised semantics; fixture validation accepts seller-enabled users as buyers. The existing password implementation is unchanged and is not suitable for production security.
