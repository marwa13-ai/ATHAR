const path = require('path');

module.exports = {
  PORT: process.env.PORT || 3000,
  ADMIN_TOKEN: process.env.ADMIN_TOKEN, // sans token, l'admin est désactivé
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  NOTIFY_TO: process.env.NOTIFY_TO || process.env.SMTP_USER,
  DATA_DIR: process.env.DATA_DIR || path.join(__dirname, '..', 'data'),
  PUBLIC_DIR: path.join(__dirname, '..', 'public'),
  SHIPPING: { MA: 40, FR: 250, ES: 250, US: 450 }, // MAD par pays
  FREE_SHIPPING_FROM: 1000, // livraison offerte au Maroc à partir de ce sous-total
};
