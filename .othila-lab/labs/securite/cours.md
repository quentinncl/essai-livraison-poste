# Cours à pratiquer : secrets, scans et mesures

**15 minutes, avant la première étape du lab `securite`.** Coupe ton terminal en deux : le cours d'un côté, tes commandes de
l'autre.

Tu vas protéger une recette secrète, sur une branche à part que tu effaceras. Les identifiants seront différents chez toi.

- un **secret** : ce qui ouvre une porte, mot de passe, clé ou jeton ;
- une **dépendance** : du code écrit par d'autres, dont le tien a besoin ;
- une **faille** : un défaut que quelqu'un peut exploiter ; une **faille connue** est publiée, avec un numéro et une page.

## 1. Ce qu'un pipeline a le droit de faire

Confie un secret à GitHub, puis écris un pipeline qui s'en sert :

```bash
gh secret set ESSAI_RECETTE --body "deux pincees de cannelle"
gh secret list
git switch my-project
git switch -c essai-secret
code .github/workflows/essai.yml
```

```yaml title=".github/workflows/essai.yml"
name: essai
on:
  push:
    branches: [essai-secret]
permissions:
  contents: read
jobs:
  cuisiner:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v7
      - env:
          RECETTE: ${{ secrets.ESSAI_RECETTE }}
        run: |
          echo "La recette : $RECETTE"
          echo "Elle a ${#RECETTE} lettres"
```

```bash
git add .github/workflows/essai.yml
git commit -m "Essai : un secret"
git push -u origin essai-secret
gh run watch
```

Quand c'est fini, cherche dans le journal les droits que GitHub a donnés, puis la recette. (La première ligne retrouve le
numéro de l'exécution, et le garde sous le nom `id`.)

```bash
id=$(gh run list --branch essai-secret --limit 1 --json databaseId --jq '.[0].databaseId')
gh run view $id --log | grep -A 2 "GITHUB_TOKEN Permissions"
gh run view $id --log | grep -E "Z (La recette|Elle a)"
```

```text
GITHUB_TOKEN Permissions
Contents: read
Metadata: read
La recette : ***
Elle a 24 lettres
```

(Chez toi, chaque ligne commence par le nom du job, l'étape et l'heure.)

Le pipeline a bien reçu la recette, puisqu'il sait la mesurer, et GitHub la cache dans le journal. Toi non plus, tu ne peux
plus la relire : `gh secret list` ne montre que son nom. Un secret rangé là se remplace, il ne se consulte pas.

`permissions` dit ce que le pipeline peut faire de ton dépôt. Ici, lire, et rien d'autre. Celui qui arriverait à y glisser une
commande n'aurait pas plus de droits que lui.

## 2. Le code des autres

`uses: actions/checkout@v7` lance du code écrit ailleurs, sur une machine qui connaît tes secrets. Ce qui suit le `@` dit
lequel. Demande à GitHub ce que désignent aujourd'hui `main` et `v7` :

```bash
gh api repos/actions/checkout/commits/main --jq .sha
gh api repos/actions/checkout/commits/v7 --jq .sha
```

Deux numéros de commit, et ils ne sont pas les mêmes : sous deux noms, deux codes différents.

| Après le `@` | Ce que c'est | Qui peut le faire bouger |
|---|---|---|
| `main` | une branche | tous ceux qui y fusionnent, chaque jour |
| `v7` | une étiquette | l'auteur de l'action, quand il sort une version |
| les quarante caractères affichés ci-dessus | un commit | personne |

**À toi (1).** L'auteur d'une action se fait voler son compte cette nuit. Laquelle de ces trois écritures te protège ?

Dans ce cours, `v7` suffit : ce sont les auteurs de GitHub. Dans une entreprise, on fixe souvent le commit.

## 3. Lire un rapport de scan

Crée un petit projet, avec une vieille bibliothèque :

```bash
mkdir ~/essai-scan
cd ~/essai-scan
npm init -y > /dev/null
npm install minimist@1.2.5 --no-audit --silent
npm audit
echo $?
```

```text
# npm audit report

minimist  1.0.0 - 1.2.5
Severity: critical
Prototype Pollution in minimist - https://github.com/advisories/GHSA-xvch-5gv4-984h
fix available via `npm audit fix`
node_modules/minimist

1 critical severity vulnerability

To address all issues, run:
  npm audit fix
1
```

Quatre choses à y lire, dans cet ordre : **quelle bibliothèque**, **quelles versions** sont touchées, **ce qu'un attaquant peut en
faire** (le lien), et **ce qui la corrige**. Le nombre de failles, tout seul, ne dit rien : une faille dans du code dont tu ne te
sers pas n'a pas la même urgence qu'une autre.

Le scan a fini par `1`, donc « non » : dans un pipeline, il arrêterait tout.

**À toi (2).** `npm view minimist versions` donne les versions publiées. Laquelle installer, et comment vérifier ?

## 4. Savoir où passe le temps

Reviens dans ton projet, et demande à GitHub le temps de chaque job de ton essai :

```bash
cd -
gh run list --branch essai-secret
gh run view
```

Un pipeline lent coûte cher sans faire de bruit : on attend, on fait autre chose, puis on finit par fusionner sans regarder.
Avant d'accélérer, on mesure, parce que l'intuition se trompe souvent.

**À toi (3).** Un pipeline dure 60 secondes : installer 5, tester 50, construire 5. Tu rends l'installation deux fois plus
rapide. Combien gagnes-tu ?

## 5. Ranger

```bash
git switch my-project
git branch -D essai-secret
git push origin --delete essai-secret
gh secret delete ESSAI_RECETTE
rm -rf ~/essai-scan
```

## À garder sous les yeux

| Je veux… | Comment |
|---|---|
| confier un secret à GitHub | `gh secret set <NOM>` |
| m'en servir dans un pipeline | `${{ secrets.<NOM> }}` |
| limiter ce qu'un pipeline peut faire | `permissions:` |
| chercher les failles connues | `npm audit` |
| chercher un texte dans tout l'historique | `git log --oneline -S <texte>` |
| mesurer mon pipeline | `usine mesurer` |

Ta première étape : `npx lab show`.

## Réponses

1. Seulement le commit. Le voleur peut pousser sur `main`, et même déplacer l'étiquette `v7` vers son code à lui. Il ne peut pas
   changer ce que contient un commit : c'est un autre numéro dès que le contenu change.
2. `npm install minimist@1.2.8`, ou toute version qui n'est plus entre 1.0.0 et 1.2.5. Puis `npm audit` de nouveau : il doit
   répondre « found 0 vulnerabilities », et `echo $?` donner `0`.
3. Deux secondes et demie sur soixante : personne ne le verra. Les tests deux fois plus rapides en feraient gagner vingt-cinq.
