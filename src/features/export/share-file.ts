import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/**
 * Phone: the file is written in the app's cache folder and handed to the share menu
 * (save to Files, send by WhatsApp or email...). The cache folder is cleaned by the system.
 */
export async function shareCsv(fileName: string, csv: string, dialogTitle: string) {
  const file = new File(Paths.cache, `${fileName}.csv`);
  file.create({ overwrite: true });
  file.writeSync(csv);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle,
  });
}

export async function sharePdf(fileName: string, html: string, dialogTitle: string) {
  const { uri } = await Print.printToFileAsync({ html });
  // printToFileAsync picks a random name: give it the trip's.
  const pdf = new File(Paths.cache, `${fileName}.pdf`);
  if (pdf.exists) pdf.delete();
  await new File(uri).move(pdf);
  await Sharing.shareAsync(pdf.uri, { mimeType: 'application/pdf', dialogTitle });
}
