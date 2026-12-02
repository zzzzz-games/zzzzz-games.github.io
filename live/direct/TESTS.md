# Tests - ZZzzz LIVE

## Méthode

- Tests automatisés locaux : une copie exacte du site est servie en local, puis pilotée dans Chrome (puppeteer, caméra et micro factices). Le diffuseur et un vrai spectateur sont lancés ensemble, avec un vrai flux vidéo, pour vérifier le comportement de bout en bout.
- Après chaque déploiement : vérification que la version en ligne sert bien le nouveau code.
- Légende : **Fait** = vérifié par test automatisé. **Réel** = automatisé, mais à reconfirmer pendant un vrai live. **À faire** = pas encore vérifié.

## Checklist de validation

### Diffuseur
- [x] Pré-live : vérifications affichées justes, DÉMARRER actif seulement si le minimum est prêt. **Fait**
- [x] Démarrer / son seul / reprendre l'image / arrêter (avec confirmation) : état cohérent côté spectateur. **Fait**
- [x] Fermer la fenêtre partagée en plein live : message clair, spectateurs sur l'écran d'attente, aucun crash. **Fait**
- [x] Changer de périphérique audio, ajouter ou couper une entrée : pas de coupure du live. **Fait**
- [x] VU-mètres, limiteur, test de son, alerte de silence. **Fait**
- [x] Panneau Santé : valeurs plausibles, mise à jour chaque seconde. **Fait**
- [x] Modération : retirer, bloquer, mode lent, mots interdits, effacer tout. **Fait**
- [x] Filtre image NEGATIF/THERMIQUE : vérifié au pixel près sur la piste de sortie (rouge→cyan en négatif, orange dominant en thermique, retour à l'identique, écran PAUSE non filtré), bouton cycle complet, choix conservé après rechargement, zéro erreur JS. **Fait** (9 tests automatisés)
- [x] Mode téléphone diffuseur : sans partage d'écran (mobile), démarrage caméra+micro automatique, flux reçu par un spectateur, PARLER et radio fonctionnels dans ce mode, chemin PC (partage d'écran) non régressé. **Fait** (tests automatisés caméra factice ; à valider une fois sur vrai téléphone Android Brave avant l'émission)
- [x] Mode radio (appel spectateur) : file d'attente, acceptation, un seul à l'antenne, mixage dans le live, Muet/Couper immédiat, Raccrocher, anti-spam 60 s, onde d'antenne chez tous les spectateurs, nettoyage à l'arrêt du live. **Fait** (11 tests automatisés ; à reconfirmer en conditions réelles téléphone↔PC)
- [x] PARLER (push-to-talk) : micro dédié muet par défaut, à l'antenne au maintien (bouton et touche T), musique non affectée, réinitialisé à l'arrêt du live. **Fait**
- [x] Chat réservé (liste blanche) : le non-autorisé est prévenu et invisible des spectateurs, le diffuseur voit tout et peut autoriser, réglage conservé après rechargement. **Fait**
- [x] Enregistrement local : fichier lisible, durée correcte, ne perturbe pas le live. **Fait**
- [ ] Rafraîchir la page diffuseur en plein live : les spectateurs se reconnectent seuls (testé), mais le diffuseur doit relancer manuellement. **Réel** (voir KNOWN_ISSUES.md)

### Fluidité / qualité
- [x] Adaptation du débit : palier automatique selon l'upload, jamais de saturation. **Fait**
- [x] Spectateur en relais TURN : palier bas sans impact sur les autres. **Fait** (par conception)
- [x] Simulcast/SVC : non activés volontairement (voir KNOWN_ISSUES.md). **Fait** (décision documentée)
- [ ] Son : aucune saturation, A/V synchronisés (décalage < 80 ms). **Réel** (pas de mesure instrumentée)
- [x] Réseau dégradé : reconnexion automatique, reprise de flux, anti-tempête. **Fait** (scénarios simulés)

### Spectateur
- [ ] Autoplay et son sur Chrome, Firefox, Safari, iOS Safari, Chrome Android. **Réel** (Chrome testé, autres navigateurs à confirmer)
- [x] Plein écran, PiP, volume, muet, indicateur de qualité. **Fait**
- [x] Reconnexion après Wi-Fi vers 4G, mise en veille, retour d'onglet. **Fait**
- [x] Chat, TIP, GIF, coeurs inchangés (non-régression à chaque lot). **Fait**

### Sécurité / propreté
- [x] Tests XSS réussis : rien ne s'exécute (chat, pseudos, périphériques). **Fait**
- [x] Messages malformés et floods ignorés sans exception. **Fait**
- [x] Aucun secret dans le dépôt, aucun identifiant dans les logs. **Fait**
- [ ] Console propre, pas de fuite mémoire sur 2 h. **Réel** (pas de fuite constatée sur tests courts, durée réelle non mesurée)

## Métriques de performance (objectifs)

| Mesure | Objectif | État |
| --- | --- | --- |
| Reconnexion spectateur après changement de réseau | moins de 5 s | à mesurer en conditions réelles |
| Gel lors d'un changement de palier | moins de 1 s | à mesurer en conditions réelles |
| Latence bout en bout (direct) | moins de 1,5 s | à mesurer en conditions réelles |
| 5 spectateurs en 1080p30 | fluide si l'upload suffit, palier auto sinon | à mesurer en conditions réelles |

Les mesures réelles seront relevées pendant un vrai live et consignées ici.
