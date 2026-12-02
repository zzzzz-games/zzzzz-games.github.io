# Journal des changements - ZZzzz LIVE

Les versions sont marquées par des tags de release. Le tag `v-stable` est conservé pour un retour arrière immédiat. Chaque lot est précédé d'un tag `v-avant-lotN` qui fige l'état d'avant.

## Série de robustesse et tableau de bord (décembre 2026)

- **lot 26** (tag de retour `v-avant-lot25`) : bouton PARLER (push-to-talk) pour le diffuseur : un micro dédié, muet par défaut, qui se mélange au live seulement tant que le bouton orange (ou la touche T) est maintenu ; la musique continue de passer pendant qu'il parle. Réduction du bruit/écho activée sur ce micro (voix), pas sur la musique. Demande l'autorisation micro au premier appui ; se cache hors live et se réinitialise à l'arrêt.
- **lot 25** (tag de retour `v-avant-lot24`) : chat réservé aux spectateurs autorisés (liste blanche, optionnel). Le diffuseur active « Chat réservé » dans la barre d'outils du chat, puis autorise des spectateurs un par un (bouton « autoriser » sur chaque message, un nouveau clic retire). Un spectateur non autorisé qui écrit est prévenu que son message n'est visible que par le diffuseur : celui-ci peut ainsi l'autoriser sans rouvrir le chat à tous. Réglage et liste mémorisés d'une fois sur l'autre, transmis signés aux spectateurs comme les autres consignes de modération. Sans comptes, l'autorisation vaut pour le pseudo et l'identifiant de visite : quelqu'un qui reprend exactement le même pseudo est reconnu.
- **v-avant-lot16 / lot 16** : documents de livraison : CHANGELOG.md, TESTS.md (checklist qualité remplie honnêtement), KNOWN_ISSUES.md (limites connues).
- **lot 24** : raccourcis clavier complets pour le diffuseur : D = démarrer/arrêter le live (avec la même confirmation que le bouton), M = couper/rétablir le micro (image conservée), N = scène suivante ; S et E/V/C/P existaient. Panneau QUALITÉ : plafond de débit volontaire (Auto par défaut, ou 1,5 à 6 Mb/s) pour garder de la marge sur sa connexion, réglage mémorisé.
- **lot 23** : anti-veille pendant le live (navigator.wakeLock, redemandé automatiquement au retour au premier plan) et avertissement quand la page passe en arrière-plan pendant le live : notification si les alertes navigateur sont sur OUI, bandeau explicatif au retour sur la page. Correction au passage : variable dispStream non déclarée, qui pouvait interrompre le démarrage si le module de scènes n'était pas chargé.
- **lot 22** (déployé en même temps que le lot 21 ; tag de retour commun `v-avant-lot21`) : alertes spectateur sur téléphone : bip + vibration dans la page quand un spectateur arrive (1 bip) ou part (2 bips), réglés par l'interrupteur Alertes du panneau GIFs ; notifications système maintenant fonctionnelles sur Android (Chrome/Brave) via un mini service worker (sw.js) au lieu du constructeur Notification() non supporté sur Android.
- **lot 21** (tag de retour `v-avant-lot21`) : bandeaux d'avertissement sur la page du diffuseur : upload devenu trop faible (la qualité baisse automatiquement) et quota relais du mois presque épuisé (estimation locale des Mo relais, seuils 400/480 Mo sur ~500 Mo gratuits). Les alertes navigateur (si activées) relaient aussi ces deux avertissements quand la page est en arrière-plan. Anti-spam 10 min par message, bandeau auto-effacé après 8 s.
- **v-avant-lot20 / lot 20** : journal diffuseur en phrases claires : plus d'états techniques bruts ("disconnected", "piste video arretee", "relais TURN"). Chaque ligne dit ce qui se passe et s'il y a quelque chose à faire ("reprise automatique en cours, rien à faire", "vérifie ta source audio", etc.).
- **v-avant-lot19 / lot 19** : alertes navigateur pour le diffuseur (bouton dans la barre du haut, permission demandée au clic) : spectateur en plus ou en moins, santé du live passée en rouge, plus de son depuis 10 s. Seulement quand la page est en arrière-plan, anti-spam 1 min par type.
- **v-avant-lot18 / lot 18** : bouton "Muet chat" par spectateur dans le panneau SPECTATEURS : le spectateur regarde toujours, ses messages n'apparaissent plus nulle part. Réversible avec "Rétablir chat".
- **v-avant-lot17 / lot 17** : panneau QUALITÉ côté diffuseur : mode Auto (recommandé) ou Manuel avec choix du palier, type de contenu (Équilibre, Mouvement, Netteté), palier appliqué affiché en direct. Réglages conservés d'une fois sur l'autre.
- **v-avant-lot15 / lot 15** : le panneau SPECTATEURS affiche ce que chaque spectateur reçoit vraiment (images par seconde, perte, gigue), envoyé par le spectateur toutes les 6 secondes. Permet de distinguer un problème côté diffuseur d'un problème côté spectateur.
- **v-avant-lot14 / lot 14** : indicateur de qualité côté spectateur (coin bas gauche) : images par seconde reçues, perte, gigue. Rouge si la perte dépasse 3,5 % ou moins de 12 images/s.
- **v-avant-lot13 / lot 13** : anti-tempête de reconnexion (délai aléatoire 0 à 3 s avant chaque retour, premier essai immédiat). Un spectateur bloqué est informé par la signalisation et ne tente plus de revenir.
- **v-avant-lot12 / lot 12** : GUIDE_DIFFUSEUR.md réécrit (guide d'une page en français simple).
- **v-avant-lot11 / lot 11** : enregistrement local : taille affichée en Mo/Go, choix du format (auto/mp4/webm) et de la qualité (haute/moyenne/basse), alerte espace disque faible (moins de 2 Go).
- **v-avant-lot10 / lot 10** : panneau Santé détaillé, mis à jour chaque seconde : débit envoyé, images par seconde, perte, pire délai, CPU limité, upload disponible, spectateurs direct/relais. Rouge au-delà des seuils.
- **v-avant-lot9 / lot 9** : panneau SPECTATEURS : liste en direct, boutons Retirer et Bloquer/Débloquer. Un spectateur retiré ou bloqué voit un message clair.
- **v-avant-lot8 / lot 8** : modération du chat (épingler, mode lent, mots interdits, tout effacer, débloquer tous). Alertes TIP et GIF côté diffuseur (toast + bip), avec interrupteur OUI/NON.
- **v-avant-lot7 / lot 7** : sécurité : liens du chat forcés en https, contenus insérés en texte brut (anti-XSS), noms de périphériques échappés.
- Historique antérieur : voir les releases `v-stable`, `v-avant-cle-tel2`, `v-avant-cle3`, `v-avant-cle4` (base stable, extraction host.js, modules audio/stats/abr/hud, clés de modération).

## Limites volontaires

- **Audio système indisponible sous macOS** (limitation des navigateurs) : utiliser Windows, ou une entrée micro/mixeur.
- **Pas de relais SFU** : la diffusion reste en pair à pair. Au-delà d'environ 3 à 8 spectateurs selon l'upload, passer en mode YouTube pour les concerts.
- **Relais TURN** : réservé au dépannage, palier bas imposé, quota gratuit limité.
- **Simulcast/SVC** : non activés, seulement si une mesure montre un gain réel.
- Tout reste gratuit : aucun service payant, aucun compte tiers requis pour diffuser.
