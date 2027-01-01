# Cours à pratiquer : le conteneur

**18 minutes, avant la première étape du lab `conteneur`.** Coupe ton terminal en deux : le cours d'un côté, tes commandes de
l'autre.

Tape les commandes une par une et compare avec ce qui est écrit dessous. Les identifiants et les dates seront différents
chez toi. Tout s'appelle `essai-…` et rien ne touche au projet de Valmorin : tu peux te tromper sans risque.

Trois mots suffisent pour commencer :

- une **image** : un paquet qui contient un programme et tout ce qu'il lui faut pour marcher ;
- un **conteneur** : une image en marche ;
- un **Dockerfile** : la recette qui fabrique une image.

## 1. Lancer un conteneur

```bash
docker run --rm nginx:1.30.8-alpine echo bonjour
```

```text
bonjour
```

Docker a pris l'image `nginx:1.30.8-alpine`, en a fait un conteneur, et y a lancé `echo bonjour`. Si l'image n'est pas
encore sur ton poste, il la télécharge d'abord. `--rm` demande de supprimer le conteneur dès qu'il a fini.

Maintenant, compare ces deux commandes :

```bash
head -n 2 /etc/os-release
docker run --rm nginx:1.30.8-alpine head -n 2 /etc/os-release
```

```text
PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
NAME="Debian GNU/Linux"
NAME="Alpine Linux"
ID=alpine
```

La même commande, deux systèmes différents. Le conteneur ne lit pas tes fichiers : il a les siens, ceux de son image.

## 2. Le laisser tourner

L'image `nginx` contient un serveur web. Un serveur ne finit jamais : on le lance en arrière-plan.

```bash
docker run -d --name essai-page -p 127.0.0.1:18090:80 nginx:1.30.8-alpine
docker ps --filter name=essai-
```

Ouvre <http://127.0.0.1:18090> dans ton navigateur : « Welcome to nginx! ».

- `-d` le lance en arrière-plan et te rend le terminal ;
- `--name` lui donne un nom ;
- `-p 127.0.0.1:18090:80` ouvre un passage : à gauche ton poste, à droite le conteneur. Dans le conteneur, nginx écoute
  sur le port 80.

**À toi (1).** Lance un deuxième conteneur, `essai-page-2`, depuis la même image, et ouvre-le sur
<http://127.0.0.1:18091>. Qu'est-ce qui change dans la commande, et qu'est-ce qui ne change pas ?

## 3. Regarder ce qu'il fait

```bash
docker logs --tail 3 essai-page
docker exec essai-page ls /usr/share/nginx/html
```

La première commande montre ce que le programme a écrit : tu y vois la visite de ton navigateur. C'est **le premier
réflexe quand un conteneur ne fait pas ce que tu attends**. La seconde lance une commande dans un conteneur déjà en marche.

## 4. Lui donner un réglage

```bash
docker run --rm -e PRENOM=Ada nginx:1.30.8-alpine printenv PRENOM
```

```text
Ada
```

`-e` donne un réglage au moment du lancement. La même image peut donc servir avec des réglages différents. Pour en donner
beaucoup, on les range dans un fichier, une ligne par réglage, et on utilise `--env-file`.

## 5. Les faire se parler

Un conteneur est isolé, des autres conteneurs aussi. Pour qu'ils se parlent, on leur crée un réseau :

```bash
docker network create essai-reseau
docker run -d --name essai-serveur --network essai-reseau nginx:1.30.8-alpine
docker run --rm --network essai-reseau nginx:1.30.8-alpine wget -qO- http://essai-serveur | grep title
```

```text
<title>Welcome to nginx!</title>
```

Le second conteneur a trouvé le premier par son nom, `essai-serveur`. Et il n'y a aucun `-p` : ce passage-là ne sert qu'à ton
poste. Entre eux, les conteneurs d'un même réseau n'en ont pas besoin.

Un conteneur déjà lancé peut rejoindre un réseau, sans être recréé :

```bash
docker network connect essai-reseau essai-page
docker run --rm --network essai-reseau nginx:1.30.8-alpine wget -qO- http://essai-page | grep title
```

```text
<title>Welcome to nginx!</title>
```

## 6. Fabriquer sa propre image

```bash
mkdir ~/essai-image
cd ~/essai-image
echo "Bonjour de la part de mon image" > message.txt
```

Crée un fichier nommé `Dockerfile` (`code Dockerfile` l'ouvre dans VS Code), écris ceci et enregistre :

```dockerfile
FROM nginx:1.30.8-alpine
WORKDIR /essai
COPY message.txt .
RUN date > construite.txt
CMD ["sh", "-c", "cat message.txt construite.txt; date"]
```

| Ligne | Ce qu'elle fait | Quand |
|---|---|---|
| `FROM` | part d'une image qui existe déjà | à la construction |
| `WORKDIR` | choisit le dossier de travail dans l'image | à la construction |
| `COPY` | prend un fichier de ton poste et le met dans l'image | à la construction |
| `RUN` | lance une commande et garde son résultat dans l'image | à la construction |
| `CMD` | dit quoi lancer quand le conteneur démarre | à chaque lancement |

Construis l'image, puis lance-la **deux fois** :

```bash
docker build -t essai-image:1.0 .
docker run --rm essai-image:1.0
sleep 2
docker run --rm essai-image:1.0
```

```text
Bonjour de la part de mon image
Mon Jan  4 09:12:31 UTC 2027
Mon Jan  4 09:12:40 UTC 2027
Bonjour de la part de mon image
Mon Jan  4 09:12:31 UTC 2027
Mon Jan  4 09:12:43 UTC 2027
```

`-t` donne un nom et un numéro à l'image. Le point final dit où se trouvent le `Dockerfile` et les fichiers à copier : ici,
le dossier où tu es.

**À toi (2).** À chaque lancement il y a deux dates. Laquelle ne change pas d'un lancement à l'autre, et pourquoi ?

## 7. Ranger

```bash
docker rm -f essai-page essai-page-2 essai-serveur
docker network rm essai-reseau
docker rmi essai-image:1.0
cd -
rm -r ~/essai-image
```

`docker rm -f` arrête et supprime un conteneur. `docker rmi` supprime une image.

## À garder sous les yeux

| Je veux… | Commande |
|---|---|
| lancer un conteneur | `docker run -d --name <nom> -p 127.0.0.1:<poste>:<conteneur> <image>` |
| lui donner un réglage | `-e NOM=valeur` ou `--env-file <fichier>`, avant le nom de l'image |
| voir ceux qui tournent | `docker ps` |
| lire ce qu'il raconte | `docker logs <nom>` |
| lancer une commande dedans | `docker exec <nom> <commande>` |
| créer un réseau | `docker network create <nom>`, puis `--network <nom>` au lancement |
| fabriquer une image | `docker build -t <nom>:<numéro> <dossier>` |
| arrêter et supprimer | `docker rm -f <nom>` |

Cette page ne dit pas tout : le lab va te poser des questions dont la réponse n'est pas ici. C'est voulu, tu la trouveras
en essayant. Ta première étape : `npx lab show`.

## Réponses

1. `docker run -d --name essai-page-2 -p 127.0.0.1:18091:80 nginx:1.30.8-alpine`. Le nom et le port du poste changent,
   parce qu'ils sont déjà pris. L'image et le port du conteneur ne changent pas : c'est le même programme, lancé deux fois.
2. La première. `RUN date` a tourné une seule fois, pendant la construction, et son résultat est resté dans l'image. La
   seconde vient de `CMD`, qui tourne à chaque lancement.

---

Format inspiré des cours de Stéphane Robert, lab `docker-premier-conteneur` du catalogue
[containers-dsoxlab-training](https://github.com/stephrobert/containers-dsoxlab-training) (CC BY 4.0), adapté.
