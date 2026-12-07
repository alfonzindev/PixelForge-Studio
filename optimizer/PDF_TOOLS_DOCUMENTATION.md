# PixelForge Studio — Documentación Técnica de PDF Tools (100% Local)

Todas las herramientas de `optimizer/src/modules/pdf-tools/` se ejecutan íntegramente en el navegador del usuario sin subir documentos a Firebase Storage ni a APIs externas.

## Tecnologías locales empleadas

- **`@cantoo/pdf-lib`**: creación, manipulación de páginas, AcroForms, metadatos XMP, cifrado real **AES-256 / AES-128** (Web Crypto API) y descifrado con clave autorizada.
- **`pdfjs-dist` (worker empaquetado localmente por Vite)**: renderizado de vistas previas, miniaturas, extracción de texto con coordenadas, comparación visual y recuperación visual.
- **`tesseract.js`**: motor OCR WASM en Web Workers dentro del navegador.
- **`mammoth` y `docx`**: lectura local de `.docx` y generación real de archivos Word `.docx`.
- **`xlsx` (SheetJS)**: lectura de `.xlsx/.xls/.csv` y generación de libros `.xlsx`.
- **`pptxgenjs` y `jszip`**: generación de presentaciones `.pptx` y lectura de diapositivas XML internas.

## Alcance y limitaciones técnicas por conversión

| Herramienta | Capacidad local real | Limitaciones transparentes |
|---|---|---|
| **Organizar PDF** (Unir, Dividir, Extraer, Eliminar, Ordenar) | Manipulación sin pérdida preservando vectores y texto seleccionable. | Requiere PDFs sin cifrado de apertura (desbloquear primero si tienen clave). |
| **Comprimir PDF** | Modo estructural sin pérdida (`useObjectStreams`) + modos Equilibrado/Máximo mediante recompresión JPEG de páginas. | El modo estructural ahorra menos si el PDF ya estaba comprimido; los modos rasterizados convierten el texto seleccionable en imagen optimizada. |
| **Reparar PDF** | Fase 1: carga tolerante y reconstrucción xref con `pdf-lib`. Fase 2: recuperación visual con `pdfjs-dist`. | Archivos sobrescritos por completo o cifrados sin clave no pueden recuperarse. |
| **OCR PDF** | Reconocimiento local con `tesseract.js`, generando PDF buscable + descarga `.txt`. | La primera descarga del modelo de idioma (`.traineddata`) se almacena en caché del navegador; a partir de ahí opera offline sin subir nunca el PDF. |
| **Word a PDF** | Convierte `.docx` a PDF paginado con texto seleccionable (títulos, párrafos, listas, tablas). | No replica 1:1 fuentes propietarias, cuadros flotantes, SmartArt ni macros de Microsoft Word. |
| **Excel a PDF** | Exporta todas las hojas `.xlsx/.xls/.csv` a tablas limpias paginadas. | No renderiza gráficos incrustados ni formato condicional complejo de Excel. |
| **PowerPoint a PDF** | Extrae texto/estructura XML de cada diapositiva `.pptx` en páginas 16:9. | No reproduce temas maestros, SmartArt, animaciones ni vectores nativos 1:1. |
| **HTML a PDF** | Parsea DOM seguro eliminando scripts y estilos externos; genera PDF semántico. | No descarga hojas CSS remotas ni ejecuta JavaScript. |
| **PDF a Word (.docx)** | Extrae texto, encabezados por tamaño de fuente y saltos de página hacia `.docx`. | No reproduce maquetaciones de revista multicolumna ni gráficos vectoriales complejos. En PDFs escaneados, usar OCR primero. |
| **PDF a PowerPoint (.pptx)** | Modo fidelidad visual (páginas como imagen + texto en notas del orador) o modo texto editable. | En modo texto editable no conserva gráficos vectoriales ni diseños complejos. |
| **PDF a Excel (.xlsx)** | Agrupa texto por coordenadas X/Y en hojas de cálculo `.xlsx`. | Tablas con celdas combinadas irregulares o PDFs escaneados pueden requerir ajuste manual. |
| **PDF a PDF/A** | Añade XMP PDF/A-1b/2b, `OutputIntent` sRGB y aplana formularios. | La validación estricta ISO 19005 (como subconjuntos de fuentes de terceros no incrustadas en origen) debe certificarse con VeraPDF. |
| **Proteger / Desbloquear PDF** | Cifrado real AES-256 / AES-128 y descifrado autorizado con contraseña válida. | No realiza fuerza bruta ni elimina protecciones sin contraseña autorizada. |
| **Firmar PDF** | Firma visual manuscrita/tipográfica/PNG colocada sobre cualquier página. | No sustituye firmas electrónicas cualificadas con certificado digital X.509/PKI. |
| **Censurar PDF** | **Redacción destructiva real**: rasteriza a alta resolución las páginas marcadas quemando negro puro en píxeles y eliminando la capa de texto subyacente y metadatos. | Las páginas censuradas dejan de tener texto seleccionable para garantizar imposibilidad de recuperación de datos ocultos. |
| **Resumir PDF** | Motor extractivo local (TF-IDF + relevancia posicional + palabras clave). | La reescritura abstractiva generativa requiere añadir opcionalmente un modelo LLM local (WebGPU/ONNX). |
| **Traducir PDF** | Usa la API `Translator` on-device del navegador cuando está disponible + editor bilingüe offline con exportación a PDF. | Si el navegador no incluye traductor local integrado, requiere un modelo neuronal local adicional para traducción automática. |
