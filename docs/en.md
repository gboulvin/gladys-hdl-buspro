# HDL Buspro

Control your HDL Buspro lights, relays and temperature sensors from Gladys Assistant, locally over UDP through an HDL IP gateway. No cloud, no account.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **HDL Buspro** and click **Install**.
3. Wait for the container to start.

## Configuration

Open the **Configuration** tab:

- **Gateway IP address** and **UDP port** (6000 by default) of your HDL IP gateway.
- **Bus subnet / device number used by Gladys**: an address no module of your bus uses (1 / 254 by default).
- **Devices**: the bus cannot be scanned from the integration container, so list your modules, separated by `;`, as `kind:subnet.device.channel:name`.
  - `dimmer`: a dimmable channel (on/off and brightness);
  - `switch`: a relay channel (on/off);
  - `temperature`: a panel temperature sensor (no channel).
  - Example: `dimmer:1.4.1:Living room;switch:1.5.2:Garden;temperature:1.6:Hall`
- **Refresh interval**: how often the devices are read (one minute minimum).

Save, press **Test the connection**, then open the Discovery screen of Gladys and add the devices. The identifier of a device only depends on its bus address: renaming it in the list changes nothing in Gladys.

## Usage

Lights and relays can be controlled from Gladys and the dashboard. Levels are read every refresh interval, so a change made with a wall button shows up in Gladys within that delay.

## Scenes and dashboards

- **Trigger "Light or switch changed"**: fired when a read sees a device turn on or off (for example from a wall button). Filter by device and new state; the scene gets the state and the level.
- **Action "Recall an HDL scene"**: recalls a scene stored in a module (module subnet and number, area, scene).
- **Action "Set a light level"**: sets a dimmer or relay to 0-100 %.
- **Widget "HDL bus"**: gateway, number of devices, live levels and a "Read the bus now" button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-hdl-buspro/issues).
