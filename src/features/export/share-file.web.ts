/**
 * Web: the CSV is downloaded; the summary opens the browser's print window, where
 * "Save as PDF" is one of the printers.
 */
export async function shareCsv(fileName: string, csv: string, _dialogTitle: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function sharePdf(_fileName: string, html: string, _dialogTitle: string) {
  // A hidden frame with the summary (escaped text only), printed and then removed.
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  frame.srcdoc = html;
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  document.body.appendChild(frame);
}
