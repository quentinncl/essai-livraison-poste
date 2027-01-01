export const title = 'Sécuriser et mesurer la chaîne';
export const steps = ['reperer', 'secret', 'scan', 'mesurer'];
export const duration = '1 h 30';
export const summary = `Ton pipeline peut maintenant tout faire : lire le code, publier des images, mettre en production. Quelqu'un qui le détourne peut
donc tout faire aussi, sans jamais toucher à ton poste. Et ton dépôt est public.

Tu vas le relire comme le ferait un attaquant, et fermer ce que tu trouves. Puis tu lui feras surveiller les bibliothèques des
autres, celles que tu n'as pas écrites. Pour finir, tu mesureras ton pipeline, et tu le rendras plus rapide sans lui retirer
une seule vérification.

Garde usine suivre ouverte. Commence par la page de cours (15 minutes).`;
export const objectives = [
  'repérer dans un pipeline un droit trop large, une dépendance non fixée et un secret lisible',
  "remplacer un mot de passe qui a fui, et prouver que l'ancien ne sert plus",
  'lire le rapport d’un scan, dire ce qui concerne Valmorin, et corriger',
  'mesurer un pipeline et accélérer son étape la plus lente'
];
