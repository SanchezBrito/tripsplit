import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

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
  const pdf = new File(Paths.cache, `${fileName}.pdf`);
  if (pdf.exists) pdf.delete();
  await new File(uri).move(pdf);
  await Sharing.shareAsync(pdf.uri, { mimeType: 'application/pdf', dialogTitle });
}
