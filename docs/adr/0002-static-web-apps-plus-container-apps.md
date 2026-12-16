# Frontend on Static Web Apps, API on Container Apps

The prerendered Angular site is hosted on Azure Static Web Apps (Free), and the ASP.NET Core contact API runs as a Docker container on Azure Container Apps (consumption plan, Southeast Asia region, minimum 0 replicas). This keeps both halves on free allowances. It also means the API is plain ASP.NET Core in Docker, which matches the CV, rather than Azure Functions. The cost is two deployments instead of one, a cross-origin call from the site to the API, and a few seconds' cold start on the first contact form submission after an idle spell.

## Considered Options

- **Static Web Apps managed Functions (Free)**: a single deployment, but the API would have to be Azure Functions, and .NET 10 managed deployments were failing in Dec 2026.
- **Static Web Apps Standard (~US$9/month) with a linked backend**: avoids the cross-origin call, but costs money for no visible benefit to visitors.
- **Minimum 1 replica**: no cold start, but a monthly cost. Revisit if the cold start ever matters.
