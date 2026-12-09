# KENNIX Finance portal

The Finance & Accounts team's portal (CRM corrections 2, items 18–19). It runs on the live KENNIX
API (`/api/v1/finance/`), never on preview data, like the super admin portal.

- **Payments due:** every payment raised and not yet received, oldest due date first: the 20%
  initial payment (raised when the tri-party agreement is signed), each construction milestone
  (raised when the Quality Engineer clears the stage) and the final settlement (5% plus approved
  variations, raised when the customer accepts the house). A payment is due 7 days after it is
  raised unless Finance moves the date. Reminders go to the customer and Finance twice a day from
  5 days before the due date until it is received.
- **Clients:** everyone from the initial payment on, with the contract value, what is received and
  what is next.
- **Client page:** the contract, the payment schedule, record a payment (part payments are fine),
  move a due date (with a reason), the changes and variations, the Final Financial Reconciliation
  (Project Management stage 12A, with the statement file) and the NOC (no dues), which only the
  Finance Manager signs. The next construction stage, Architecture stage 13 and checkpoint 4 wait
  for Finance.

Only Finance, the customer and the super admin see amounts: the other teams' portals show shares
and statuses.

## Who signs in
Finance Manager (`manager`), Finance Executive (any other Finance role) and the super admin. Preview
accounts (`rohini.iyer@kennix.in`, `aakash.verma@kennix.in`, password `Preview@123`) are offered on
the sign-in page only in local dev; a deployed build neither shows nor contains them unless
`VITE_PREVIEW_LOGINS=true`.

## Run
```bash
npm install
npm run dev -- --port 5185   # VITE_API_URL defaults to http://localhost:8000/api/v1
```
Before pushing: `npm run lint && npm run typecheck && npm test && npm run build`.

Hosted on Vercel (team `kennix-main`) at `finance.kennix.in`, with `VITE_API_URL` set to the API.
