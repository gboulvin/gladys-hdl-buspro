# HDL Buspro

Controle sus luces, relés y sensores de temperatura HDL Buspro desde Gladys Assistant, en local por UDP a través de una pasarela IP HDL. Sin nube ni cuenta.

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **HDL Buspro** y haga clic en **Instalar**.
3. Espere a que el contenedor arranque.

## Configuración

Abra la pestaña **Configuración**:

- **Dirección IP** y **puerto UDP** (6000 por defecto) de su pasarela IP HDL.
- **Subred / número de dispositivo usados por Gladys**: una dirección que no use ningún módulo del bus (1 / 254 por defecto).
- **Dispositivos**: el bus no se puede escanear desde el contenedor, así que liste sus módulos, separados por `;`, como `tipo:subred.dispositivo.canal:nombre`.
  - `dimmer`: un canal regulable (encendido/apagado y brillo);
  - `switch`: un canal de relé (encendido/apagado);
  - `temperature`: el sensor de temperatura de un panel (sin canal).
  - Ejemplo: `dimmer:1.4.1:Salón;switch:1.5.2:Jardín;temperature:1.6:Entrada`
- **Intervalo de actualización**: frecuencia de lectura de los dispositivos (mínimo un minuto).

Guarde, pulse **Probar la conexión**, abra la pantalla de descubrimiento de Gladys y añada los dispositivos. El identificador de un dispositivo solo depende de su dirección en el bus: renombrarlo en la lista no cambia nada en Gladys.

## Uso

Las luces y los relés se controlan desde Gladys y el panel. Los niveles se leen en cada intervalo de actualización: un cambio hecho con un pulsador de pared aparece en Gladys dentro de ese plazo.

## Escenas y paneles

- **Disparador «Luz o interruptor cambiado»**: se emite cuando una lectura ve que un dispositivo se enciende o apaga (por ejemplo desde un pulsador de pared). Filtre por dispositivo y nuevo estado; la escena recibe el estado y el nivel.
- **Acción «Activar una escena HDL»**: activa una escena guardada en un módulo (subred y número del módulo, zona, escena).
- **Acción «Ajustar el nivel de una luz»**: ajusta un regulador o relé de 0 a 100 %.
- **Widget «Bus HDL»**: pasarela, número de dispositivos, niveles en vivo y botón «Leer el bus ahora».

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-hdl-buspro/issues).
