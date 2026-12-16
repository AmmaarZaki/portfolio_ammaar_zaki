/**
 * Skills copy. Signed off in sections.md (2026-12-15).
 * No version numbers; only skills backed by the CV or a Case Study.
 */

export interface SkillGroup {
  readonly name: string;
  readonly skills: readonly string[];
}

export const SKILLS_HEADING = 'Skills';

export const SKILL_GROUPS: readonly SkillGroup[] = [
  {
    name: 'Languages & frameworks',
    skills: [
      'C#',
      '.NET',
      'ASP.NET Core',
      'ASP.NET MVC',
      'EF Core',
      'Angular',
      'TypeScript',
      'HTML',
      'CSS',
      'SQL',
      'Bootstrap',
      'Kendo UI',
    ],
  },
  {
    name: 'Cloud & data',
    skills: [
      'Azure',
      'Azure DevOps CI/CD',
      'Azure API Management',
      'Azure Functions',
      'Azure Service Bus',
      'Docker',
      'Microservices',
      'SQL Server',
      'MySQL',
      'MongoDB',
    ],
  },
  {
    name: 'Practices & tools',
    skills: ['TDD / BDD', 'SOLID', 'Scrum', 'xUnit', 'Moq', 'Git', 'Postman', 'Jira'],
  },
];
