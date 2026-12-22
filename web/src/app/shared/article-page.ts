/** Splits a paragraph on backticks: the odd runs are inline code. */
export function splitInlineCode(paragraph: string): string[] {
  return paragraph.split('`');
}
