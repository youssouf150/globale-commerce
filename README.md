# Globale Commerce OE

Gestion commerciale : pommes de terre (champs, chambre froide, étranger) et oignons (local, étranger), chaque saison avec ses propres finances.

**Ouvrir l'application : https://youssouf150.github.io/globale-commerce/**

## Installer

- iPhone et iPad : ouvrir le lien dans **Safari**, toucher **Partager**, puis **Sur l'écran d'accueil**.
- Ordinateur : ouvrir le lien dans Chrome ou Edge, puis choisir **Installer** dans la barre d'adresse.
- Se connecter avec le même compte sur chaque appareil.

## Fonctionnement

- Les données sont dans Firebase, avec une copie sur chaque appareil : l'application marche sans réseau et envoie les changements au retour d'internet.
- **Mode essai** : données fictives, gardées sur l'appareil seulement, sans lien avec Firebase.
- `config.js` contient la configuration du projet Firebase, `firestore.rules` les règles à publier dans Firestore.
- `source/` contient le code de l'interface et l'outil de construction (`faire.py`).
