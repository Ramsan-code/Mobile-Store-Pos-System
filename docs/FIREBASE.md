# Firebase Authentication setup

1. Use a Firebase project approved for the POS environment. Register a Web app, enable **Authentication → Sign-in method → Email/Password**, and add the intended POS hostname to **Authorized domains**. Add localhost only to an approved development project when needed. Configure the password reset template and enable email enumeration protection where available.
2. Copy the web app's Firebase configuration into the six `VITE_FIREBASE_` entries in the existing ignored `.env` or the host build environment. The storage bucket value is web app metadata. The POS uses Firebase Authentication only.
3. Configure a service account with the Firebase Authentication permissions needed to verify sessions and manage identities. Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` on the server. Keep the web project and Admin project the same. Use an escaped multiline private key or a value with literal newlines.
4. Confirm connectivity to the explicitly named Atlas database, provision its business collections separately, and initialize the owner using the procedure in [User management](USER_MANAGEMENT.md).
5. Enable `VITE_POS_AUTH_MODE=firebase` for the browser and `POS_AUTH_MODE=firebase` for trusted API runtime. Hosted requests require an exact HTTPS `POS_ALLOWED_ORIGIN`. Validate the sign-in, account lifecycle, data boundaries and media flows in an approved isolated environment before opening hosted access.

Email/password identities and password resets are managed by Firebase. MongoDB holds the POS profile and access role. Cloudinary continues to store approved images. No live provider setup or hosted configuration was applied by this change.

See [Firebase email/password authentication](https://firebase.google.com/docs/auth/web/password-auth), [Firebase Admin setup](https://firebase.google.com/docs/admin/setup), and [Firebase session management](https://firebase.google.com/docs/auth/admin/manage-sessions).
