# HDL Buspro

Steuern Sie Ihre HDL-Buspro-Lichter, -Relais und -Temperatursensoren aus Gladys Assistant, lokal per UDP über ein HDL-IP-Gateway. Ohne Cloud und ohne Konto.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **HDL Buspro** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**:

- **IP-Adresse** und **UDP-Port** (standardmäßig 6000) Ihres HDL-IP-Gateways.
- **Von Gladys genutztes Subnetz / Gerätenummer**: eine Adresse, die kein Modul Ihres Busses nutzt (standardmäßig 1 / 254).
- **Geräte**: Der Bus kann aus dem Container nicht gescannt werden. Listen Sie Ihre Module daher durch `;` getrennt als `Typ:Subnetz.Gerät.Kanal:Name` auf.
  - `dimmer`: ein dimmbarer Kanal (Ein/Aus und Helligkeit);
  - `switch`: ein Relaiskanal (Ein/Aus);
  - `temperature`: der Temperatursensor eines Panels (ohne Kanal).
  - Beispiel: `dimmer:1.4.1:Wohnzimmer;switch:1.5.2:Garten;temperature:1.6:Flur`
- **Aktualisierungsintervall**: wie oft die Geräte gelesen werden (mindestens eine Minute).

Speichern, auf **Verbindung testen** klicken, dann in Gladys den Erkennungsbildschirm öffnen und die Geräte hinzufügen. Die Kennung eines Geräts hängt nur von seiner Busadresse ab: Eine Umbenennung in der Liste ändert in Gladys nichts.

## Nutzung

Lichter und Relais lassen sich aus Gladys und dem Dashboard steuern. Die Werte werden im Aktualisierungsintervall gelesen: Eine Änderung per Wandtaster erscheint innerhalb dieser Zeit in Gladys.

## Szenen und Dashboards

- **Auslöser „Licht oder Schalter geändert"**: wird ausgelöst, wenn ein Lesevorgang ein Gerät ein- oder ausgeschaltet sieht (z. B. per Wandtaster). Filter nach Gerät und neuem Zustand; die Szene erhält Zustand und Stufe.
- **Aktion „HDL-Szene aufrufen"**: ruft eine in einem Modul gespeicherte Szene auf (Subnetz und Nummer des Moduls, Bereich, Szene).
- **Aktion „Lichtstufe einstellen"**: stellt einen Dimmer oder ein Relais auf 0 bis 100 % ein.
- **Widget „HDL-Bus"**: Gateway, Geräteanzahl, Live-Werte und die Taste „Bus jetzt lesen".

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-hdl-buspro/issues).
