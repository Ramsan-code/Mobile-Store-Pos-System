# Employee accounts and owner setup

A trusted operator creates the first enabled Firebase email/password identity in the approved project and verifies ownership of the email address before linking it as owner. Use the existing ignored `.env` with Firebase Admin settings, `POS_AUTH_MODE=firebase` and the explicit Atlas database name. Run locally with Node 24.

```sh
npm run auth:init-owner -- owner@example.com "Owner Name"
```

Use the intended account's address and name. The script accepts an existing verified Firebase identity, sets up profile indexes and commits a single-use shop marker, profile and audit event in one transaction. There is no bootstrap API or public app signup. The employee endpoints cannot create, demote, disable or remove an owner profile. Protect the Firebase console and MongoDB operator privileges separately.

## Verify the first owner email

Ask a trusted operator for a Firebase email verification message. From a trusted local Firebase client, the owner signs in and the client calls `sendEmailVerification` for the signed-in user. Alternatively, a trusted Firebase administrator can generate a verification link with `generateEmailVerificationLink` and deliver it exclusively to the intended mailbox through an approved private mail channel. The Admin SDK returns the link and mail delivery is a separate step. Treat the link as a credential and omit it from logs, tickets and chat. [Firebase Web user management](https://firebase.google.com/docs/auth/web/manage-users#send_a_user_a_verification_email) · [Firebase Admin email action links](https://firebase.google.com/docs/auth/admin/email-action-links#generate_email_verification_link)

Open the link from the inbox. A trusted operator then checks the exact account with Firebase Admin and confirms it is enabled, email verified and has the password provider. Before running the owner command, confirm that the service account email, private key and project match, the server runs in Firebase mode and the intended development database is reachable.

Open **Users** as the owner to create a manager or cashier. Enter name, email, optional phone and optional existing employee link. Activate the new account and select **Send password reset** so the employee can set their own password. The server generates an initial random password, uses it only with Firebase, and never returns it. The owner's browser session remains active. Disable an account to block both API and Firebase access. Use Activate to restore access, and use Edit to update name, phone, employee link and role. Email is the stable login identifier in this editor. Review last sign-in and the latest 50 recorded actions from Users. Employee links never change existing employee records or salary payments.

If interrupted account creation leaves a Firebase identity without a MongoDB profile, confirm the exact UID, email and transaction outcome before resolving it with an authorized operator. It remains unable to access POS records. If a server termination leaves a `lifecycleOperation` lock, keep the employee fenced, reconcile the Firebase and MongoDB states, clear the lock only after confirming no request is still running, then retry the owner action.
