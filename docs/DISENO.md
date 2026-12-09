# Diseño de Bolsa SJR

## Idea

En San Juan del Río, buscar trabajo tiene objetos propios: la **cartulina fosforescente "SE SOLICITA"** pegada en un aparador, el **volante con tiras para arrancar** el teléfono y la **"Solicitud de empleo"** de papelería que se llena con pluma azul. La interfaz toma su lenguaje de esos tres objetos en lugar de una plantilla genérica de sitio web.

## Tokens

| Token           | Valor     | Uso                                                              |
| --------------- | --------- | ---------------------------------------------------------------- |
| `--tinta`       | `#15181e` | Texto, botones principales                                       |
| `--tinta-suave` | `#59606b` | Metadatos                                                        |
| `--papel`       | `#ffffff` | Superficies                                                      |
| `--fondo`       | `#eff0ec` | Fondo de página (gris frío, no crema)                            |
| `--linea`       | `#d9dbd5` | Divisiones                                                       |
| `--cartulina`   | `#f2de3a` | Relleno de letreros y marcatexto. **Nunca como color de texto.** |
| `--pluma`       | `#1f3fbf` | Enlaces y texto que escribe el usuario                           |

**Tipografía:** una sola familia, _Archivo_, en dos anchos.

- **Letrero** (`wdth 68`, peso 800): títulos y el volante, como la rotulación.
- **Lectura** (`wdth 100`, peso 400–600): todo lo demás.

Escala 1.25 sobre 16 px.

## Reglas

1. **Lo audaz va en un solo lugar:** el volante de la portada. El resto es sobrio: blanco, tinta y una línea.
2. **El amarillo marca lo que importa:** el sueldo y las habilidades que coinciden con tu perfil. Si todo está marcado, nada lo está.
3. **Los formularios son una solicitud:** casillas que comparten borde y etiqueta pequeña dentro de la casilla. El texto escrito va en azul pluma.
4. **Las vacantes son anuncios clasificados:** filas, no tarjetas. El título va en letra de letrero.
5. **Movimiento solo como respuesta:** las tiras del volante se levantan al pasar el cursor. No hay animaciones al cargar.
6. **Accesibilidad mínima:** foco visible, contraste AA, se respeta `prefers-reduced-motion` y funciona desde 360 px.
