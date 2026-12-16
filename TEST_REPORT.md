# Aura POS: QA Test Report

Deploy target: `demo.codebymamoon.com` (branch `demo-webpack-build`).

## Summary

| Module | Result | Notes |
|---|---|---|
| Front Desk (`/reception`) | PASS after fix | Service prices showed $0.00. Fixed in `44967f5`. Token numbers increment and persist after reload. "Save & Print" not tested. |
| POS Billing (`/billing`) | PASS after fix | Invoice was never saved because the API used non-existent columns. Rewritten in `dfc0e32`. Verified: stock 30→29, queue Completed, sale $90 with $5 discount. Print dialog not tested. |
| Management (`/management`) | PASS for add, attendance, salary, expense | Staff form lacked the required `phone` field and ignored errors (`1756d02`). Duplicate-salary 409 guard, attendance re-lock and status changes not tested. |
| Reports Hub (`/reports`) | PASS after fix | Schema mismatches fixed in `dfc0e32`. Date range was hardcoded to June 2026; now the current month (`594f5a4`). Negative currency shows as `$-1572.00` (cosmetic). Per-tab UI tables not individually checked. |
| Admin: service delete | FIXED, deploy pending verification | Delete called `/api/products`, which deleted a product with the same id, then renamed the service "Deleted". Now calls `DELETE /api/services`, which refuses (409) if the service has sales or queue history (`a79c033`). |

## Bugs found and fixed

| # | Problem | Fix | Commit |
|---|---|---|---|
| 1 | Services showed $0.00 because `selling_price` was the string "0.00" (truthy) | Numeric fallback to `price` | `44967f5` |
| 2 | Billing API used non-existent columns; invoices never saved | Rewritten: single transaction, row locks, server-side stock check, DB prices | `dfc0e32` |
| 3 | Reports API used `s.date` and `payment_date` (real columns: `created_at`, `date_paid`) | Schema names corrected | `dfc0e32` |
| 4 | Staff insert failed silently (`phone` NOT NULL, not sent) | Required field in API and form; errors shown | `1756d02` |
| 5 | Expense and salary submit handlers ignored failures | `res.ok` checks and alerts; duplicate salary returns 409 | `1756d02` |
| 6 | Reports default dates hardcoded to June 2026 | Current month, computed on mount | `594f5a4` |
| 7 | Service delete removed or renamed the wrong rows | Dedicated `DELETE /api/services` with history guard | `a79c033` |
| 8 | Public `/api/init` ran `mysqldump` and wrote backups with no auth | Route deleted; auto-call removed from layout | `a79c033` |
| 9 | Create user and Revoke Access open in demo | `DEMO_MODE=true` blocks POST and DELETE on `/api/admin/users` (403) | `a79c033` |

## Security notes (not fixed in this round)

- Passwords are stored and compared in plaintext (`SELECT ... WHERE username=? AND password=?`).
- Default credentials from the public schema (`admin/admin123`, `reception/reception123`) must be changed. Password rotation is being done by the owner.
- API routes have no server-side auth; the only check is a client-side localStorage session.
- `DEMO_MODE` guards user create and revoke only. Password change is intentionally not blocked.

## Open items

- **Set `DEMO_MODE=true` on Hostinger.** Not set yet, so the user-management guard is inactive. The owner needs to add it in hPanel (or via a full env replace that keeps `DB_PASSWORD`).
- **Run the demo seed once** against the live database: `DB_HOST=127.0.0.1 DB_USER=... DB_PASSWORD=... DB_NAME=... npm run seed:demo`. It is idempotent: a second run adds nothing. The seed was tested against a local MariaDB copy of the schema, not the live database.
- **Duplicate services** (`HydraFacial Pro` x2, `Hydra Facial`, `Hydra Ficail`) still exist. Delete each only after the owner confirms. The API refuses any service that has history.
- **Verify the admin service delete flow on the live site** (deploy `a79c033`). Expected: a service with history is refused; an unused one deletes.
- Untested: "Save & Print" print dialogs, console errors, attendance re-lock.

## Improvement suggestions (not built)

- Appointment booking with a calendar view per therapist.
- Patient history: past treatments, products used, notes and allergies per customer.
- Before/after photos per treatment, with consent tracking.
- WhatsApp reminders for appointments and follow-up treatments.
- Real authentication (hashed passwords, server-side sessions, role checks on every API route).
