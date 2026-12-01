# Machado Turismo · Galería de fotos

Galería para que los pasajeros encuentren y descarguen las fotos de cada viaje.
Estética tomada del Instagram [@machadoturismoexcursiones](https://www.instagram.com/machadoturismoexcursiones/).

## Cómo agregar fotos de un viaje

1. Creá una carpeta dentro de `fotos/` con el nombre del viaje, por ejemplo `fotos/2026-12-verano-punta-del-este/`.
2. Copiá ahí las fotos (`.jpg`, `.png`, `.webp`).
3. Ejecutá `powershell -ExecutionPolicy Bypass -File herramientas\generar.ps1`. Crea las miniaturas y actualiza `data/fotos.json`.
4. Subí los cambios: `git add -A`, `git commit -m "Fotos del viaje"` y `git push`.

El nombre de la carpeta es el título del viaje en la página (los guiones pasan a espacios).

## Qué tiene la página

- Un botón por viaje y la opción "Todas".
- Visor de fotos con flechas, teclado y deslizar en el celular.
- Descarga de una foto o de varias juntas en un ZIP (hasta 60).
- No hace falta servidor: funciona en GitHub Pages.
