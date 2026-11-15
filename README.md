# ATHAR – site e-commerce


## Structure du projet

```
athar/
├── server.js               ← point d'entrée (lance le serveur)
├── src/                    ← BACKEND
│   ├── app.js              ← Express : middlewares, routes, erreurs
│   ├── config.js           ← variables d'environnement, tarifs de livraison
│   ├── validate.js         ← validation partagée (e-mail…)
│   ├── services/
│   │   ├── store.js        ← lecture / écriture des fichiers JSON
│   │   └── mailer.js       ← envoi des e-mails (Gmail)
│   └── routes/
│       ├── products.js     ← /api/products
│       ├── orders.js       ← /api/orders (+ e-mails boutique et client)
│       ├── contact.js      ← /api/contact
│       └── admin.js        ← /api/admin
├── test/api.test.js        ← tests de l'API (npm test)
├── package.json
├── .env                    ← identifiants e-mail (local, jamais sur GitHub)
├── .gitignore
├── data/
│   ├── products.json       ← catalogue (nom, prix, stock, image, histoire)
│   ├── orders.json         ← commandes reçues (créé automatiquement)
│   └── messages.json       ← messages de contact (créé automatiquement)
└── public/                 ← FRONTEND
    ├── index.html
    ├── style.css
    ├── app.js
    └── img/                ← photos et logos
```

## Tester le site en local

### 1. Prérequis

Installer **Node.js 20.6 ou plus récent** (version LTS) depuis https://nodejs.org, puis vérifier :

```
node -v
```

### 2. Installer et lancer

Dans un terminal, dans le dossier du projet :

```
npm install
npm start
```

Ouvrir ensuite **http://localhost:3000** dans le navigateur.

Sans configuration d'e-mail, le site fonctionne : les commandes sont enregistrées dans `data/orders.json`, mais aucun e-mail n'est envoyé (le terminal affiche « E-mail désactivé »).

### 3. Activer les e-mails (facultatif)

1. Sur le compte Gmail qui enverra les messages, activer la **validation en deux étapes**.
2. Créer un **mot de passe d'application** sur https://myaccount.google.com/apppasswords (code de 16 lettres, à copier en entier, sans espaces).
3. Créer un fichier `.env` à la racine du projet :

```
SMTP_USER=votre.adresse@gmail.com
SMTP_PASS=lecodede16lettres
NOTIFY_TO=adresse.qui.recoit.les.alertes@gmail.com
ADMIN_TOKEN=un-code-secret-de-votre-choix
```

4. Lancer avec :

```
npm run dev
```

Pour chaque commande, deux e-mails partent : une alerte vers `NOTIFY_TO` (la boutique) et une confirmation vers l'adresse saisie par le client. Le terminal affiche `E-mail envoyé à …` pour chacun.

Sans `ADMIN_TOKEN`, la route admin est désactivée.

> Ne jamais publier le fichier `.env` ni le mot de passe d'application.

## Scénario de test

1. Ouvrir http://localhost:3000 et vérifier que la collection s'affiche, avec les filtres par catégorie.
2. Ajouter une pièce au panier, cliquer sur **Commander**, remplir le formulaire et valider.
3. Un message « Commande ATH-XXXXXX enregistrée » s'affiche.
4. Vérifier la commande dans `data/orders.json` (et l'e-mail si configuré).
5. Envoyer un message depuis le formulaire de contact : il est enregistré dans `data/messages.json`.

Tests automatiques (sur une copie des données, sans envoyer d'e-mail) :

```
npm test
```

## API (backend)

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/products` | Liste des produits (filtre : `?category=Décoration`) |
| GET | `/api/products/:id` | Un produit |
| POST | `/api/orders` | Crée une commande (prix et livraison recalculés côté serveur) |
| POST | `/api/contact` | Enregistre un message de contact |
| GET | `/api/admin/orders` | Liste des commandes (en-tête `Authorization: Bearer <ADMIN_TOKEN>`) |

Livraison : 40 MAD (Maroc, offerte dès 1 000 MAD), 250 MAD (France, Espagne), 450 MAD (États-Unis).

### Tester l'API avec PowerShell

```
Invoke-RestMethod http://localhost:3000/api/products
```

Lire les commandes (remplacer `votre-token` par la valeur de `ADMIN_TOKEN`, définie dans `.env`) :

```
Invoke-RestMethod http://localhost:3000/api/admin/orders -Headers @{Authorization="Bearer votre-token"}
```

## Modifier le catalogue

- Les produits se modifient dans `data/products.json`. Redémarrer le serveur après modification des fichiers du dossier `data/`.
- Pour ajouter une photo : la copier dans `public/img/`, puis écrire son nom exact (majuscules et extension comprises, sans espaces) dans le champ `"image"` du produit.
- Si un `"id"` change, vider le panier du navigateur ou recharger la page.

## Mise en ligne

Le backend Node doit tourner sur un hébergeur qui accepte Node.js (par exemple Render ou Railway).

- Commande de build : `npm install`
- Commande de démarrage : `npm start`
- Variables d'environnement à définir sur l'hébergeur : `SMTP_USER`, `SMTP_PASS`, `NOTIFY_TO`, `ADMIN_TOKEN`

Limite connue : sur une offre gratuite, les fichiers JSON peuvent être effacés à chaque redémarrage. Pour de vraies ventes, remplacer le stockage JSON par une base de données.

