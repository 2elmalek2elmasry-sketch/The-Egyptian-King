importScripts("https://www.gstatic.com/firebasejs/9.15.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.15.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAOtDF71w3oXICE04c9CGtz_prRHBnMq6c",
  authDomain: "the-egyptian-king-68e45.firebaseapp.com",
  projectId: "the-egyptian-king-68e45",
  storageBucket: "the-egyptian-king-68e45.firebasestorage.app",
  messagingSenderId: "94881816710",
  appId: "1:94881816710:web:10fca569f1b43c583ab107",
  measurementId: "G-ZR0FBN0PRV"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(payload => {
  const notification = payload.notification || {};
  const data = payload.data || {};
  self.registration.showNotification(notification.title || "THE EGYPTIAN KING", {
    body: notification.body || "There's an update to your order.",
    icon: "https://i.postimg.cc/T2cfkDwB/c4ab82a2-8641-4cc5-ae5-f439e5238d43.png",
    badge: "https://i.postimg.cc/T2cfkDwB/c4ab82a2-8641-4cc5-ae5-f439e5238d43.png",
    tag: "tek-order-" + (data.orderId || "update"),
    data: { url: data.url || "https://2elmalek2elmasry-sketch.github.io/The-Egyptian-King/" }
  });
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = event.notification.data && event.notification.data.url
    ? event.notification.data.url
    : "https://2elmalek2elmasry-sketch.github.io/The-Egyptian-King/";
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(windowClients => {
    for (const client of windowClients) {
      if ("focus" in client) {
        client.navigate(target);
        return client.focus();
      }
    }
    return clients.openWindow(target);
  }));
});
