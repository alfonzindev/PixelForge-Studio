import { PDFCheckBox, PDFDocument, PDFDropdown, PDFRadioGroup, PDFTextField } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { sanitizeWinAnsi, uint8ToPdfBlob } from '../../shared/pdfCore';

export interface DetectedFormField {
  name: string;
  kind: 'text' | 'checkbox' | 'dropdown' | 'radio';
  value: string | boolean;
  options?: string[];
}

export async function inspectPdfFormFields(file: File): Promise<DetectedFormField[]> {
  const pdfDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const form = pdfDoc.getForm();
  const fields = form.getFields();
  const detected: DetectedFormField[] = [];

  for (const field of fields) {
    const name = field.getName();
    if (field instanceof PDFTextField) {
      detected.push({ name, kind: 'text', value: field.getText() ?? '' });
    } else if (field instanceof PDFCheckBox) {
      detected.push({ name, kind: 'checkbox', value: field.isChecked() });
    } else if (field instanceof PDFDropdown) {
      detected.push({
        name,
        kind: 'dropdown',
        value: field.getSelected()[0] ?? '',
        options: field.getOptions(),
      });
    } else if (field instanceof PDFRadioGroup) {
      detected.push({
        name,
        kind: 'radio',
        value: field.getSelected() ?? '',
        options: field.getOptions(),
      });
    }
  }
  return detected;
}

export async function savePdfFormChanges(
  file: File,
  fields: DetectedFormField[],
  newFieldsToCreate: Array<{ name: string; page: number; label: string }>,
  flatten: boolean,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Cargando formulario PDF…' });
  const pdfDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const form = pdfDoc.getForm();

  onProgress({ percent: 60, label: 'Actualizando campos AcroForm…' });
  for (const f of fields) {
    try {
      if (f.kind === 'text') {
        form.getTextField(f.name).setText(sanitizeWinAnsi(String(f.value ?? '')));
      } else if (f.kind === 'checkbox') {
        const cb = form.getCheckBox(f.name);
        if (f.value) cb.check();
        else cb.uncheck();
      } else if (f.kind === 'dropdown' && f.value) {
        form.getDropdown(f.name).select(String(f.value));
      } else if (f.kind === 'radio' && f.value) {
        form.getRadioGroup(f.name).select(String(f.value));
      }
    } catch {
      // Skip incompatible field silently
    }
  }

  // Create any new requested interactive AcroForm fields
  const pages = pdfDoc.getPages();
  newFieldsToCreate.forEach((nf, idx) => {
    const page = pages[Math.max(0, Math.min(pages.length - 1, nf.page - 1))];
    if (!page) return;
    const { height } = page.getSize();
    const fieldName = sanitizeWinAnsi(nf.name.trim() || `campo_${idx + 1}`);
    const tf = form.createTextField(fieldName);
    tf.setText('');
    tf.addToPage(page, {
      x: 50,
      y: Math.max(40, height - 110 - idx * 42),
      width: 240,
      height: 26,
    });
  });

  if (flatten) {
    form.flatten();
  }

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-formulario.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: pages.length,
    summary: `Formulario guardado (${fields.length} campos actualizados, ${newFieldsToCreate.length} creados${
      flatten ? ', aplanado' : ''
    }).`,
  };
}
