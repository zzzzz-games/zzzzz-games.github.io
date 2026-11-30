/*
  LISTE DES JEUX : un jeu par ligne.
  Pour ajouter un jeu, ajoute une ligne dans le tableau ci-dessous :




    { name: "Nom du jeu", desc: "Description courte", emoji: "🎮", url: "https://lien-pour-jouer/", apk: "https://lien-apk", web: "https://lien-version-web" },




  - url  : bouton "Jouer en ligne" (obligatoire)
  - apk  : bouton "APK Android" (optionnel, supprime la clé si pas d'APK)
  - web  : bouton "Version web (fichier)" (optionnel)
  - emoji: icône affichée à gauche de la carte
*/
const GAMES = [
  { name: "Catharsis", desc: "Jeu de combat 2D, solo et en ligne", emoji: "👊", url: "https://zzzzz-games.github.io/catharsis/", apk: "https://drive.google.com/file/d/18iKpUprk5xkLrPpDmvzDM5LVpFzpYoxm/view", web: "https://drive.google.com/file/d/1fO-4LFG5z_AkLSqQ4X7G6nysvI1QpvOD/view" },
  { name: "VOX", desc: "Parle dans ton micro, ça apparaît en image pour tout le monde, en direct", emoji: "🎙️", url: "https://zzzzz-games.github.io/vox/" },
  { name: "VOX cercles", desc: "Variante de VOX : ta voix devient des cercles, en direct pour tout le monde", emoji: "⭕", url: "https://zzzzz-games.github.io/vox/cercles/" },
  { name: "SINUS", desc: "Maintiens le cercle, parle ou chante : ta voix, puis une onde sinusoïdale qui suit ses notes", emoji: "〰️", url: "https://zzzzz-games.github.io/sinus/" },
  { name: "Yeux fermés", desc: "Ferme les yeux, garde le doigt posé, ouvre-les au bip : la forme est-elle sous ton doigt ?", emoji: "🙈", url: "https://zzzzz-games.github.io/yeux/" },
  { name: "Ascenseur", desc: "Vue du dessus en pixel art : musique d'attente, la porte s'ouvre, des gens montent, d'autres descendent, sans fin", emoji: "🛗", url: "https://zzzzz-games.github.io/ascenseur/" },
  { name: "Bébé", desc: "Un bébé pleure : donne-lui à manger pour qu'il s'endorme (ZZZ), puis il se réveille, sans fin", emoji: "👶", url: "https://zzzzz-games.github.io/bebe/" },
  { name: "La Clé à Poudre", desc: "Déplace la clé sous le nez : il sniffe la poudre, puis recharge la clé (choisis ta poudre)", emoji: "🔑", url: "https://zzzzz-games.github.io/cle/" },
  { name: "Shop", desc: "Objets uniques dessinés à la main, bientôt", emoji: "🛍️", url: "https://zzzzz-games.github.io/shop/" },
  { name: "La Table", desc: "Vue du dessus : sers les commandes, choisis les poudres, pese, pousse avec la carte dans le sachet, envoie", emoji: "🃏", url: "https://zzzzz-games.github.io/table/" },
  { name: "Loiter", desc: "Traîner la nuit devant un supermarché fermé. C'est tout.", emoji: "🌙", url: "https://zzzzz-games.github.io/loiter/" },
  { name: "Wait", desc: "Test : le reel du labyrinthe", emoji: "🎞️", url: "https://zzzzz-games.github.io/wait/" },
];
