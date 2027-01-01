# Cours à pratiquer : les versions

**15 minutes, avant la première étape du lab `livraison`.** Coupe ton terminal en deux : le cours d'un côté, tes commandes de
l'autre.

Tu vas fabriquer de la glace, pour de faux. Tout s'appelle `essai-…`, et rien ne touche au projet de Valmorin. Les identifiants
seront différents chez toi.

- un **registre** : une bibliothèque d'images, où chacun vient prendre la même ;
- une **étiquette** : un nom posé sur une image, après les deux-points : `nginx:1.30.8-alpine` ;
- une **version** : un numéro, qui dit ce qui a changé depuis le précédent.

## 1. Une image, plusieurs étiquettes

```bash
docker tag nginx:1.30.8-alpine essai-nom:matin
docker images essai-nom
docker images nginx:1.30.8-alpine
```

```text
IMAGE                 ID             DISK USAGE
essai-nom:matin       1d470c503b92       67.8MB
nginx:1.30.8-alpine   1d470c503b92       67.8MB
```

Le même identifiant (`ID`) des deux côtés : il n'y a qu'une image, avec deux noms. `docker tag` ne copie rien, il colle une étiquette
de plus.

## 2. Donner une valeur à la construction

```bash
mkdir ~/essai-version
cd ~/essai-version
code Dockerfile
```

```dockerfile
FROM nginx:1.30.8-alpine
ARG SAISON
ENV PARFUM=vanille
RUN echo "construite en $SAISON" > /saison.txt
CMD ["sh", "-c", "cat /saison.txt; echo SAISON=$SAISON PARFUM=$PARFUM"]
```

```bash
docker build -q -t essai-glace:1 --build-arg SAISON=hiver .
docker run --rm essai-glace:1
```

```text
construite en hiver
SAISON= PARFUM=vanille
```

`SAISON` a servi pendant la construction, puis elle a disparu. `PARFUM` est encore là quand le conteneur tourne.

- `ARG` : une valeur reçue par celui qui construit, avec `--build-arg`. Elle ne vit que pendant la construction.
- `ENV` : un réglage écrit dans l'image. Il est là à chaque lancement.

**À toi (1).** Que faudrait-il ajouter au `Dockerfile` pour que le conteneur, une fois lancé, connaisse encore `SAISON` ?

## 3. Une étiquette se déplace

Pose une étiquette sur ta glace, puis fabriques-en une autre et donne-lui la même étiquette :

```bash
docker tag essai-glace:1 essai-glace:du-jour
docker run --rm essai-glace:du-jour
docker build -q -t essai-glace:2 --build-arg SAISON=été .
docker tag essai-glace:2 essai-glace:du-jour
docker run --rm essai-glace:du-jour
```

```text
construite en hiver
SAISON= PARFUM=vanille
construite en été
SAISON= PARFUM=vanille
```

La même commande, deux glaces différentes. Celle d'hiver n'est pas perdue : elle a gardé son autre étiquette,
`essai-glace:1`. **Certaines étiquettes sont faites pour bouger, d'autres jamais.** À toi de savoir laquelle tu lis.

## 4. Marquer un commit

Git a aussi ses étiquettes. Elles se posent sur un commit, et elles n'en bougent plus.

```bash
git init -q
git add Dockerfile
git commit -q -m "Recette de la glace"
git tag v1.0.0
echo "# parfum : vanille" >> Dockerfile
git commit -qam "Précise le parfum"
git log --oneline
```

```text
f623877 (HEAD -> main) Précise le parfum
7402dd8 (tag: v1.0.0) Recette de la glace
```

La branche a avancé, `v1.0.0` est restée. Sur un vrai projet, `git push` n'envoie pas les étiquettes : chacune se pousse par
son nom, avec `git push origin v1.0.0`.

## 5. Choisir un numéro

Trois nombres, et une promesse faite à ceux qui utilisent ton travail :

| Nombre | Il monte quand… | Ce que l'autre comprend |
|---|---|---|
| **1**.0.0, majeur | quelque chose qui marchait ne marche plus pareil | je dois m'adapter |
| 1.**0**.0, mineur | quelque chose s'ajoute, sans rien casser | j'y gagne, sans rien faire |
| 1.0.**0**, correctif | quelque chose est réparé | je peux y aller les yeux fermés |

Quand un nombre monte, ceux de droite repartent à zéro.

**À toi (2).** Ta recette en est à 2.3.1. Quel est le numéro suivant si tu corriges une faute de frappe ? Et si tu remplaces le
lait par du lait d'amande ?

À côté du numéro, un fichier `CHANGELOG.md` dit en une ou deux phrases ce que chaque version apporte. On l'écrit pour celui qui
utilise, pas pour celui qui a codé : « On peut choisir une petite portion », et non « Ajoute le paramètre `size` ».

## 6. Un job qui en attend un autre

Pour l'instant, ton pipeline n'a qu'un job. Il peut en avoir plusieurs, chacun sur sa propre machine. Par défaut, ils
partent tous en même temps. `needs` en fait attendre un. Essaie dans ton projet, sur une branche à part :

```bash
cd -
git switch my-project
git switch -c essai-jobs
code .github/workflows/essai.yml
```

```yaml title=".github/workflows/essai.yml"
name: essai
on:
  push:
    branches: [essai-jobs]
jobs:
  verifier:
    runs-on: ubuntu-24.04
    steps:
      - run: exit 1
  livrer:
    needs: verifier
    runs-on: ubuntu-24.04
    steps:
      - run: echo "Livré !"
```

`exit 1` échoue exprès. **À toi (3).** Que fera le job `livrer` ?

```bash
git add .github/workflows/essai.yml
git commit -m "Essai : deux jobs"
git push -u origin essai-jobs
gh run watch
```

C'est l'affaire de quelques secondes. Si l'exécution est déjà finie, `gh run view` t'en montre le résultat.

Deux écritures vont te servir dans le lab. `if` pose une condition à un job : si elle est fausse, il est sauté. Et `${{ … }}` est
un trou que GitHub remplit avant de lancer quoi que ce soit :

```yaml title="extrait, à lire"
  livrer:
    needs: verifier
    if: github.ref_name == 'vitrine'
    runs-on: ubuntu-24.04
    steps:
      - run: echo "Livré, commit ${{ github.sha }}"
```

Ce job ne part que depuis la branche `vitrine`, et son journal dit « Livré, commit 1bb17f6… ».

Chaque job reçoit aussi de GitHub un **jeton** : une clé temporaire, qui ne marche que le temps de l'exécution. `permissions` dit
ce qu'elle ouvre. Lire le code suffit pour tester ; pour ranger quelque chose dans ton registre, il faut le droit d'y écrire :

```yaml title="extrait, à lire"
    permissions:
      contents: read
      packages: write
```

On donne à chaque job ce dont il a besoin, et rien de plus.

## 7. Ranger

```bash
git switch my-project
git branch -D essai-jobs
git push origin --delete essai-jobs
rm -rf ~/essai-version
docker rmi essai-nom:matin essai-glace:1 essai-glace:2 essai-glace:du-jour
```

## À garder sous les yeux

| Je veux… | Commande |
|---|---|
| donner un autre nom à une image | `docker tag <image> <autre nom>` |
| donner une valeur à la construction | `docker build --build-arg NOM=valeur …` |
| étiqueter le commit où je suis | `git tag v1.0.0` |
| envoyer une étiquette sur GitHub | `git push origin v1.0.0` |
| faire attendre un job | `needs: <l'autre job>` |
| lui poser une condition | `if: <condition>` |
| lui donner un droit | `permissions:` |

Ta première étape : `npx lab show`.

## Réponses

1. Une ligne `ENV SAISON=$SAISON`, après `ARG SAISON` : l'argument passe la valeur, le réglage la garde.
2. 2.3.2 pour la faute de frappe : rien ne change pour celui qui suit la recette. 3.0.0 pour le lait d'amande : quelqu'un
   d'allergique qui la mangeait sans risque ne le peut plus. C'est ce que dit le premier nombre, même si le changement tient en
   un mot.
3. Rien : il est sauté, et `gh run view` l'affiche avec un tiret. Un job ne part que si celui qu'il attend a réussi. Remplace `exit 1` par `echo "Tout va bien"`, et les
   deux passent.
