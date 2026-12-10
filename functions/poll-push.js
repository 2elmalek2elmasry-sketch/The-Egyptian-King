const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "{}");
if (!serviceAccount.project_id || !serviceAccount.private_key) {
  throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON GitHub Actions secret.");
}

initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

const STATUS_MESSAGES = {
  submitted: ["Order received", "Your order has been received and is being reviewed."],
  processing: ["Order being prepared", "Your order is now being prepared."],
  shipped: ["Order shipped", "Your order has been shipped."],
  "out for delivery": ["Out for delivery", "Your order is on its way to you."],
  delivered: ["Order delivered", "Your order has been marked as delivered."]
};

function cleanStatus(value) {
  return String(value || "").trim().toLowerCase().replace(/[_-]+/g, " ");
}

async function main() {
  const orders = await db.collection("storeOrders").get();
  let checked = 0;
  let sent = 0;

  for (const orderDoc of orders.docs) {
    const order = orderDoc.data();
    const current = cleanStatus(order.status);
    if (!current || !STATUS_MESSAGES[current]) continue;

    const previous = cleanStatus(order.notificationStatus);
    if (!previous) {
      await orderDoc.ref.update({ notificationStatus: current });
      checked++;
      continue;
    }
    if (previous === current) continue;

    const [title, body] = STATUS_MESSAGES[current];
    const email = String(order.customerEmail || "").trim().toLowerCase();
    const orderId = String(order.orderId || "");
    if (!email || !orderId) continue;

    const subscriptions = await db.collection("pushSubscriptions")
      .where("orderId", "==", orderId)
      .where("customerEmail", "==", email)
      .get();

    const validDocs = subscriptions.docs.filter(doc => {
      const token = doc.data().token;
      return typeof token === "string" && token.length > 20;
    });

    if (validDocs.length) {
      const result = await getMessaging().sendEachForMulticast({
        tokens: validDocs.map(doc => doc.data().token),
        notification: { title, body },
        data: {
          orderId,
          status: current,
          url: "https://2elmalek2elmasry-sketch.github.io/The-Egyptian-King/"
        },
        webpush: {
          notification: {
            icon: "https://i.postimg.cc/T2cfkDwB/c4ab82a2-8641-4cc5-ae5-f439e5238d43.png",
            badge: "https://i.postimg.cc/T2cfkDwB/c4ab82a2-8641-4cc5-ae5-f439e5238d43.png",
            tag: "tek-order-" + orderId,
            renotify: true
          },
          fcmOptions: {
            link: "https://2elmalek2elmasry-sketch.github.io/The-Egyptian-King/"
          }
        }
      });
      sent += result.successCount;

      const removals = [];
      result.responses.forEach((response, index) => {
        if (!response.success && response.error &&
          ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(response.error.code)) {
          removals.push(validDocs[index].ref.delete());
        }
      });
      await Promise.all(removals);
    }

    await orderDoc.ref.update({ notificationStatus: current });
    checked++;
  }

  console.log(`Checked ${checked} orders; sent ${sent} push notification(s).`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
