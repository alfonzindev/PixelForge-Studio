import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PdfToolsHubPage } from './PdfToolsHubPage';

const MergePdfPage = lazy(() =>
  import('./organize/merge-pdf/MergePdfPage').then((m) => ({ default: m.MergePdfPage }))
);
const SplitPdfPage = lazy(() =>
  import('./organize/split-pdf/SplitPdfPage').then((m) => ({ default: m.SplitPdfPage }))
);
const ExtractPagesPage = lazy(() =>
  import('./organize/extract-pages/ExtractPagesPage').then((m) => ({ default: m.ExtractPagesPage }))
);
const RemovePagesPage = lazy(() =>
  import('./organize/remove-pages/RemovePagesPage').then((m) => ({ default: m.RemovePagesPage }))
);
const ReorderPagesPage = lazy(() =>
  import('./organize/reorder-pages/ReorderPagesPage').then((m) => ({ default: m.ReorderPagesPage }))
);

const CompressPdfPage = lazy(() =>
  import('./optimize/compress-pdf/CompressPdfPage').then((m) => ({ default: m.CompressPdfPage }))
);
const RepairPdfPage = lazy(() =>
  import('./optimize/repair-pdf/RepairPdfPage').then((m) => ({ default: m.RepairPdfPage }))
);
const OcrPdfPage = lazy(() =>
  import('./optimize/ocr-pdf/OcrPdfPage').then((m) => ({ default: m.OcrPdfPage }))
);

const ImagesToPdfPage = lazy(() =>
  import('./to-pdf/images-to-pdf/ImagesToPdfPage').then((m) => ({ default: m.ImagesToPdfPage }))
);
const WordToPdfPage = lazy(() =>
  import('./to-pdf/word-to-pdf/WordToPdfPage').then((m) => ({ default: m.WordToPdfPage }))
);
const ExcelToPdfPage = lazy(() =>
  import('./to-pdf/excel-to-pdf/ExcelToPdfPage').then((m) => ({ default: m.ExcelToPdfPage }))
);
const PowerPointToPdfPage = lazy(() =>
  import('./to-pdf/powerpoint-to-pdf/PowerPointToPdfPage').then((m) => ({
    default: m.PowerPointToPdfPage,
  }))
);
const HtmlToPdfPage = lazy(() =>
  import('./to-pdf/html-to-pdf/HtmlToPdfPage').then((m) => ({ default: m.HtmlToPdfPage }))
);

const PdfToJpgPage = lazy(() =>
  import('./from-pdf/pdf-to-jpg/PdfToJpgPage').then((m) => ({ default: m.PdfToJpgPage }))
);
const PdfToWordPage = lazy(() =>
  import('./from-pdf/pdf-to-word/PdfToWordPage').then((m) => ({ default: m.PdfToWordPage }))
);
const PdfToPowerPointPage = lazy(() =>
  import('./from-pdf/pdf-to-powerpoint/PdfToPowerPointPage').then((m) => ({
    default: m.PdfToPowerPointPage,
  }))
);
const PdfToExcelPage = lazy(() =>
  import('./from-pdf/pdf-to-excel/PdfToExcelPage').then((m) => ({ default: m.PdfToExcelPage }))
);
const PdfToPdfaPage = lazy(() =>
  import('./from-pdf/pdf-to-pdfa/PdfToPdfaPage').then((m) => ({ default: m.PdfToPdfaPage }))
);
const PdfToMarkdownPage = lazy(() =>
  import('./from-pdf/pdf-to-markdown/PdfToMarkdownPage').then((m) => ({
    default: m.PdfToMarkdownPage,
  }))
);

const RotatePdfPage = lazy(() =>
  import('./edit/rotate-pdf/RotatePdfPage').then((m) => ({ default: m.RotatePdfPage }))
);
const PageNumbersPage = lazy(() =>
  import('./edit/page-numbers/PageNumbersPage').then((m) => ({ default: m.PageNumbersPage }))
);
const WatermarkPdfPage = lazy(() =>
  import('./edit/watermark-pdf/WatermarkPdfPage').then((m) => ({ default: m.WatermarkPdfPage }))
);
const CropPdfPage = lazy(() =>
  import('./edit/crop-pdf/CropPdfPage').then((m) => ({ default: m.CropPdfPage }))
);
const EditPdfPage = lazy(() =>
  import('./edit/edit-pdf/EditPdfPage').then((m) => ({ default: m.EditPdfPage }))
);
const FormsPdfPage = lazy(() =>
  import('./edit/forms-pdf/FormsPdfPage').then((m) => ({ default: m.FormsPdfPage }))
);

const ProtectPdfPage = lazy(() =>
  import('./security/protect-pdf/ProtectPdfPage').then((m) => ({ default: m.ProtectPdfPage }))
);
const UnlockPdfPage = lazy(() =>
  import('./security/unlock-pdf/UnlockPdfPage').then((m) => ({ default: m.UnlockPdfPage }))
);
const SignPdfPage = lazy(() =>
  import('./security/sign-pdf/SignPdfPage').then((m) => ({ default: m.SignPdfPage }))
);
const RedactPdfPage = lazy(() =>
  import('./security/redact-pdf/RedactPdfPage').then((m) => ({ default: m.RedactPdfPage }))
);
const ComparePdfPage = lazy(() =>
  import('./security/compare-pdf/ComparePdfPage').then((m) => ({ default: m.ComparePdfPage }))
);

const SummarizePdfPage = lazy(() =>
  import('./intelligence/summarize-pdf/SummarizePdfPage').then((m) => ({
    default: m.SummarizePdfPage,
  }))
);
const TranslatePdfPage = lazy(() =>
  import('./intelligence/translate-pdf/TranslatePdfPage').then((m) => ({
    default: m.TranslatePdfPage,
  }))
);

export function PdfToolsRoutes() {
  return (
    <Suspense
      fallback={
        <section className="panel">
          <div className="empty-state">
            <b>Cargando módulo PDF…</b>
            <span>Preparando herramientas locales en tu navegador.</span>
          </div>
        </section>
      }
    >
      <Routes>
        <Route index element={<PdfToolsHubPage />} />
        <Route path="merge" element={<MergePdfPage />} />
        <Route path="split" element={<SplitPdfPage />} />
        <Route path="extract" element={<ExtractPagesPage />} />
        <Route path="remove" element={<RemovePagesPage />} />
        <Route path="reorder" element={<ReorderPagesPage />} />

        <Route path="compress" element={<CompressPdfPage />} />
        <Route path="repair" element={<RepairPdfPage />} />
        <Route path="ocr" element={<OcrPdfPage />} />

        <Route path="images-to-pdf" element={<ImagesToPdfPage />} />
        <Route path="word-to-pdf" element={<WordToPdfPage />} />
        <Route path="excel-to-pdf" element={<ExcelToPdfPage />} />
        <Route path="powerpoint-to-pdf" element={<PowerPointToPdfPage />} />
        <Route path="html-to-pdf" element={<HtmlToPdfPage />} />

        <Route path="pdf-to-jpg" element={<PdfToJpgPage />} />
        <Route path="pdf-to-word" element={<PdfToWordPage />} />
        <Route path="pdf-to-powerpoint" element={<PdfToPowerPointPage />} />
        <Route path="pdf-to-excel" element={<PdfToExcelPage />} />
        <Route path="pdf-to-pdfa" element={<PdfToPdfaPage />} />
        <Route path="pdf-to-markdown" element={<PdfToMarkdownPage />} />

        <Route path="rotate" element={<RotatePdfPage />} />
        <Route path="page-numbers" element={<PageNumbersPage />} />
        <Route path="watermark" element={<WatermarkPdfPage />} />
        <Route path="crop" element={<CropPdfPage />} />
        <Route path="edit" element={<EditPdfPage />} />
        <Route path="forms" element={<FormsPdfPage />} />

        <Route path="protect" element={<ProtectPdfPage />} />
        <Route path="unlock" element={<UnlockPdfPage />} />
        <Route path="sign" element={<SignPdfPage />} />
        <Route path="redact" element={<RedactPdfPage />} />
        <Route path="compare" element={<ComparePdfPage />} />

        <Route path="summarize" element={<SummarizePdfPage />} />
        <Route path="translate" element={<TranslatePdfPage />} />

        <Route path="*" element={<Navigate to="/app/pdf-tools" replace />} />
      </Routes>
    </Suspense>
  );
}
