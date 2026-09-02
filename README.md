# Wassalni (وصّلني)

Application mobile/web de suivi des transports en commun en Tunisie (bus, métro, train) en
temps réel : position des véhicules, horaires estimés (ETA), itinéraires et signalement de
problèmes. Multilingue : arabe standard, darija tunisienne, français, anglais.

## Structure

```
buss/
├── backend/    Express.js + MongoDB (Mongoose) + Socket.io
└── frontend/   Expo (React Native) + expo-router + NativeWind (Tailwind)
```

## Démarrage rapide

### 1. Backend

```bash
cd backend
npm install          # déjà fait
npm run seed          # crée quelques lignes/arrêts/véhicules d'exemple (ligne 27, TGM)
npm run dev            # démarre l'API sur http://localhost:5000
```

La chaîne de connexion MongoDB est dans `backend/.env` (fichier non versionné, voir
`.env.example`). Ne partagez jamais ce fichier publiquement.

### 2. Frontend

```bash
cd frontend
npm install           # déjà fait
npx expo start
```

Scannez le QR code avec l'app **Expo Go** (Android/iOS) ou lancez `npx expo start --web`.

Par défaut le frontend pointe vers `http://localhost:5000/api` (voir `app.json` > `extra`).
Si vous testez sur un téléphone physique, remplacez `localhost` par l'adresse IP locale de
votre machine (ex: `http://192.168.1.x:5000/api`) dans `app.json`.

## Fonctionnalités

- Carte en temps réel des bus/métro/trains à proximité (géolocalisation utilisateur)
- Recherche et filtrage des lignes (bus, métro, train)
- Détail d'une ligne : trajet, arrêts, véhicules actifs, temps d'arrivée estimé (ETA)
- Mises à jour en direct de la position des véhicules via WebSocket (Socket.io)
- Signalement de problèmes (retard, surcharge, panne, comportement du chauffeur, etc.)
- Interface en 4 langues : العربية, الدارجة التونسية, Français, English (avec support RTL
  pour l'arabe/darija)
- Thème couleur jaune officiel des bus tunisiens

## Prochaines étapes suggérées

- Remplacer les positions de véhicules simulées par de vraies données GPS (app chauffeur,
  boîtiers GPS, ou partenariat Transtu/SNCFT/SNT)
- Ajouter plus de lignes réelles via le script de seed ou un back-office admin
- Générer des icônes/splash screens définitifs (les images dans `frontend/assets/` sont des
  placeholders jaunes)
- Ajouter les notifications push pour les alertes de ligne
