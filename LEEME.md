Tareas: cómo actualizar
Repositorio de GitHub (githubmio/tareas)

Debe quedar exactamente así:

app/index.html
app/sw.js
app/manifest.webmanifest
app/icon.svg
app/icon-192.png
app/icon-512.png
.github/workflows/publicar.yml
Settings → Pages → Source: GitHub Actions.
Cada cambio se publica solo en 1-2 minutos (pestaña Actions en verde).
La versión (v1.N) y la fecha y hora se ven en Ajustes → Versión. Los móviles se actualizan solos.
Apps Script (script.google.com → proyecto «Tareas»)
Pega apps-script/Codigo.gs en Código.gs. Línea 12: tu token (ahora claveadmin).
Guarda, elige la función setup y pulsa Ejecutar: mueve tus datos a «Datos app Tareas» y activa la copia nocturna (03:00).
Implementar → Gestionar implementaciones → ✏️ → Quién tiene acceso: Cualquier usuario · Versión: Nueva versión → Implementar.
Pestañas de la app (desde el 28/12/2026)
Tareas: grupos y tareas. Para cambiar el orden de una tarea dentro de su grupo, tócala y usa ⤒ ↑ ↓ ⤓, o pulsa Ordenar y arrastra ⠿.
Recordar: recordatorios con día, hora opcional y repetición (cada día, semana, mes o año). Se agrupan en Atrasados, Hoy, Mañana, Próximos 7 días, Más adelante y Sin fecha. Al marcar uno que se repite, salta a la fecha siguiente.
Cumples: cumpleaños con día, mes y año opcional (para ver cuántos cumple), ordenados por el más próximo.
Las pestañas Recordar y Cumples muestran un número cuando hay algo para hoy.
La app solo avisa cuando está abierta. Para que el móvil avise con la app cerrada, abre el recordatorio o cumpleaños y pulsa Añadir a Google Calendar.
Recordatorios y cumpleaños se guardan en el mismo archivo de Drive que las tareas (campo kind), así que no hubo que cambiar Apps Script.
Copias de seguridad

En la carpeta «Datos app Tareas» de Drive: una copia cada noche y otra con el primer cambio de cada día. Se guardan las últimas 60 (backup-AAAA-MM-DD_HH-MM.json). Para restaurar: Ajustes → Importar JSON con una de esas copias.