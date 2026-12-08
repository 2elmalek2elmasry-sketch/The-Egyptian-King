# Event draw setup — required Firebase step
 
The website code is committed, but Firestore security rules are **not deployed by GitHub Pages**. Before collecting live entries:
 
1. Open the Firebase Console for project **the-egyptian-king-68e45**.
2. Go to **Firestore Database → Rules**.
3. Replace the current rules with the contents of `firestore.rules` in this repository and click **Publish**.
4. In **Authentication → Users**, make sure the store-owner account exists for `2el.malek.2el.masry@gmail.com`.
5. Test sign-in at `event-admin.html` using that account.

## What the workflow does

- The public entry page writes requests to `eventEntries` and blocks repeat submissions for the same event/order number in the browser.
- Checkout writes a customer-submitted order record to `storeOrders`.
- The admin dashboard only loads for the store-owner email. It requires a matching order ID + customer email, then asks the admin to confirm that the real payment/COD record was checked separately.
- The admin can mark entries verified/rejected, select a winner from verified entries, record the prize, and attempt to email the winner using the existing EmailJS template.
- Public winner history exposes only the winner's name, event and prize, not their email or order number.

## Important limitations

The current checkout is a browser-based flow. A customer-submitted Firestore order record is **not proof of payment** and can be forged by a determined user. PayPal payment capture and cash-on-delivery fulfilment must be checked against the actual provider/operations records before approving an entry or awarding a prize. A fully tamper-resistant automatic draw needs a trusted server-side payment webhook and server-side winner selection; GitHub Pages/client-side code alone cannot provide that guarantee.

Email delivery still depends on the existing EmailJS service/template settings. Test with a controlled entry before announcing a live draw.
