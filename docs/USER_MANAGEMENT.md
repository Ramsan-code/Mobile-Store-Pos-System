# Employee accounts and owner setup

A trusted operator links an existing, enabled Firebase email/password identity after the owner verifies the mailbox. Use the existing ignored `.env` with Firebase Admin settings, `POS_AUTH_MODE=firebase` and the explicit approved development Atlas database name. Run locally with Node 24.

## Verify the first owner email

1. In the ignored local `.env`, set `VITE_POS_AUTH_MODE=firebase` and `POS_AUTH_MODE=firebase`. Run `npm run dev` and open the local URL printed by Vite.
2. Enter the existing Firebase account email and password directly into the POS and select **Sign in**. If needed, enter the account email and select **Forgot password?** to begin the Firebase reset flow.
3. On **Verify your email**, select **Send Verification Email**. Check the inbox and spam folder for the Firebase message. **Resend Verification Email** becomes available after 60 seconds. Keep the link private.
4. Open the link, return to the same POS tab, and select **I Have Verified My Email**. The POS reloads the Firebase identity and forces a fresh token. A verified identity awaiting a POS profile stays outside the workspace until the operator links it.

## Link the verified identity

Confirm the service-account email and private key come from the same credential for the approved Firebase project and confirm the intended Atlas development target is reachable. The read-only check verifies the intended identity without connecting to Atlas.

```sh
npm run auth:init-owner -- --check owner@example.com
npm run auth:init-owner -- owner@example.com "Owner Name"
```

Run the second command only after the first reports verified and the operator has confirmed the Atlas target. The command sets up profile indexes and commits the single-use shop marker, Owner profile keyed by the exact Firebase UID, and audit event in one transaction. Select **Retry** in the POS when the command succeeds. Employee account administration targets Manager, Cashier and Repairer accounts. Owner accounts are protected. Protect Firebase console and MongoDB operator privileges separately.

A linked Owner also needs an initialized workspace in the same database. If the POS reports that the Atlas database has not been initialized, check for the shop settings document and business data before restoring an approved backup or explicitly provisioning an empty development workspace. See [Database Initialization](DATABASE_INITIALIZATION.md) and [Database Migration](DATABASE_MIGRATION.md).

## Employee sign-in and management

Open **Users** as the owner to create a Manager, Cashier or Repairer. Enter name, email, optional phone and optional existing employee link. Activate the new account and select **Send password reset** so the employee can set their own password. The server generates an initial random password, uses it only with Firebase, and never returns it. The owner's browser session remains active. Disable an account to block both API and Firebase access. Use Activate to restore access, and use Edit to update name, phone, employee link and role. Email is the stable login identifier in this editor. Review last sign-in and the latest 50 recorded actions from Users. Employee links never change existing employee records or salary payments.

If interrupted account creation leaves a Firebase identity without a MongoDB profile, confirm the exact UID, email and transaction outcome before resolving it with an authorized operator. It remains unable to access POS records. If a server termination leaves a `lifecycleOperation` lock, keep the employee fenced, reconcile the Firebase and MongoDB states, clear the lock only after confirming no request is still running, then retry the owner action.

## Individual employee permissions

The Owner can open **Users → Permission management** to select an account, inspect its payroll link, apply a Manager, Cashier or Repairer template, and independently configure pages and actions. Review the sidebar preview, enter a change reason and save. New accounts start disabled with no business grants. Use the existing activation and reset actions when onboarding is ready. Existing accounts inherit their existing operational grants until an Owner saves an assignment. See [Employee access control](RBAC.md).
