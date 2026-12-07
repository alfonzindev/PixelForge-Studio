import { PDFDocument, PDFName, PDFString } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { sanitizeWinAnsi, uint8ToPdfBlob } from '../../shared/pdfCore';

function buildPdfAXmpMetadata(title: string, author: string, conformance: '1B' | '2B'): string {
  const part = conformance === '2B' ? '2' : '1';
  const now = new Date().toISOString();
  const safeTitle = title.replace(/[<>&]/g, '');
  const safeAuthor = author.replace(/[<>&]/g, '');
  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
      <pdfaid:part>${part}</pdfaid:part>
      <pdfaid:conformance>B</pdfaid:conformance>
    </rdf:Description>
    <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${safeTitle}</rdf:li></rdf:Alt></dc:title>
      <dc:creator><rdf:Seq><rdf:li>${safeAuthor}</rdf:li></rdf:Seq></dc:creator>
    </rdf:Description>
    <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
      <xmp:CreatorTool>PixelForge Studio PDF Tools (Local)</xmp:CreatorTool>
      <xmp:CreateDate>${now}</xmp:CreateDate>
      <xmp:ModifyDate>${now}</xmp:ModifyDate>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

export async function convertPdfToPdfA(
  file: File,
  options: { conformance: '1B' | '2B'; flattenForms: boolean; title?: string; author?: string },
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Cargando PDF y preparando estructura de archivo…' });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdfDoc = await PDFDocument.load(bytes);

  if (options.flattenForms) {
    try {
      const form = pdfDoc.getForm();
      if (form.getFields().length > 0) {
        form.flatten();
      }
    } catch {
      // No AcroForm present
    }
  }

  onProgress({ percent: 65, label: `Incrustando metadatos XMP PDF/A-${options.conformance.toLowerCase()} y OutputIntent sRGB…` });
  const title = sanitizeWinAnsi(options.title?.trim() || file.name.replace(/\.pdf$/i, ''));
  const author = sanitizeWinAnsi(options.author?.trim() || 'PixelForge Studio');
  pdfDoc.setTitle(title);
  pdfDoc.setAuthor(author);
  pdfDoc.setCreator('PixelForge Studio — PDF Tools');
  pdfDoc.setProducer('PixelForge Studio Local Archiver');

  const xmp = buildPdfAXmpMetadata(title, author, options.conformance);
  const metadataStream = pdfDoc.context.stream(new TextEncoder().encode(xmp), {
    Type: 'Metadata',
    Subtype: 'XML',
  });
  const metadataRef = pdfDoc.context.register(metadataStream);
  pdfDoc.catalog.set(PDFName.of('Metadata'), metadataRef);

  // Add standard sRGB OutputIntent dictionary
  const outputIntent = pdfDoc.context.obj({
    Type: PDFName.of('OutputIntent'),
    S: PDFName.of('GTS_PDFA1'),
    OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'),
    Info: PDFString.of('sRGB IEC61966-2.1'),
  });
  const outputIntentRef = pdfDoc.context.register(outputIntent);
  pdfDoc.catalog.set(PDFName.of('OutputIntents'), pdfDoc.context.obj([outputIntentRef]));

  const outBytes = await pdfDoc.save({ useObjectStreams: options.conformance === '2B' });
  const baseName = file.name.replace(/\.pdf$/i, '');
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-pdfa-${options.conformance.toLowerCase()}.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: pdfDoc.getPageCount(),
    summary: `PDF empaquetado con metadatos XMP PDF/A-${options.conformance.toLowerCase()} y OutputIntent sRGB.`,
    warnings: [
      'Esta herramienta local añade metadatos XMP PDF/A, OutputIntent sRGB y aplana formularios. La certificación estricta ISO 19005 (como subconjuntos de fuentes de terceros no incrustadas en el PDF origen o transparencia CMYK) requiere validación externa con VeraPDF/Ghostscript.',
    ],
  };
}
