# Tareas: cómo actualizar

## Repositorio de GitHub (githubmio/tareas)
Debe quedar exactamente así:
```
app/index.html
app/sw.js
app/manifest.webmanifest
app/icon.svg
app/icon-192.png
app/icon-512.png
.github/workflows/publicar.yml
```
- Settings → Pages → Source: **GitHub Actions**.
- Cada cambio se publica solo en 1-2 minutos (pestaña Actions en verde).
- La versión (v1.N) y la fecha y hora se ven en **Ajustes → Versión**. Los móviles se actualizan solos.

## Apps Script (script.google.com → proyecto «Tareas»)
1. Pega `apps-script/Codigo.gs` en Código.gs. Línea 12: tu token (ahora `claveadmin`).
2. Guarda, elige la función **setup** y pulsa **Ejecutar**:
   mueve tus datos a «Datos app Tareas» y activa la copia nocturna (03:00).
3. Implementar → Gestionar implementaciones → ✏️ →
   Quién tiene acceso: **Cualquier usuario** · Versión: **Nueva versión** → Implementar.

## Copias de seguridad
En la carpeta «Datos app Tareas» de Drive: una copia cada noche y otra con el primer
cambio de cada día. Se guardan las últimas 60 (`backup-AAAA-MM-DD_HH-MM.json`).
Para restaurar: Ajustes → Importar JSON con una de esas copias.
