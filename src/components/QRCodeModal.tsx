import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Download, Printer, Link2 } from 'lucide-react';

interface QRCodeModalProps {
  url: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export default function QRCodeModal({ url, title, subtitle, onClose }: QRCodeModalProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handleDownload = () => {
    const svg = printRef.current?.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const size = 400;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      const link = document.createElement('a');
      link.download = `qrcode-${title.toLowerCase().replace(/\s+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>QR Code - ${title}</title>
          <style>
            body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: system-ui, sans-serif; }
            .card { text-align: center; padding: 40px; border: 1px solid #e7e5e4; border-radius: 16px; max-width: 400px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05); }
            h2 { margin: 0 0 4px; font-size: 20px; color: #1c1917; font-weight: 600; }
            p { margin: 0 0 24px; font-size: 14px; color: #78716c; }
            .url { margin-top: 20px; font-size: 12px; color: #a8a29e; word-break: break-all; }
            svg { display: block; margin: 0 auto; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>${title}</h2>
            ${subtitle ? `<p>${subtitle}</p>` : ''}
            ${content.querySelector('svg')?.outerHTML ?? ''}
            <div class="url">${url}</div>
          </div>
          <script>window.onload = () => { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm px-4 p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xl w-full max-w-sm overflow-hidden flex flex-col animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-stone-100">
          <div>
            <h3 className="text-lg font-semibold text-stone-800">{title}</h3>
            {subtitle && <p className="text-sm text-stone-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center">
          <div ref={printRef} className="flex justify-center p-4 bg-white rounded-2xl border border-stone-100 shadow-sm mb-6">
            <QRCodeSVG
              value={url}
              size={200}
              level="H"
              includeMargin
              fgColor="#1c1917"
            />
          </div>

          <div className="w-full bg-stone-50 border border-stone-200/60 rounded-xl px-4 py-3 mb-6 flex items-start gap-3">
            <Link2 className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-stone-500 font-medium mb-0.5">Lien d'accès patient</p>
              <p className="text-xs text-stone-700 font-mono break-all leading-relaxed">{url}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full">
            <button onClick={handleDownload}
              className="flex items-center justify-center gap-2 py-2.5 border border-stone-200 bg-white rounded-xl text-stone-700 font-medium hover:bg-stone-50 hover:border-stone-300 transition-all text-sm shadow-sm">
              <Download className="w-4 h-4" />
              Télécharger
            </button>
            <button onClick={handlePrint}
              className="flex items-center justify-center gap-2 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-medium transition-all text-sm shadow-sm">
              <Printer className="w-4 h-4" />
              Imprimer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
