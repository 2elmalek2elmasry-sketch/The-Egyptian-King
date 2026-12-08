const { onDocumentCreated, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

initializeApp(); 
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

async function sendToSubscriptions(order, title, body) {
  if (!order || !order.orderId || !order.customerEmail) return;
  const email = String(order.customerEmail).trim().toLowerCase();
  const snap = await db.collection("pushSubscriptions")
    .where("orderId", "==", String(order.orderId))
    .where("customerEmail", "==", email)
    .get();
  if (snap.empty) return;

  const docs = snap.docs.filter(d => typeof d.data().token === "string" && d.data().token.length > 20);
  if (!docs.length) return;

  const tokens = docs.map(d => d.data().token);
  const response = await getMessaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: {
      orderId: String(order.orderId),
      status: cleanStatus(order.status),
      url: "https://2elmalek2elmasry-sketch.github.io/The-Egyptian-King/"
    },
    webpush: {
      notification: {
        icon: "https://i.postimg.cc/T2cfkDwB/c4ab82a2-8641-4cc5-ae5-f439e5238d43.png",
        badge: "https://i.postimg.cc/T2cfkDwB/c4ab82a2-8641-4cc5-ae5-f439e5238d43.png",
        tag: "tek-order-" + String(order.orderId),
        renotify: true
      },
      fcmOptions: {
        link: "https://2elmalek2elmasry-sketch.github.io/The-Egyptian-King/"
      }
    }
  });

  const removals = [];
  response.responses.forEach((result, index) => {
    if (!result.success && result.error &&
      ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(result.error.code)) {
      removals.push(docs[index].ref.delete());
    }
  });
  await Promise.all(removals);
}

exports.notifyWhenCustomerSubscribes = onDocumentCreated("pushSubscriptions/{subscriptionId}", async event => {
  const sub = event.data.data();
  if (!sub || !sub.orderId || !sub.customerEmail || !sub.token) return;
  const email = String(sub.customerEmail).trim().toLowerCase();
  const orders = await db.collection("storeOrders")
    .where("orderId", "==", String(sub.orderId))
    .where("customerEmail", "==", email)
    .limit(1).get();
  if (orders.empty) return;
  const order = orders.docs[0].data();
  const [title, body] = STATUS_MESSAGES.submitted;
  await sendToSubscriptions(order, title, body);
});

exports.notifyWhenOrderStatusChanges = onDocumentUpdated("storeOrders/{orderDocId}", async event => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const previous = cleanStatus(before.status);
  const current = cleanStatus(after.status);
  if (!current || current === previous) return;
  const message = STATUS_MESSAGES[current];
  if (!message) return;
  await sendToSubscriptions(after, message[0], message[1]);
});
