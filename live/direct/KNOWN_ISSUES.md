# Problèmes connus - ZZzzz LIVE

Liste honnête de ce qui reste imparfait. Mis à jour à chaque lot.

## Capture et son
- **Audio système impossible sous macOS** : les navigateurs ne le proposent pas. Diffuser depuis Windows, ou passer par une entrée micro/mixeur.
- Synchronisation son/image : non mesurée avec un instrument, à confirmer à l'oreille pendant un vrai live (objectif : décalage sous 80 ms).

## Diffusion
- **Grande audience** : le pair à pair tient environ 3 à 8 spectateurs HD selon l'upload du diffuseur. Au-delà, le palier baisse automatiquement, mais pour un concert il faut passer en mode YouTube.
- **Relais TURN** : les spectateurs en relais ont un palier bas, par choix, pour protéger les autres. Le quota gratuit du relais est limité (environ 500 Mo/mois).
- Simulcast/SVC non activés : ils ne seront ajoutés que si une mesure prouve un gain.

## Reprise et reconnexion
- **Rafraîchir la page diffuseur en plein live** : les spectateurs se reconnectent seuls et voient l'écran d'attente entre temps, mais le diffuseur doit recliquer DÉMARRER et repartager son écran. La reprise n'est pas encore automatique côté diffuseur.
- Reconnexion spectateur après changement de réseau (Wi-Fi vers 4G) : automatique, premier essai immédiat puis délai aléatoire pour éviter les tempêtes de retour. Le délai exact dépend du réseau.

## Compatibilité
- Tests automatisés sur Chrome. Firefox, Safari et Safari iOS : à confirmer sur appareils réels (autoplay, plein écran, PiP).
- Sur iPhone, le plein écran vidéo peut être limité par Safari : utiliser le mode paysage.

## Divers
- Mémoire sur un live de 2 heures : pas de fuite constatée sur les tests, mais pas mesurée en continu sur une durée réelle.
- Cache navigateur : après chaque mise à jour du site, forcer le rechargement (Ctrl+Maj+R) sinon l'ancienne version reste en mémoire.
