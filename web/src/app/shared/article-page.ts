/**
 * What a Case Study page and a Project Page share, so the two look like siblings: the header,
 * chips, section headings and paragraphs. Each page adds its own rules after these.
 */
export const ARTICLE_PAGE_STYLES = `
  :host {
    display: block;
    max-width: 760px;
    margin: 0 auto;
  }

  .head {
    padding: 2rem 0 1.5rem;
    border-bottom: 1px solid var(--line);
  }

  h1 {
    margin: 0 0 0.75rem;
    font-size: 1.8rem;
    line-height: 1.25;
  }

  .summary {
    margin: 0 0 1rem;
    font-size: 1.05rem;
  }

  .chip {
    padding: 0.2rem 0.6rem;
    font-size: 0.78rem;
  }

  h2 {
    margin: 2.5rem 0 0.75rem;
    font-size: 1.2rem;
  }

  p {
    margin: 0 0 1rem;
  }
`;

/** Splits a paragraph on backticks: the odd runs are inline code. */
export function splitInlineCode(paragraph: string): string[] {
  return paragraph.split('`');
}
