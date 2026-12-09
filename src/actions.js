// Manifest `actions`: buttons of the Configuration screen. The message the
// handler resolves is shown under the button.

import { parseDevices, pollEntry } from './devices/index.js';

export const ACTIONS = {
  // Read the first configured device: proves the gateway, the address and the
  // module answer.
  async test_connection(gladys, { config, bus }) {
    if (!config.gateway_host) {
      return {
        en: 'Fill in the gateway address first.',
        fr: "Renseignez d'abord l'adresse de la passerelle.",
        de: 'Tragen Sie zuerst die Gateway-Adresse ein.',
        es: 'Primero indique la dirección de la pasarela.',
      };
    }
    const [entry] = parseDevices(config.devices);
    if (!entry) {
      return {
        en: 'Add at least one device to the list first.',
        fr: "Ajoutez d'abord au moins un appareil à la liste.",
        de: 'Fügen Sie zuerst mindestens ein Gerät zur Liste hinzu.',
        es: 'Primero añada al menos un dispositivo a la lista.',
      };
    }
    try {
      await pollEntry(gladys, bus, entry);
    } catch {
      return {
        en: `No answer from ${entry.name}: check the gateway address, port and the device address.`,
        fr: `Pas de réponse de ${entry.name} : vérifiez l'adresse de la passerelle, le port et l'adresse de l'appareil.`,
        de: `Keine Antwort von ${entry.name}: Gateway-Adresse, Port und Geräteadresse prüfen.`,
        es: `Sin respuesta de ${entry.name}: compruebe la dirección de la pasarela, el puerto y la del dispositivo.`,
      };
    }
    return {
      en: `Connection OK: ${entry.name} answered.`,
      fr: `Connexion OK : ${entry.name} a répondu.`,
      de: `Verbindung OK: ${entry.name} hat geantwortet.`,
      es: `Conexión correcta: ${entry.name} ha respondido.`,
    };
  },
};
