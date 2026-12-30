---
name: posta-o-trucho
description: Guiona, produce y analiza los videos verticales de la serie "¿Posta o trucho?" (y el video semanal de comercios del barrio) para TikTok, Reels y Shorts. Usar cuando se pida un episodio, un guion o monólogo, ideas de videos, la tanda semanal, un texto de publicación, o analizar estadísticas de redes.
---

# ¿Posta o trucho?

Serie diaria: aparece un mensaje, web o perfil; el público tiene 5 segundos para decidir si es real; después se revelan las pistas. Conduce Alejandro, desarrollador del Chaco. Una vez por semana sale además un video resolviendo un problema de un comercio del barrio: ese es el que trae clientes.

El objetivo es facturar con desarrollo, videos para marcas y charlas. Las vistas son un medio.

## Reglas que no se rompen

- Voz real de Alejandro. Nunca una voz o cara de IA dando consejos: YouTube no monetiza personajes de IA que aconsejan sobre finanzas, salud o leyes.
- Mensajes recreados, sin logos ni nombres de empresas o personas reales. Tapar teléfonos y datos.
- Antes de mostrar un dominio, comprobar que no esté registrado por alguien.
- Explicar cómo detectar el engaño, nunca cómo armarlo.
- Alrededor de 1 de cada 3 casos es POSTA. Si siempre es trucho, no hay juego.
- No inventar cifras ni casos. Todo dato lleva fuente; si no hay, se saca.

## Guion

| Segundos | Contenido |
| --- | --- |
| 0–4 | El mensaje ya visible en el primer cuadro. "Te llega esto. ¿Posta o trucho?" |
| 4–9 | Cuenta regresiva |
| 9–11 | Sello con la respuesta |
| 11–23 | Tres pistas, una frase cada una, resaltando la parte exacta del mensaje |
| 23–28 | Una regla para actuar + "Mandáselo a [persona concreta]. Mañana, otro." |

Español rioplatense con voseo, frases que se digan de un aliento, sin saludo ni presentación. La pista enseña el porqué, no "tené cuidado". Leer el guion en voz alta cronometrado: unas 2,5 palabras por segundo.

Monólogo a cámara (45–60 s): una idea incómoda en la primera frase, una escena concreta, una regla corta que se repite tres veces y un pedido a una sola persona.

## Producir un episodio

1. `bash .claude/skills/posta-o-trucho/nuevo-episodio.sh <carpeta fuera del repo>`
2. Editar `index.html`: textos de `#t2`–`#t4`, `#p2`–`#p4`, `#msg`, `#sello` y `#fin`. `#k1`–`#k3` marcan qué parte del mensaje se resalta con cada pista.
   Para un caso POSTA, cambiar el sello y su color a verde oscuro (`#157347`).
3. Voz: grabarla en `assets/voz.wav` y agregar otro `<audio>` con `data-track-index="8"`. Mover los tiempos de la línea de tiempo a la voz, no al revés, y regenerar los efectos si cambian.
4. `npx hyperframes@0.10.82 check` tiene que terminar en "Check passed". Los avisos de zona segura se miran a ojo.
5. `npx hyperframes@0.10.82 render -o episodio.mp4`
6. Sacar cuadros con FFmpeg en 0, 5, 9.5, 13, 18, 22 y 26 s y **mirarlos** antes de entregar.

`HYPERFRAMES_SKIP_SKILLS=1` evita que la herramienta instale skills globales.

## Publicar

Mismo archivo en las tres plataformas, sin marca de agua y a la misma hora. Texto: una pregunta que invite a contar un caso propio, y hasta 3 hashtags. No publicar nada sin aprobación de Alejandro.

## Analizar

Pedir las estadísticas exportadas de cada plataforma. Mirar en este orden:

1. Consultas recibidas por WhatsApp.
2. Envíos por cada mil cuentas alcanzadas.
3. Porcentaje que sigue mirando a los 3 segundos.
4. Tiempo promedio de visualización.

Comparar cada video con la mediana de los últimos 20, no con el mejor. Con menos de 10 videos, decir que todavía no alcanza para concluir. Terminar con una sola cosa para cambiar la semana siguiente.
