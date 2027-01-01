export const title = "Déployer jusqu'en production";
export const steps = ['test-auto', 'accord', 'reglage', 'seul'];
export const duration = '1 h 45';
export const summary = `Ton image est publiée, numérotée, et elle attend. Pour qu'un habitant en profite, il faut encore que quelqu'un tape une
commande sur la bonne machine, avec le bon numéro. C'est le dernier geste à la main, et c'est là que les erreurs arrivent.

Tu vas mener chaque version jusqu'au bout. Elle arrive d'abord seule dans un environnement de test. Quelqu'un la regarde et
donne son accord. Elle passe alors en production : la même image, sans la reconstruire.

Ton poste joue les deux environnements. GitHub ne peut pas le joindre, alors c'est lui qui va voir : usine suivre surveille ton
registre et met en service ce que ton pipeline désigne. Garde cette commande ouverte dans un terminal à elle pendant tout le
lab. Commence par la page de cours (10 minutes).`;
export const objectives = [
  'faire arriver chaque version seule dans un environnement de test',
  'garder la main sur la production, et distinguer livraison et déploiement continus',
  "régler une même image différemment selon l'environnement",
  'refaire le trajet seul, et dire ce qui revient à chaque outil'
];
