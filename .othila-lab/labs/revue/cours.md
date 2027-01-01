# Cours à pratiquer : commits et branches

**10 minutes, avant la première étape du lab `revue`.** Coupe ton terminal en deux : le cours d'un côté, tes commandes de
l'autre.

Tu vas travailler dans un dépôt d'essai, à part : une recette de crêpes. Rien ne touche au projet de Valmorin, et tout
s'efface à la fin. Les identifiants des commits seront différents chez toi.

- un **commit** : une photo de ton travail, avec un message qui dit pourquoi ;
- une **branche** : une suite de commits à part, pour avancer sans déranger les autres ;
- **fusionner** : faire entrer dans ta branche le travail d'une autre.

## 1. Choisir ce qui entre dans un commit

```bash
git init -q -b main ~/essai-git
cd ~/essai-git
echo "250 g de farine" > recette.txt
echo "acheter des oeufs" > courses.txt
git status --short
```

```text
?? courses.txt
?? recette.txt
```

`??` veut dire : Git voit ces fichiers, mais ne les suit pas encore. Ils n'ont pas le même but, ils méritent deux commits.

```bash
git add recette.txt
git status --short
```

```text
A  recette.txt
?? courses.txt
```

`recette.txt` est prêt à partir (`A`), `courses.txt` non. C'est tout le rôle de `git add` : **choisir** ce qui entre dans
le prochain commit.

```text
ton dossier  ── git add ──>  prêt à partir  ── git commit ──>  historique
```

```bash
git commit -q -m "Ajoute la farine à la recette"
git add courses.txt
git commit -q -m "Commence la liste de courses"
git log --oneline
```

```text
3f0c1ab Commence la liste de courses
9d27e54 Ajoute la farine à la recette
```

Deux lignes, et on comprend ce qui s'est passé sans ouvrir un seul fichier.

## 2. Relire avant de commiter

```bash
echo "4 oeufs" >> recette.txt
git diff
```

La ligne qui commence par `+` est celle que tu viens d'ajouter. `git diff` montre ce qui a changé depuis ton dernier
`git add` ou ton dernier commit : lis-le **avant** chaque commit.

```bash
git add recette.txt
git commit -q -m "Ajoute les oeufs à la recette"
git show --stat
```

`git show --stat` résume le dernier commit : son auteur, son message, et les fichiers qu'il touche.

## 3. Travailler dans une branche

```bash
git switch -c chocolat
echo "100 g de chocolat" >> recette.txt
git add recette.txt
git commit -q -m "Ajoute du chocolat"
cat recette.txt
```

```text
250 g de farine
4 oeufs
100 g de chocolat
```

`git switch -c` crée une branche et s'y place. Reviens maintenant à la branche principale et relis le même fichier :

```bash
git switch main
cat recette.txt
```

```text
250 g de farine
4 oeufs
```

Le chocolat n'est pas perdu : il est dans la branche `chocolat`. `main` ne l'a pas encore.

## 4. Comparer deux branches

Pendant ce temps, `main` avance elle aussi :

```bash
echo "acheter du lait" >> courses.txt
git add courses.txt
git commit -q -m "Ajoute le lait aux courses"
git log --oneline --graph --all
```

```text
* b81e6f0 Ajoute le lait aux courses
| * 5c2d9aa Ajoute du chocolat
|/
* 71f4c3e Ajoute les oeufs à la recette
* 3f0c1ab Commence la liste de courses
* 9d27e54 Ajoute la farine à la recette
```

Les deux branches sont parties du même commit, puis chacune a continué de son côté. Deux questions à savoir poser :

```bash
git log --oneline main..chocolat
git log --oneline chocolat..main
```

La première montre ce que `chocolat` **apporterait** à `main`. La seconde montre ce qui **manque** à `chocolat` par rapport
à `main`.

**À toi.** Sans regarder les fichiers : si tu fusionnes `chocolat` dans `main`, que contiendra `recette.txt` ? Et
`courses.txt` ?

## 5. Fusionner

```bash
git merge --no-edit chocolat
cat recette.txt courses.txt
```

Tu étais dans `main` : c'est elle qui a reçu le travail de `chocolat`. Git a ajouté un commit qui relie les deux, et les
deux changements sont là. Vérifie-le avec `git log --oneline --graph`.

## 6. Ranger

```bash
cd -
rm -rf ~/essai-git
```

## À garder sous les yeux

| Je veux… | Commande |
|---|---|
| savoir où j'en suis | `git status` |
| relire ce que j'ai changé | `git diff` |
| choisir ce qui part dans le commit | `git add <fichier>` |
| enregistrer | `git commit -m "pourquoi ce changement"` |
| créer une branche et y aller | `git switch -c <branche>` |
| changer de branche | `git switch <branche>` |
| voir ce qu'une branche apporte | `git log --oneline <arrivée>..<branche>` |
| faire entrer une autre branche dans la mienne | `git merge <branche>` |

Ici, tu étais seul, et les deux branches ne touchaient pas au même fichier. Dans le lab, tu as un collègue. Ta première
étape : `npx lab show`.

## Réponse

`recette.txt` contiendra la farine, les œufs et le chocolat : c'est ce que la branche apporte. `courses.txt` contiendra les
œufs et le lait : fusionner n'enlève pas ce que `main` a fait pendant ce temps.
