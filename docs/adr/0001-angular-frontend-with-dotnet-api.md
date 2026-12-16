# Angular frontend with a separate .NET 10 API

A static site would be cheaper and simpler for a portfolio, but we chose an Angular 21 frontend with a small ASP.NET Core (.NET 10) API behind it. The site itself has to demonstrate the full stack Ammaar is hired for (C#/.NET and Angular), so the extra hosting and moving parts are deliberate, not over-engineering. The API handles only the contact form; all other content (**Roles**, **Case Studies**) is authored directly in the Angular app, not served by the API.

## Considered Options

- **Angular only, static**: proves the frontend skill, but hides the .NET half of the CV.
- **Astro/Next.js static site**: quickest to polish, but shows a stack that isn't Ammaar's.
- **API serving content as JSON**: rejected; content changes rarely and belongs with the markup.
- **Azure Functions managed by Static Web Apps (free)**: rejected; employers hire for ASP.NET Core, not Functions, and .NET 10 managed deployments were unreliable at the time (Dec 2026).
