const nodemailer = require('nodemailer');
const { SMTP_USER, SMTP_PASS } = require('../config');

const transport = SMTP_USER && SMTP_PASS
  // pool : garde la connexion Gmail ouverte au lieu de se reconnecter à chaque e-mail
  ? nodemailer.createTransport({ service: 'gmail', pool: true, auth: { user: SMTP_USER, pass: SMTP_PASS } })
  : null;

// Connexion testée au démarrage : un mauvais identifiant se voit tout de suite
transport?.verify()
  .then(() => console.log('Connexion Gmail OK'))
  .catch((e) => console.error('Connexion Gmail impossible :', e.message));

// N'interrompt jamais une requête : une erreur d'envoi est seulement affichée dans le terminal
async function sendMail(to, subject, text, extra = {}) {
  if (!transport) return console.log(`E-mail désactivé (SMTP_USER / SMTP_PASS manquants) : ${subject}`);
  const start = Date.now();
  try {
    await transport.sendMail({ from: `ATHAR <${SMTP_USER}>`, to, subject, text, ...extra });
    console.log(`E-mail envoyé à ${to} (${Date.now() - start} ms)`);
  } catch (e) {
    console.error(`Erreur e-mail (${to}) :`, e.message);
  }
}

module.exports = { sendMail };
