# Guide diffuseur ZZzzz LIVE (1 page)

## Avant le live (2 minutes)
1. Ouvre ta page diffuseur dans Chrome ou Edge (jamais Safari).
2. Regarde la barre **AVANT LE LIVE** : tout doit être **OK** vert.
   - **Serveur de signalisation** : si rouge, vérifie ta connexion internet puis recharge la page.
   - **Cle diffuseur** : si rouge, ouvre `setup.html` sur ce PC une fois (ça protège ta modération).
   - **Son détecté** : devient vert dès que de la musique joue (lance Ableton).
   - **Upload** : estimation du nombre de spectateurs HD possibles (affichée après le démarrage).
3. Le bouton **DEMARRER LE LIVE** reste grisé tant qu'un point est rouge.

## Démarrer
1. Clique **DEMARRER LE LIVE**.
2. Dans la fenêtre de partage : choisis **Écran entier** (pas "Fenêtre"), coche **Partager aussi l'audio du système**, puis **Partager**.
3. Vérifie "Son capturé : OK" et que le niveau bouge. Si "AUCUN SON" : Ableton > Préférences > Audio > pilote **MME/DirectSound** (ou WASAPI), sortie = ta sortie Windows par défaut.

## Pendant le live
- **Scènes** : Ecran / Ecran+cam (coin) / Cam seule / Pause. Boutons ou touches **E, V, C, P**. Touche **S** = son seul. Touche **N** = scène suivante.
- **Raccourcis** : **D** = démarrer le live (ou l'arrêter, avec confirmation comme le bouton), **M** = couper/rétablir le micro (les spectateurs n'entendent plus rien, l'image continue), **S** = son seul, **N** = scène suivante, **E/V/C/P** = choisir la scène.
- **Plafond de débit** (panneau QUALITÉ) : par défaut Auto. Choisis une valeur (ex. 2,5 Mb/s) pour garder volontairement de la marge sur ta connexion ; la qualité s'adapte dans cette limite. Réglage mémorisé.
- **Pause** : les spectateurs voient "ZZzzz - PAUSE CA REVIENT", le son continue.
- Changer de scène ne coupe jamais le flux des spectateurs.
- **Arrêter le live** demande une confirmation.
- L'écran de ton PC ne se mettra pas en veille pendant le live.
- **Journal** : filtre (tape un mot, ex. "spectateur") et bouton **Copier le journal** pour coller le déroulé.

## Santé du live (tableau de bord)
- **Santé live** : score sur 100, doit rester au-dessus de 80. Vert = bon, orange = attention, rouge = problème.
- Courbes sur 60 s : vert = débit envoyé, rouge = délai (RTT).
- La ligne de détails se met à jour chaque seconde : **débit envoyé**, **FPS envoyés**, **perte de paquets**, **pire RTT**, **CPU limité**, **upload disponible**, **spectateurs direct / relais**. Une valeur passe en rouge quand elle dépasse son seuil.

## Qualité (panneau QUALITÉ)
- Laisse le mode sur **Auto (recommandé)** : le site choisit tout seul le bon palier selon ton upload.
- **Manuel** ne sert que si tu sais ce que tu fais : tu choisis le palier toi-même (Max, Haut, Moyen, Bas, Secours).
- **Type de contenu** : Équilibre par défaut, **Mouvement** pour un concert, **Netteté** pour une image calme.
- La ligne "Palier" te dit ce qui est appliqué en ce moment et combien de spectateurs HD ton upload peut tenir.

## Spectateurs (panneau SPECTATEURS)
- Tu vois chaque spectateur : qualité reçue, débit, délai, pertes, connexion directe ou relais.
- **Retirer** : déconnecte la personne (elle peut revenir).
- **Bloquer** : elle ne peut plus revenir tant que tu ne la débloques pas. Elle voit "Tu as été retiré de ce live par le diffuseur."
- Les bloqués sont listés en bas du panneau, bouton **Débloquer** pour les réadmettre. La liste est gardée dans ton navigateur.

- **Muet chat** (bouton dans le panneau SPECTATEURS) : le spectateur regarde toujours, mais ses messages n'apparaissent plus. **Rétablir chat** pour annuler. Le muet vaut pour sa session en cours ; pour du durable, utilise **Bloquer**.

## Chat (modération)
- **Épingler** : garde un message en haut du chat pour tout le monde (ex. le lien de don).
- **Mode lent** : NON / 10 s / 30 s entre deux messages d'un même spectateur.
- **Mots interdits** : une liste de mots (séparés par des virgules) dont les messages sont bloqués.
- Ces réglages sont mémorisés dans ton navigateur et renvoyés aux spectateurs automatiquement.

## Alertes
- Quand un spectateur clique **TIP** (don) ou envoie un **GIF**, tu entends un bip et un bandeau s'affiche sur ta page.
- Bouton **Alertes : OUI/NON** pour couper ces bips (le réglage est mémorisé).
- **Alertes navigateur** (bouton dans la barre du haut) : ton navigateur te prévient même si tu es sur un autre onglet ou une autre appli quand un spectateur arrive ou part, si la santé du live passe en rouge, ou si le son se coupe plus de 10 s. Le navigateur demande ton accord au premier clic ; OUI/NON mémorisé. Sur téléphone Android (Brave, Chrome), ça marche aussi, grâce à un petit relais technique installé par la page.
- **Bip + vibration** : quand un spectateur arrive (1 bip) ou part (2 bips), ta page émet un bip et fait vibrer ton téléphone, même si les alertes navigateur sont sur NON. Réglé par l'interrupteur **Alertes OUI/NON** du panneau GIFs (le même que pour les TIP et les GIFs, mémorisé).
- **Anti-veille** : pendant le live, ta page demande à ton appareil de garder l'écran allumé. Si tu passes la page en arrière-plan, tu es prévenu (notification si OUI, bandeau à ton retour) : sur téléphone, une page cachée peut couper le son ou l'image, garde-la au premier plan.
- **Bandeaux sur la page** : pendant le live, un bandeau noir apparaît en haut de ta page si ton **upload devient trop faible** (la qualité baisse alors automatiquement, c'est voulu) ou si le **quota relais gratuit du mois** approche de sa limite (environ 500 Mo, estimation faite sur ton PC). Le bandeau disparaît tout seul au bout de quelques secondes ; si les alertes navigateur sont sur OUI, elles arrivent aussi quand tu es sur un autre onglet.

## Enregistrer ton live (bouton REC)
- **REC** enregistre écran + son sur ton PC. Rien n'est envoyé ailleurs.
- Pendant l'enregistrement : durée et **taille du fichier** affichées.
- Réglages à côté du bouton (mémorisés) : **Format** Auto/MP4/WebM (Auto conseillé, YouTube accepte les deux) et **Qualité** Haute/Moyenne/Basse.
- Si ton disque est presque plein, un avertissement rouge **Espace disque faible** s'affiche.
- Sur Chrome/Edge, on te propose d'abord où sauvegarder : le fichier est écrit directement sur le disque. Sinon, clique **Telecharger la video** à la fin.

## Si ça saccade chez les spectateurs
- Regarde **Santé live** (doit rester au-dessus de 80) et les courbes (vert = débit, rouge = délai).
- Si un spectateur est en "relais" : normal, c'est son réseau, sa qualité est réduite automatiquement.
- Si ça saccade pour tout le monde : ferme ce qui upload sur ta connexion (cloud, téléchargements), passe en **Son seul** (touche S) le temps que ça revienne.

## Spectateurs et upload (ordre de grandeur)
| Ton upload réel | Spectateurs HD conseillés |
|---|---|
| 5 Mb/s | 1 à 2 |
| 10 Mb/s | 2 à 3 |
| 20 Mb/s | 4 à 6 |
| 50 Mb/s | 8 à 12 |

Au-delà : utilise le mode YouTube (lien séparé), le P2P ne tiendra pas.
Partage le lien spectateur seulement aux personnes invitées.

## Test de 2h (répétition tranquille avant un vrai live)
1. Fais la checklist AVANT LE LIVE (tout vert), démarre comme d'habitude.
2. Ouvre le lien spectateur sur 2-3 appareils : ton téléphone en wifi, un téléphone en 4G, un autre PC si possible.
3. Lance ta musique et laisse tourner. Change de scène de temps en temps (E, V, C, P).
4. Toutes les 15-20 min, jette un oeil :
   - **Santé live** au-dessus de 80
   - le niveau son bouge
   - le journal ne répète pas de ligne rouge
5. Si ça saccade quelque part : touche **S** (son seul) le temps que ça revienne.
6. À la fin : bouton **Copier le journal**, colle-le quelque part et garde-le.
Si tout tient 2h, tu es prêt.

## Voir aussi
- **TESTS.md** : ce qui est vérifié automatiquement et ce qui reste à confirmer pendant un vrai live.
- **KNOWN_ISSUES.md** : la liste honnête de ce qui reste imparfait.
- **CHANGELOG.md** : l'historique des ajouts, lot par lot.
