# Cours à pratiquer : les environnements

**10 minutes, avant la première étape du lab `deploiement`.** Il te faut deux terminaux pour les commandes, en plus du cours.

Tout s'appelle `essai-…`, et rien ne touche au projet de Valmorin.

- **déployer** : mettre une version en service, là où des gens s'en servent ;
- un **environnement** : un endroit où l'application tourne, avec ses propres réglages et ses propres données ;
- la **production** : l'environnement des vrais utilisateurs. Les autres servent à se tromper sans qu'ils le voient.

## 1. La même image, deux environnements

Écris un petit fichier de réglages par environnement, puis lance deux fois la même image :

```bash
mkdir ~/essai-env
cd ~/essai-env
echo "MESSAGE=ceci est un essai" > test.env
echo "MESSAGE=bienvenue aux habitants" > production.env
docker run --rm --env-file test.env nginx:1.30.8-alpine printenv MESSAGE
docker run --rm --env-file production.env nginx:1.30.8-alpine printenv MESSAGE
```

```text
ceci est un essai
bienvenue aux habitants
```

Rien n'a été reconstruit. Ce qui change d'un environnement à l'autre vit **à côté** de l'image, dans un fichier qu'on peut
relire, comparer et commiter.

```bash
diff test.env production.env
```

```text
1c1
< MESSAGE=ceci est un essai
---
> MESSAGE=bienvenue aux habitants
```

`diff` ne montre que les lignes qui diffèrent. Quand quelque chose marche ici et pas là-bas, c'est la première chose à regarder.

## 2. Une étiquette comme signal

Tu sais qu'une étiquette se déplace. On peut donc s'en servir pour dire : « voici la version à mettre en service ». Pose-la :

```bash
docker tag nginx:1.30.8-alpine essai-feu:test
docker image inspect essai-feu:test --format '{{.Id}}'
```

```text
sha256:1d470c503b923f348600398423c1cd4b0bb0681cc53336ad286704e8df448f82
```

Ce long identifiant ne dépend que du contenu de l'image. Deux images qui ont le même sont les mêmes, au bit près.

## 3. Quelqu'un qui regarde

**Dans ton second terminal**, lance cette surveillance. Toutes les deux secondes, elle affiche l'image que désigne l'étiquette :

```text
while sleep 2; do docker image inspect essai-feu:test --format '{{.Id}}' | cut -c8-19; done
```

Reviens au premier terminal, et déplace l'étiquette sur une autre image :

```bash
docker tag postgres:18-alpine essai-feu:test
```

Regarde le second terminal : l'identifiant a changé, sans que tu y touches. Remplace « affiche » par « lance », et tu as un
déploiement : **celui qui publie ne sait pas où l'application tourne, et il n'en a pas besoin.** Arrête la surveillance avec
Ctrl-C.

## 4. Qui appuie sur le bouton ?

Deux façons de travailler, qui se ressemblent et qu'on confond souvent :

- **livraison continue** : chaque changement vérifié est prêt à partir en production. Quelqu'un décide quand.
- **déploiement continu** : chaque changement vérifié part en production. Personne ne décide.

Tout ce qui précède la production est automatique dans les deux cas.

Comment un pipeline demande-t-il l'accord de quelqu'un ? Dans GitHub, un environnement est aussi un réglage du dépôt : on lui donne un nom, et on
peut y inscrire les personnes qui doivent dire oui. Une ligne suffit ensuite pour y rattacher un job :

```yaml title="extrait, à lire"
  livrer:
    needs: verifier
    environment: vitrine
```

**À toi.** Pour chacune de ces équipes, laquelle choisirais-tu ? Le site de recettes d'une association ; le logiciel qui règle
les pompes à perfusion d'un hôpital.

## 5. Ranger

```bash
cd -
rm -rf ~/essai-env
docker rmi essai-feu:test
```

## À garder sous les yeux

| Je veux… | Commande |
|---|---|
| donner ses réglages à un environnement | `docker run --env-file <fichier> …` |
| comparer deux environnements | `diff <fichier> <fichier>` |
| savoir si deux images sont les mêmes | `docker image inspect <image> --format '{{.Id}}'` |

Ta première étape : `npx lab show`.

## Réponse

Il n'y a pas une seule bonne réponse, mais des questions à poser : que se passe-t-il si une version est mauvaise, en combien de
temps le voit-on, et peut-on revenir en arrière ? Pour les recettes, le déploiement continu se défend : une erreur se répare en
quelques minutes. Pour les pompes à perfusion, personne n'accepterait qu'une version parte sans qu'un humain ait dit oui.
