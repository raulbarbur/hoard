# Cómo arrancar el repo

Esto es lo que hay que hacer una sola vez, desde PowerShell en Windows.

## 1. Crear el repo

En GitHub: **New repository**, nombre `hoard`, **Public**, y sin README, sin `.gitignore`, sin licencia. Tiene que quedar vacío.

## 2. Descomprimir en la carpeta del proyecto

1. Descomprimí `hoard.zip` (el del 22/12) en una carpeta, por ejemplo `C:\Users\light\VSCodeProjects\hoard`.
2. Descomprimí este kit **en la misma carpeta**, aceptando combinar. No reemplaza ningún archivo del proyecto: todo lo que trae es nuevo.
3. Entrá a la carpeta:

```powershell
cd C:\Users\light\VSCodeProjects\hoard
```

## 3. Correr los tests en tu máquina

```powershell
node -v
npm test
```

`node -v` tiene que decir v20 o más nuevo. `npm test` tiene que terminar con `pass` y `fail 0`. No hace falta `npm install`: el proyecto no tiene dependencias.

Si querés ver la página antes de subirla:

```powershell
node scripts/actualizar-gratis.mjs
python -m http.server 8000
```

Y abrís `http://localhost:8000/rodaja-1.html`. Con doble clic no anda: el navegador no deja leer los archivos desde `file://`.

## 4. Primer commit y push

Un comando por línea. En PowerShell no va `&&`.

```powershell
git init
git add .
git commit -m "Primera version: spec, tests, CI y rodaja 1"
git branch -M main
git remote add origin https://github.com/raulbarbur/hoard.git
git push -u origin main
```

Si GitHub te pide usuario y contraseña, la contraseña es un token personal, no la de la cuenta.

## 5. Permisos del repo

**Settings → Actions → General → Workflow permissions → "Read and write permissions" → Save.**

Sin eso, la Action diaria baja los datos pero no puede subirlos. Es un permiso del repo, no una clave.

## 6. Publicar la página

**Settings → Pages → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`. Guardá.

En un minuto queda en `https://raulbarbur.github.io/hoard/`.

## 7. Qué tiene que quedar verde

En la pestaña **Actions**:

- **Tests**: verde en el push. Corre `npm test` en cada push y en cada pull request.
- **Actualizar datos**: verde cuando quieras, o esperá a las 14:15. Necesita el permiso del punto 5.

Si Tests queda en rojo, abrí el run y mirá el paso que falló: el log dice el test y la línea.

## 8. Lo que sigue

La rodaja 2 está descrita en `SPEC.md`: importar la biblioteca en el dispositivo. Se arranca escribiendo el test que falla.
