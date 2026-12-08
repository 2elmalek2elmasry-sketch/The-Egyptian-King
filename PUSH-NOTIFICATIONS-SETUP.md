# Customer order push notifications
 
The website code and Cloud Functions are prepared, but push delivery is not active until the Firebase project setup below is completed.

## One-time Firebase setup

1. In Firebase Console, open **Authentication → Sign-in method** and enable **Anonymous** sign-in.
2. Open **Project settings → Cloud Messaging → Web configuration** and create a Web Push certificate key pair. Copy the **public VAPID key**.
3. Replace `REPLACE_WITH_FIREBASE_WEB_PUSH_CERTIFICATE_KEY` in `order-success.html` with that public key. Do not put the private key in the website.
4. Deploy the Firestore rules, indexes and Cloud Functions from the repository root:
   ```sh
   npm install -g firebase-tools
   firebase login
   firebase use the-egyptian-king-68e45
   cd functions && npm install && cd ..
   firebase deploy --only firestore:rules,firestore:indexes,functions
   ```
5. Cloud Functions deployment requires the Firebase project to use the **Blaze** billing plan. Check the current pricing and set budget alerts before enabling billing. Do not enable billing unless the account owner approves it.

## How it works

- The custom opt-in popup appears on the order confirmation page.
- Only after the customer taps **ENABLE UPDATES** does the browser ask for notification permission.
- After permission, the page creates a Firebase anonymous session, registers the service worker and saves a device token for that specific order.
- A Cloud Function sends the initial order-received message when the subscription is saved.
- When an admin changes `storeOrders.status` to `processing`, `shipped`, `out for delivery`, or `delivered`, another Cloud Function sends the matching update.
- Push tokens are not readable by customers. The Cloud Functions use the Admin SDK to send messages.

## Platform note

On Android and desktop browsers, supported browsers can receive web push without installing the site. On iPhone and iPad, Apple requires web push to be used from a web app added to the Home Screen. The website cannot bypass that requirement.

## Test

1. Finish the Firebase setup and deploy.
2. Place a test order using an email address you control.
3. On the order confirmation page, tap **ENABLE UPDATES** and allow the browser permission.
4. In Firestore, confirm a `pushSubscriptions` document appears.
5. As an admin, change that order's status in `storeOrders` to `processing`; the subscribed device should receive an update.
