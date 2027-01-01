// Le changement de Camille, appliqué à app/src/app.js : la date de retrait en toutes lettres, avec la bibliothèque moment.
import { readFileSync, writeFileSync } from 'node:fs';

const fichier = process.argv[2];
const source = readFileSync(fichier, 'utf8')
  .replace("from 'node:crypto';\n", "from 'node:crypto';\nimport moment from 'moment';\nimport 'moment/locale/fr.js';\n")
  .replace('return send(res, 201, rows[0]);', `// Pour l'écran d'accueil des médiathèques : « mardi 12 janvier ».
      const retrait = moment(addDays(now(), config.holdDays)).locale('fr').format('dddd D MMMM');
      return send(res, 201, { ...rows[0], retrait });`);
writeFileSync(fichier, source);
