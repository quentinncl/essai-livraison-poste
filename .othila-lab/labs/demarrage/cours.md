# Cours à pratiquer : se repérer

**5 minutes, avant la première étape du lab `demarrage`.** C'est ta première page de cours : tu apprends d'abord à t'en servir.

Chaque lab a la sienne. Elle explique ce dont tu vas avoir besoin, et te le fait essayer sur des objets jetables, nommés
`essai-…`. Tu peux tout casser sans risque.

## 1. Un cours d'un côté, tes commandes de l'autre

Dans VS Code, coupe ton terminal en deux : menu **Terminal**, puis **Split Terminal**. Garde ce cours ouvert d'un côté, et tape
de l'autre :

```bash
echo "je tape ici"
```

```text
je tape ici
```

Un bloc « à taper » est pour toi. Un bloc « résultat » montre ce que tu dois voir en retour : s'il est différent, lis-le avant
de continuer. Ferme le cours avec `q` quand tu veux : `npx lab cours` te ramène là où tu en étais.

## 2. Où es-tu ?

```bash
whoami
head -n 1 /etc/os-release
node --version
```

```text
vscode
PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
v24.22.3
```

Tu lis la même chose que tes voisins, que ton ordinateur soit sous Windows, macOS ou Linux. Ce terminal ne tourne pas
directement sur ton poste, mais dans une boîte préparée pour le cours, avec les mêmes outils aux mêmes versions pour tous. On
l'appelle un **devcontainer**.

Une chose à retenir : dans ce terminal, `localhost` désigne cette boîte. Dans ton navigateur, il désigne ton ordinateur.

## 3. D'où vient un dépôt

Un dépôt Git peut en connaître d'autres, ailleurs : sur GitHub, ou dans un autre dossier. Fabrique une fausse bibliothèque de
projets, et prends-en une copie :

```bash
git init -q --bare ~/essai-depots/bibliotheque.git
git clone -q ~/essai-depots/bibliotheque.git ~/essai-depots/moi
cd ~/essai-depots/moi
git remote -v
```

```text
warning: You appear to have cloned an empty repository.
origin	/home/vscode/essai-depots/bibliotheque.git (fetch)
origin	/home/vscode/essai-depots/bibliotheque.git (push)
```

`origin` n'est pas un mot magique : c'est le nom que Git donne, par défaut, au dépôt d'où tu as cloné. On peut en ajouter
d'autres, et changer leurs noms :

```bash
git init -q --bare ~/essai-depots/copie.git
git remote add copie ~/essai-depots/copie.git
git remote rename copie sauvegarde
git remote
```

```text
origin
sauvegarde
```

Un nom de dépôt distant n'est qu'un raccourci vers une adresse. `git remote -v` dit toujours laquelle : c'est **la première
commande à taper quand tu ne sais plus où part ton travail**.

## 4. Un fork

Le dépôt du cours ne t'appartient pas : tu peux le lire, pas y écrire. Un **fork** est ta copie, sur ton compte GitHub, avec
tout son historique. Tu y fais ce que tu veux.

```text
   othila-academy/cicd-labs                toi/cicd-labs
   (le cours : tu lis)       ── fork ──>   (ton fork : tu écris)
                                                  ▲
                                                  │ git push
                                              ton poste
```

Pendant trois jours, ton projet vivra dans ton fork. Ton poste connaîtra donc deux dépôts distants, chacun avec son nom.

**À toi.** Tu supprimes un fichier dans ton fork. Que devient-il dans le dépôt du cours ?

## 5. Ranger

```bash
cd -
rm -rf ~/essai-depots
```

## À garder sous les yeux

| Je veux… | Commande |
|---|---|
| rouvrir le cours où j'en étais | `npx lab cours` |
| relire l'étape en cours | `npx lab show` |
| savoir où part mon travail | `git remote -v` |
| vérifier mon poste | `usine doctor` |

Ta première étape : `npx lab show`.

## Réponse

Rien : il y est toujours. Un fork est une copie à part entière. Ce que tu y changes n'atteint le dépôt d'origine que si tu le
proposes, et que quelqu'un l'accepte.
