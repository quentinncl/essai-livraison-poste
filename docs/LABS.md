# Les labs du cours

Un seul projet pendant trois jours : le service de réservation des médiathèques de Valmorin. Chaque lab part de ce que le
précédent a laissé. Tout se passe dans le terminal du devcontainer, et dans ton dépôt GitHub.

## Le premier jour

| Lab | Ce que tu produis | À faire avant |
|---|---|---|
| `demarrage` (20 min) | Ton poste vérifié, ton fork du cours, l'application lancée à la main | [Avant le cours](AVANT-LE-COURS.md) |
| `conteneur` (2 h) | Une image de l'application, écrite par toi, et sa base | [Le conteneur](cours/conteneur.md), 15 min |
| `revue` (1 h 30) | Ton travail relu et fusionné, un conflit réglé | [Commits et branches](cours/revue.md), 10 min |

Les labs suivants arrivent chaque matin avec `npx lab update`.

## Les commandes `lab`

```bash
npx lab start <lab>      # toujours en premier : la fiche du lab
npx lab show             # relire l'étape en cours
npx lab check            # vérifier l'étape en cours
npx lab hint             # un indice (piste, méthode, quasi-solution) ; son coût est annoncé avant
npx lab submit           # au vert : expliquer, puis passer à la suite
npx lab aide             # prévenir le formateur, lui seul le voit
npx lab page             # ta page de suivi, à garder ouverte : elle rappelle toutes les commandes
```

Un check qui échoue dit ce qu'il attendait, ce qu'il a constaté, et comment ouvrir l'indice de l'étape.

## Les commandes `usine`

```bash
usine doctor             # le poste est-il prêt ?
usine pull               # les images du cours
usine attach             # fait rejoindre au terminal du cours le réseau de tes conteneurs
usine status             # ce qui tourne
usine rebuild            # reconstruit la base et l'application depuis tes fichiers
usine down               # supprime les conteneurs du projet
usine collegue           # joue Camille, de ton équipe (lab revue)
usine rattraper <lab>    # repart du début d'un lab
```

## Rattraper un lab

Tu as pris du retard, ou ton projet est bloqué ? Repars du début du lab que le groupe commence :

```bash
git add -A && git commit -m "Mon travail"
usine rattraper <lab>
npx lab start <lab>
```

Ta branche principale s'appelle toujours `my-project`. Ton travail d'avant n'est pas perdu : il est dans `avant-<lab>`.
