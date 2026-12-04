---
description: Crea un git worktree en .worktrees/ a partir del argumento dado.
---

Crea un worktree de git usando el argumento recibido.

Argumento recibido: $ARGUMENTS

Instrucciones estrictas:

1. Analiza el argumento recibido y deriva el nombre del worktree en kebab-case:
   minúsculas, espacios reemplazados por guiones (-), sin caracteres especiales.
   Ejemplo: "Fix collision Bug" → fix-collision-bug.
   Si el argumento está vacío, pide al usuario un nombre y detente.
2. Ejecuta únicamente este comando, sustituyendo <nombre> por el nombre derivado:

   git worktree add .worktrees/<nombre>

3. No hagas nada más: no cambies de directorio, no modifiques archivos, no
   agregues nada a .gitignore, no hagas commit. Solo reporta el resultado
   del comando.

4. Si los argumentos son muy largos, simplifícalos a un nombre significativo. 