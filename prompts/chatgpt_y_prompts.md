TD-01 — CSRF signed double-submit: VALIDADO EN PRODUCCIÓN. Cerrado.

Antes de continuar con el siguiente paso, quiero fijar un cambio
de prueba en cómo trabajamos, porque el flujo actual duplica trabajo.

PROBLEMA

En los últimos pasos entregaste el prompt dos veces: como archivo .md
descargable y, además, transcrito completo en la respuesta del chat.
El contenido de los prompts no es el problema; la duplicación sí. Me
obliga a leer lo mismo dos veces y consume tiempo y contexto que
necesito para el desarrollo real.

NUEVA REGLA DE PRUEBA (desde ahora y para todos los pasos restantes)

1. El prompt para Codex se entrega ÚNICAMENTE como archivo .md
   descargable.
2. NO transcribas, previsualices ni parafrasees el contenido del prompt
   en el chat. Ni completo ni por secciones.
3. El archivo .md es la única fuente de verdad del paso. Si algo no
   está en el archivo, no forma parte del paso.
4. Nombre del archivo en minúsculas y kebab-case, coherente con
   AGENTS.md:
   prompt-codex-sprint<N>-<paso>-<tema>.md
   Ejemplo: prompt-codex-sprint1-11a-csrf.md

QUÉ SÍ QUIERO EN EL CHAT

Junto al archivo, y nada más que esto: un informe de máximo 200
palabras con exactamente estas seis líneas.

1. Objetivo — qué logra el paso y por qué va ahora.
2. Decisiones fijadas — qué queda decidido técnicamente y que yo
   debería poder defender ante un docente.
3. Alcance — qué áreas del repositorio toca.
4. Riesgos — dónde puede detenerse Codex o romperse algo ya validado.
5. Verificación — qué debo comprobar yo cuando Codex termine.
6. Fuera de alcance — qué explícitamente NO hace este paso.

Sin bloques de código, sin tablas, sin repetir instrucciones del
prompt. El informe explica el paso; no lo reemplaza.

EXCEPCIONES

- La regla aplica a la generación de prompts. Los análisis,
  comparaciones de alternativas y respuestas a dudas siguen
  normalmente en el chat.
- Si un paso te parece demasiado grande o riesgoso, dilo en la línea
  de Riesgos y propón dividirlo; no lo compenses escribiendo más.
- Si un paso requiere que yo decida algo antes (proveedor, región,
  compromiso económico), pregúntame primero y no generes el archivo
  todavía.

Confirma que adoptas esta regla de forma de prueba y continúa con el
siguiente paso del Sprint 1 bajo este formato.
