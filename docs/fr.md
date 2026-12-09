# HDL Buspro

Pilotez vos lumières, relais et capteurs de température HDL Buspro depuis Gladys Assistant, en local en UDP via une passerelle IP HDL. Sans cloud ni compte.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **HDL Buspro** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** :

- **Adresse IP** et **port UDP** (6000 par défaut) de votre passerelle IP HDL.
- **Sous-réseau / numéro d'appareil utilisés par Gladys** : une adresse qu'aucun module du bus n'utilise (1 / 254 par défaut).
- **Appareils** : le bus ne peut pas être scanné depuis le conteneur, listez donc vos modules, séparés par `;`, sous la forme `type:sous-réseau.appareil.canal:nom`.
  - `dimmer` : un canal variable (marche/arrêt et luminosité) ;
  - `switch` : un canal relais (marche/arrêt) ;
  - `temperature` : le capteur de température d'un panneau (sans canal).
  - Exemple : `dimmer:1.4.1:Salon;switch:1.5.2:Jardin;temperature:1.6:Entrée`
- **Intervalle de rafraîchissement** : fréquence de lecture des appareils (une minute minimum).

Enregistrez, cliquez sur **Tester la connexion**, puis ouvrez l'écran de découverte de Gladys et ajoutez les appareils. L'identifiant d'un appareil ne dépend que de son adresse sur le bus : le renommer dans la liste ne change rien dans Gladys.

## Utilisation

Les lumières et relais se commandent depuis Gladys et le tableau de bord. Les niveaux sont lus à chaque intervalle de rafraîchissement : un changement fait au bouton mural apparaît dans Gladys dans ce délai.

## Scènes et tableaux de bord

- **Déclencheur « Lumière ou interrupteur modifié »** : émis quand une lecture voit un appareil s'allumer ou s'éteindre (par exemple depuis un bouton mural). Filtrez par appareil et nouvel état ; la scène reçoit l'état et le niveau.
- **Action « Activer une scène HDL »** : active une scène enregistrée dans un module (sous-réseau et numéro du module, zone, scène).
- **Action « Régler le niveau d'une lumière »** : règle un variateur ou un relais de 0 à 100 %.
- **Widget « Bus HDL »** : passerelle, nombre d'appareils, niveaux en direct et bouton « Lire le bus maintenant ».

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-hdl-buspro/issues).
