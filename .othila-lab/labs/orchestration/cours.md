# Cours à pratiquer : demander, au lieu de faire

**10 minutes, avant la première étape du lab `orchestration`.** Coupe ton terminal en deux : le cours d'un côté, tes commandes de
l'autre.

Tout s'appelle `essai-…`, et rien ne touche à Valmorin. Les identifiants seront différents chez toi.

- un **orchestrateur** : un programme à qui l'on dit ce que l'on veut, et qui s'occupe des conteneurs ;
- un **service** : ce qu'on lui demande, par exemple « cette image, en deux exemplaires » ;
- un **exemplaire** (*replica*) : un des conteneurs qu'il a lancés pour ce service.

## 1. Allumer l'orchestrateur

Celui de Docker s'appelle **Swarm**, l'essaim. Il est déjà là, éteint :

```bash
docker swarm init --advertise-addr 127.0.0.1
docker node ls --format 'table {{.Status}}\t{{.ManagerStatus}}'
```

```text
STATUS    MANAGER STATUS
Ready     Leader
```

(La première commande explique aussi comment ajouter des machines : tu n'en as pas besoin.)

Une seule machine, la tienne, et c'est elle qui commande. En entreprise, il y en aurait plusieurs, et l'orchestrateur
choisirait où placer chaque conteneur.

## 2. Écrire sa demande

Jusqu'ici, `docker run` donnait un ordre : lance ce conteneur, maintenant. Un orchestrateur reçoit une **demande**, écrite dans un
fichier :

```bash
mkdir ~/essai-essaim
cd ~/essai-essaim
code essai.yml
```

```yaml title="essai.yml"
services:
  page:
    image: nginx:1.30.8-alpine
    command: sh -c "hostname > /usr/share/nginx/html/index.html; nginx -g 'daemon off;'"
    networks: [essai]
    deploy:
      replicas: 2
networks:
  essai:
    attachable: true
```

Chaque exemplaire affiche le nom de son conteneur : tu sauras lequel te répond. Confie le fichier à l'orchestrateur, sous le nom
`essai` :

```bash
docker stack deploy --detach=true --resolve-image never -c essai.yml essai
sleep 5
docker service ls --format 'table {{.Name}}\t{{.Replicas}}'
docker service ps essai_page --format 'table {{.Name}}\t{{.CurrentState}}'
```

```text
NAME         REPLICAS
essai_page   2/2
NAME           CURRENT STATE
essai_page.1   Running 4 seconds ago
essai_page.2   Running 4 seconds ago
```

`2/2` se lit : deux en marche, sur deux demandés. (`--resolve-image never` lui dit de prendre l'image sans vérifier pour quel
processeur elle est faite : certains postes en ont besoin.)

## 3. La même demande, deux fois

```bash
docker stack deploy --detach=true --resolve-image never -c essai.yml essai
docker service ps essai_page --format 'table {{.Name}}\t{{.CurrentState}}'
```

Les deux exemplaires sont toujours les mêmes, avec leur âge. La demande était déjà satisfaite : il n'y avait rien à faire. Tu
connais cette idée, c'est celle de Terraform : on décrit le résultat, et l'outil calcule ce qui manque.

**À toi.** Change `replicas: 2` en `replicas: 1` et redonne le fichier. Que va faire l'orchestrateur ?

## 4. Un seul nom pour tous

Remets `replicas: 2`, redonne le fichier, puis demande quatre fois la page, toujours à la même adresse :

```bash
docker stack deploy --detach=true --resolve-image never -c essai.yml essai
sleep 5
docker run --rm --network essai_essai nginx:1.30.8-alpine sh -c 'for i in 1 2 3 4; do wget -qO- http://page; done'
```

```text
0cb5b8a0b2f1
7a1f5d6ce0d3
0cb5b8a0b2f1
7a1f5d6ce0d3
```

Deux noms, chacun son tour. Celui qui demande ne sait pas combien d'exemplaires existent, ni lequel lui répond : il connaît le
nom du service, `page`, et cela suffit.

## 5. Ranger

```bash
cd -
docker stack rm essai
rm -rf ~/essai-essaim
```

Laisse l'orchestrateur allumé : le lab s'en sert, et il ne gêne pas tes autres conteneurs.

## À garder sous les yeux

| Je veux… | Commande |
|---|---|
| confier ma demande à l'orchestrateur | `docker stack deploy --detach=true --resolve-image never -c <fichier> <nom>` |
| voir ce qui est demandé, et ce qui tourne | `docker service ls` |
| voir chaque exemplaire, et son histoire | `docker service ps <service>` |
| lire ce qu'écrivent tous les exemplaires | `docker service logs <service>` |

Ta première étape : `npx lab show`.

## Réponse

Il en arrête un, et garde l'autre. Tu ne lui as pas dit « arrête celui-ci » : tu as changé ce que tu voulais, et il a choisi
comment y arriver.
