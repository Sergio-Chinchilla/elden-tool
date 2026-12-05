---
description: Ejecuta una tarea de principio a fin con el equipo de agentes (Haiku explora, Opus planifica, Sonnet implementa, Opus revisa)
argument-hint: <descripción de la tarea>
---

Vas a orquestar la siguiente tarea del proyecto Elden Tool con el equipo de subagentes:

<tarea>
$ARGUMENTS
</tarea>

Tú solo coordinas: no leas el código a fondo, no diseñes y no edites ficheros del proyecto. Cada subagente empieza sin contexto, así que pásale en el prompt todo lo que necesita (la tarea literal, el informe anterior y las rutas).

Si la tarea está vacía, pregunta al usuario qué quiere hacer y para.

## 0. Preparación

Elige un nombre corto en kebab-case para la tarea (`<slug>`). El plan se guardará en `.claude/work/<slug>/plan.md`.

## 1. Explorar — subagente `explorador` (Haiku)

Pásale la tarea. Guarda su informe.

## 2. Planificar — subagente `planificador` (Opus)

Pásale la tarea, el informe del explorador completo y la ruta `.claude/work/<slug>/plan.md` para que guarde el plan.

Si el plan tiene **Preguntas para el usuario** distintas de "Ninguna", detente: muéstralas al usuario junto con un resumen del plan y espera su respuesta. Con la respuesta, vuelve a llamar al planificador para cerrar el plan.

Si no hay preguntas, sigue sin pedir confirmación.

## 3. Implementar — subagente `implementador` (Sonnet)

Pásale la ruta del plan y la tarea. Guarda su informe.

## 4. Revisar — subagente `revisor` (Opus)

Pásale la ruta del plan y el informe del implementador.

- **APROBADO** → ve al paso 5.
- **CAMBIOS** → llama otra vez al `implementador` con la ruta del plan y la lista literal de "Cambios necesarios"; después vuelve a llamar al `revisor`. Máximo **3 rondas** de revisión. Si en la tercera sigue habiendo CAMBIOS, para y pasa al paso 5 indicando qué queda pendiente.

## 5. Informe final al usuario

En español y breve:

- Qué se ha hecho (ficheros principales).
- Veredicto final del revisor y número de rondas.
- Datos de juego marcados para verificar, si los hay.
- Qué queda pendiente o qué decisión necesita el usuario.
- La explicación para principiantes y la traza del flujo del implementador, revisadas si hubo correcciones.

No hagas commit: el usuario revisa los cambios y decide.
