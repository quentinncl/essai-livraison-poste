# Avant le cours : ouvrir l'environnement, puis une ligne à envoyer

Compte 10 minutes si tu as suivi le cours d'Infrastructure as Code : tu as déjà tout ce qu'il faut, l'environnement est le
même. Sinon, compte 45 minutes et environ 1 Go de téléchargement, sur une bonne connexion.

Il te faut un ordinateur dont tu es administrateur, avec **8 Go de mémoire** et **15 Go de disque libres**, et un **compte
GitHub** (gratuit : <https://github.com/signup>).

## Étape 1 : Docker et VS Code (déjà fait si tu as suivi le cours précédent)

- **Windows 10 ou 11** : dans PowerShell ouvert en administrateur, `wsl --install`, puis redémarre et crée l'utilisateur
  Ubuntu demandé. Installe [Docker Desktop](https://www.docker.com/products/docker-desktop/) (laisse « Use WSL 2 » coché),
  puis *Settings > Resources > WSL integration*, active **Ubuntu**. Installe [VS Code](https://code.visualstudio.com/) et
  ses extensions **WSL** et **Dev Containers**.
- **macOS** : [Docker Desktop](https://www.docker.com/products/docker-desktop/) (la version de ta puce), puis
  *Settings > Resources > Memory* : **4 Go** au moins. [VS Code](https://code.visualstudio.com/) et l'extension
  **Dev Containers**.
- **Linux** : [Docker Engine](https://docs.docker.com/engine/install/), `sudo usermod -aG docker $USER` puis reconnecte-toi ;
  VS Code et l'extension **Dev Containers**.

## Étape 2 : récupérer le cours et ouvrir l'environnement

Docker lancé, dans un terminal (**le terminal Ubuntu** sous Windows, jamais sur `C:\` ni sous `/mnt/c`) :

```bash
git clone https://github.com/othila-academy/cicd-labs.git
cd cicd-labs
code .
```

VS Code propose **« Reopen in Container »** : accepte (sinon `F1`, puis *Dev Containers: Reopen in Container*).

**Tu dois voir** : en bas à gauche, « Dev Container: cicd-labs ». Dans un terminal de VS Code, `usine help` affiche la liste
des commandes.

## Étape 3 : télécharger les images et vérifier ton poste

```bash
usine pull
usine doctor
```

`usine doctor` vérifie le poste ligne par ligne (`✓` bon, `⚠` à regarder, `✗` bloquant, avec le geste à faire en dessous).
S'il dit que le port 18080 est pris par un conteneur du cours précédent, supprime ce conteneur : tu n'en as plus besoin.

**Tu dois voir** : « Résultat : poste prêt ». Deux `⚠` sont normaux à ce stade : GitHub et l'identité Git se règlent le
premier matin.

Copie **la dernière ligne**, celle qui commence par `cicd-labs |`, et envoie-la au formateur en réponse au message qui t'a
transmis ce document. Envoie-la **même si elle dit NON PRÊT** : je saurai qui aider en premier.

## Si ça bloque

Ne passe pas plus de 20 minutes sur un blocage : envoie la sortie de `usine doctor`, ou une capture d'écran.

1. **« Docker ne répond pas »** : Docker Desktop n'est pas démarré. Sous Windows, vérifie *Settings > Resources > WSL
   integration > Ubuntu*.
2. **L'ouverture échoue ou n'en finit pas** : `F1` puis *Dev Containers: Rebuild Container*. Sous Windows, si tout est très
   lent, le dépôt est sous `C:\` : clone-le de nouveau dans le terminal Ubuntu, dans `~`.
3. **Ton poste ne peut pas faire tourner Docker** : ouvre le cours dans GitHub Codespaces. Sur
   <https://github.com/othila-academy/cicd-labs> : *Code > Codespaces > Create codespace on main*, machine **4 cœurs**.
   Arrête le codespace à chaque pause (<https://github.com/codespaces>).
