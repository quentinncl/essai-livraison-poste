# Cours à pratiquer : le pipeline

**13 minutes, avant la première étape du lab `pipeline-ci`.** Coupe ton terminal en deux : le cours d'un côté, tes commandes de
l'autre.

Tu vas écrire un tout petit pipeline, qui dit bonjour, dans une branche à part. Il ne touche pas à l'application, et tu
l'effaces à la fin. Les identifiants et les heures seront différents chez toi.

- un **workflow** : un fichier qui dit quoi faire, et quand ;
- un **job** : un ensemble d'étapes, lancées l'une après l'autre sur une même machine, prêtée par GitHub ;
- le **journal** : tout ce que la machine a écrit pendant qu'elle travaillait.

## 1. Écrire un premier workflow

```bash
git switch my-project
git pull
git switch -c essai-pipeline
mkdir -p .github/workflows
code .github/workflows/essai.yml
```

GitHub ne regarde que ce dossier, `.github/workflows/`. Écris ceci dans le fichier, et enregistre :

```yaml title=".github/workflows/essai.yml"
name: essai
on:
  push:
    branches: [essai-pipeline]
jobs:
  bonjour:
    runs-on: ubuntu-24.04
    steps:
      - run: echo "Bonjour depuis $RUNNER_OS"
      - run: date
```

| Ligne | Ce qu'elle dit |
|---|---|
| `on` | quand se lancer : ici, à chaque push sur la branche `essai-pipeline` |
| `jobs` | la liste des jobs ; celui-ci s'appelle `bonjour` |
| `runs-on` | sur quelle machine |
| `steps` | les étapes, dans l'ordre ; chaque tiret en commence une |
| `run` | la commande à lancer |

En YAML, **ce sont les espaces du début de ligne qui disent ce qui est dans quoi** : deux espaces de plus, un niveau plus
bas. Jamais de tabulation.

## 2. Le déclencher

```bash
git add .github/workflows/essai.yml
git commit -m "Essai : un premier pipeline"
git push -u origin essai-pipeline
gh run watch
```

`gh run watch` te demande quelle exécution suivre : choisis la première. S'il n'en trouve aucune, attends cinq secondes et
relance-le.

```text
JOBS
✓ bonjour in 5s (ID 164732881694)
```

Personne n'a cliqué nulle part : ton push a suffi. Ouvre maintenant ton dépôt sur GitHub, onglet **Actions** : tu y vois la
même chose, et c'est là que toute ton équipe la verra.

## 3. Lire le journal

```bash
gh run view --log
```

Choisis l'exécution. Chaque ligne donne le job, l'étape, l'heure, puis ce que la machine a écrit. Cherche ces deux-là (sans
l'heure, ici) :

```text
bonjour   Run echo "Bonjour depuis $RUNNER_OS"   Bonjour depuis Linux
bonjour   Run date                               Fri Jan  1 20:37:46 UTC 2027
```

Le vert dit seulement : aucune commande n'a échoué. **Ce qui a vraiment été fait, c'est le journal qui le dit.**

## 4. Le voir échouer

Une commande qui se termine bien rend le code 0. Sinon, elle rend un autre nombre :

```bash
cat fichier-absent.txt
echo "code : $?"
```

```text
cat: fichier-absent.txt: No such file or directory
code : 1
```

C'est tout ce que regarde le pipeline. Dans `essai.yml`, ajoute cette commande entre les deux étapes :

```yaml title=".github/workflows/essai.yml"
    steps:
      - run: echo "Bonjour depuis $RUNNER_OS"
      - run: cat fichier-absent.txt
      - run: date
```

**À toi (1).** Avant de pousser : l'étape `date` va-t-elle tourner quand même ?

```bash
git commit -am "Essai : une étape qui échoue"
git push
gh run watch
gh run view --log-failed
```

`--log-failed` ne montre que l'étape en échec. **Descends jusqu'à la ligne qui précède `##[error]`** : c'est presque toujours
elle qui donne la cause.

```text
bonjour   Run cat fichier-absent.txt   cat: fichier-absent.txt: No such file or directory
bonjour   Run cat fichier-absent.txt   ##[error]Process completed with exit code 1.
```

## 5. Se servir d'une action

Une étape peut aussi utiliser une **action** : un travail tout fait, publié par quelqu'un. On l'appelle avec `uses`, et on la
règle avec `with`. Remplace tes trois étapes :

```yaml title=".github/workflows/essai.yml"
    steps:
      - uses: actions/setup-node@v7
        with:
          node-version: 24.22.3
      - run: node --version
```

```bash
git commit -am "Essai : une action"
git push
gh run watch
gh run view --log
```

```text
bonjour   Run node --version   v24.22.3
```

`@v7` est la version de l'action. On la fixe toujours : sans elle, ton pipeline pourrait changer d'un jour à l'autre sans que
tu aies touché à rien.

## 6. La même idée, ailleurs

Ce que tu viens d'apprendre ne dépend pas de GitHub. Voici un pipeline pour **GitLab**, un service concurrent. Lis-le sans
rien taper :

```yaml title=".gitlab-ci.yml"
tests:
  image: node:24
  script:
    - npm ci
    - npm test
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
```

Une « merge request », chez GitLab, c'est une pull request.

**À toi (2).** Où est-il écrit quand ce pipeline se lance ? Sur quoi il tourne ? Ce qu'il fait ?

Chaque outil a ses mots, mais ils répondent tous aux mêmes questions : **quand, sur quoi, quelles étapes, et qu'est-ce qui en
sort.** C'est elles qu'il faut chercher d'abord, devant un pipeline que tu n'as jamais vu.

## 7. Ranger

```bash
git switch my-project
git branch -D essai-pipeline
git push origin --delete essai-pipeline
```

Le fichier `essai.yml` ne vivait que dans cette branche : il part avec elle.

## À garder sous les yeux

| Je veux… | Comment |
|---|---|
| dire quand lancer le pipeline | `on` |
| lancer une commande | `- run: <commande>` |
| utiliser un travail tout fait | `- uses: <action>@<version>`, réglé avec `with` |
| suivre l'exécution en cours | `gh run watch` |
| lire tout le journal | `gh run view --log` |
| lire seulement ce qui a échoué | `gh run view --log-failed` |

Dans le lab, le pipeline ne dit plus bonjour : il vérifie l'application. Ta première étape : `npx lab show`.

## Réponses

1. Non. Une étape qui échoue arrête le job : les suivantes sont sautées, et toute l'exécution est rouge. C'est ce qu'on veut :
   inutile de continuer si quelque chose est déjà cassé.
2. Quand : `rules`, sur une merge request ou sur la branche principale. Sur quoi : `image`, un conteneur Node.js 24. Ce qu'il
   fait : `script`, installer puis tester. Le code, lui, est récupéré sans qu'on le demande.
