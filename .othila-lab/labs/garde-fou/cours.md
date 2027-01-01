# Cours à pratiquer : vérifier et revenir

**12 minutes, avant la première étape du lab `garde-fou`.** Coupe ton terminal en deux : le cours d'un côté, tes commandes de
l'autre.

Tu vas faire la cuisine, sur une branche à part que tu effaceras. Les identifiants et les heures seront différents chez toi.

- une **vérification** : une commande qui répond oui ou non, sans que personne ait à lire ;
- un **incident** : le service ne marche plus pour ceux qui s'en servent ;
- un **retour arrière** : remettre en service une version d'avant.

## 1. Répondre oui ou non

```bash
mkdir ~/essai-cuisine
cd ~/essai-cuisine
echo "farine oeufs lait" > placard.txt
grep -q sel placard.txt
echo $?
grep -q lait placard.txt
echo $?
```

```text
1
0
```

Chaque commande finit par un nombre, son **code de sortie**. Zéro veut dire oui, tout va bien ; autre chose veut dire non. `$?`
montre celui de la dernière commande. C'est tout ce que regarde un pipeline : au premier « non », il s'arrête.

## 2. Attendre, mais pas pour toujours

Un service met du temps à démarrer. Celui-ci dort six secondes avant d'ouvrir :

```bash
docker run -d --name essai-four nginx:1.30.8-alpine sh -c "sleep 6; nginx -g 'daemon off;'"
code attendre.sh
```

```sh title="attendre.sh"
for essai in $(seq 1 20); do
  if docker exec essai-four wget -q -O /dev/null http://127.0.0.1 2>/dev/null; then
    echo "chaud, à l'essai $essai"
    exit 0
  fi
  echo "pas encore"
  sleep 2
done
echo "toujours froid : j'abandonne"
exit 1
```

```bash
bash attendre.sh
echo $?
```

Demander une seule fois aurait donné une mauvaise réponse : le four n'était pas en panne, il chauffait. Ne jamais abandonner
serait pire, le pipeline resterait bloqué. Il faut les deux : **recommencer, et une limite**.

**À toi (1).** Combien de temps, au pire, ce script attend-il avant d'abandonner ?

## 3. Écrire un résultat sur un commit

Retourne dans ton projet, et prépare une branche d'essai, avec un pipeline de deux jobs :

```bash
cd -
git switch my-project
git switch -c essai-cuisine
code .github/workflows/essai.yml
```

```yaml title=".github/workflows/essai.yml"
name: essai
on:
  push:
    branches: [essai-cuisine]
jobs:
  cuisiner:
    runs-on: ubuntu-24.04
    steps:
      - run: echo "Je cuisine la version ${GITHUB_SHA::7}"
  servir:
    needs: cuisiner
    runs-on: ubuntu-24.04
    steps:
      - run: echo "Je sers la version ${GITHUB_SHA::7}"
```

```bash
git add .github/workflows/essai.yml
git commit -m "Essai : première version"
git push -u origin essai-cuisine
```

GitHub montre sur chaque commit une coche verte ou une croix rouge. Un pipeline en écrit, et n'importe quel programme autorisé
peut en écrire aussi. Joue le goûteur :

```bash
gh api "repos/{owner}/{repo}/statuses/$(git rev-parse HEAD)" -f state=failure -f context=essai/gout --silent
gh api "repos/{owner}/{repo}/commits/essai-cuisine/status" --jq '.statuses[] | .context + " : " + .state'
```

```text
essai/gout : failure
```

`context` est le nom du résultat, `state` sa valeur. N'importe qui peut maintenant le lire : un collègue, ou un pipeline qui
attend de savoir s'il peut continuer.

## 4. Relancer une ancienne exécution

Pousse une seconde version, puis regarde la liste :

```bash
git commit --allow-empty -m "Essai : seconde version"
git push
gh run list --branch essai-cuisine
```

Les deux exécutions sont là. GitHub garde chacune avec son commit et ses jobs, et il sait en relancer un seul. Quand tout est
vert, ouvre la **première** (`gh run view`, et choisis-la) :

```text
JOBS
✓ cuisiner in 3s (ID 164765654544)
✓ servir in 3s (ID 164765692940)
```

Chaque job y est suivi de son numéro, `ID`. Relance seulement `servir` :

```bash
gh run rerun --job <numéro du job servir>
gh run view --log --job <numéro du job servir>
```

**À toi (2).** Avant de lancer la seconde commande : quelle version ce job va-t-il servir, la première ou la seconde ? Et
`cuisiner` a-t-il tourné de nouveau ?

Sur le site, c'est le bouton rond qui apparaît quand tu passes la souris sur un job, dans l'onglet **Actions**.

## 5. Ranger

```bash
git switch my-project
git branch -D essai-cuisine
git push origin --delete essai-cuisine
docker rm -f essai-four
rm -rf ~/essai-cuisine
```

## À garder sous les yeux

| Je veux… | Commande |
|---|---|
| savoir si la dernière commande a dit oui | `echo $?` |
| lire les résultats écrits sur un commit | `gh api "repos/{owner}/{repo}/commits/<commit>/status"` |
| retrouver les exécutions d'une branche | `gh run list --branch <branche>` |
| voir les jobs d'une exécution, et leur numéro | `gh run view <exécution>` |
| relancer un seul job | `gh run rerun --job <numéro>` |

Ta première étape : `npx lab show`.

## Réponses

1. Une quarantaine de secondes : vingt essais, deux secondes entre chacun.
2. La première : une exécution garde le commit qui l'a lancée, et la relancer ne change pas de version. `cuisiner` n'a pas
   tourné : tu n'as demandé que `servir`.
