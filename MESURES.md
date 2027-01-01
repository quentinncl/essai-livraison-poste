## Mon pipeline, le 01/01/2027 à 23:09

Exécutions réussies : 10 sur les 13 dernières (77 %)
Dernière version vérifiée : af58eec, 71 s de travail, sans compter ton accord

| Job | Étape | Secondes |
|---|---|---|
| verifier | Run actions/checkout@v7 | 1 |
| verifier | Run actions/setup-node@v7 | 0 |
| verifier | Run npm ci | 2 |
| verifier | Run npm audit --omit=dev --audit-level=high | 1 |
| verifier | Run npm run lint | 0 |
| verifier | Run npm test | 37 |
| publier | Run actions/checkout@v7 | 1 |
| publier | Nom et version de l'image | 0 |
| publier | Connexion au registre | 1 |
| publier | Construire et publier | 16 |
| attendre-test | Attendre le résultat du test | 1 |

