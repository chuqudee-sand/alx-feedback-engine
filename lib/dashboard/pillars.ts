/* eslint-disable @typescript-eslint/no-explicit-any -- survey rows are dynamic: which columns exist depends on the program and tab */
// Every survey question the dashboard scores, grouped into categories.
// One list drives the pillar bars, the category scorecards and the
// "Key sentiment insights" sentences — add a question here and it appears in all three.

export type ScaleType = 'sat' | 'agree' | 'help' | 'quality' | 'degree';

export interface PillarDef {
  col: string;
  label: string;
  type: ScaleType;
  statement: string; // finishes the sentence "NN% of respondents …"
  labelByProgram?: Record<string, string>;
}

export interface CategoryDef {
  id: string;
  label: string;
  blurb: string;
  pillars: PillarDef[];
}

// ── Program-specific skills (columns on the survey tables) ───────────────────
const S = (col: string, label: string, statement: string): PillarDef => ({ col, label, type: 'agree', statement });

export const SKILLS_BY_PROGRAM: Record<string, PillarDef[]> = {
  'AiCE': [
    S('skill_explain_ai', 'Explain AI concepts', 'feel confident explaining AI and how AI systems work.'),
    S('skill_write_prompts', 'Write clear prompts', 'are confident writing goal-oriented prompts that guide AI tools to quality results.'),
    S('skill_evaluate_ethics', 'Evaluate AI ethics', 'can evaluate an AI tool against core ethical principles.'),
    S('skill_create_content', 'Create AI content', 'are confident using generative AI to create professional text and multimedia content.'),
    S('skill_identify_patterns', 'Identify data patterns', 'can use AI tools to identify data patterns and communicate findings visually.'),
    S('skill_build_portfolio', 'Build an AI portfolio', 'feel ready to build and publish an AI-powered professional portfolio.'),
  ],
  'Virtual Assistant': [
    S('skill_va_present_professionally', 'Present professionally as a VA', 'are confident they can present themselves professionally as a Virtual Assistant.'),
    S('skill_va_communicate_effectively', 'Communicate and manage time', 'feel prepared to communicate effectively and manage time in a professional setting.'),
    S('skill_va_workplace_scenarios', 'Respond to workplace scenarios', 'can respond to real workplace scenarios with clear, structured thinking.'),
    S('skill_va_digital_tools', 'Use digital tools efficiently', 'can use digital tools like Google Workspace to manage workflows.'),
    S('skill_va_core_tasks', 'Complete core VA tasks', 'are ready to complete core tasks like research, scheduling and admin support.'),
    S('skill_va_present_work', 'Present work clearly', 'can present their work clearly through structured outputs.'),
    S('skill_va_apply_jobs', 'Apply for remote jobs', 'are confident applying for remote jobs or freelance opportunities.'),
    S('skill_va_pitch_skills', 'Pitch skills to clients', 'feel prepared to pitch their skills and attract clients or employers.'),
    S('skill_va_identify_niche', 'Identify a niche', 'can identify a specific VA niche and create an action plan.'),
    S('skill_va_build_portfolio', 'Build a professional portfolio', 'feel ready to build a professional portfolio and use AI tools responsibly.'),
  ],
  'Data Analytics': [
    S('skill_da_problem_breakdown', 'Break down business problems', 'can break a complex business problem into smaller, manageable parts.'),
    S('skill_da_spreadsheet_analysis', 'Analyse data in spreadsheets', 'can clean, organise and analyse a real-world dataset using spreadsheet tools.'),
    S('skill_da_ai_workflow', 'Use AI in the data workflow', 'can use AI tools to support their data analysis workflow.'),
    S('skill_da_data_visualisation', 'Create data visualisations', 'can create clear data visualisations for non-technical audiences.'),
    S('skill_da_sql_basic', 'Write SQL queries', 'can write SQL queries to extract and filter data.'),
    S('skill_da_sql_advanced', 'Advanced SQL techniques', 'can use advanced SQL techniques including window functions and joins.'),
    S('skill_da_powerbi', 'Build Power BI reports', 'can connect, model and transform data in Power BI.'),
    S('skill_da_dashboard', 'Design interactive dashboards', 'can design interactive dashboards for stakeholder decision-making.'),
  ],
  'Content Creation': [
    S('skill_cc_content_identity', 'Define content identity', 'can clearly define their content identity and target audience.'),
    S('skill_cc_filming_editing', 'Plan, film and edit content', 'feel confident planning, filming and editing high-quality content.'),
    S('skill_cc_ai_tools', 'Use AI for content creation', 'can use AI tools to support and enhance their content creation process.'),
    S('skill_cc_animation', 'Animation and motion graphics', 'can use animation and motion graphics to improve storytelling.'),
    S('skill_cc_monetisation', 'Monetise content', 'can identify ways to monetise their content and build a portfolio.'),
  ],
  'Graphic Design': [
    S('skill_gd_design_software', 'Use design software', 'can confidently use industry-standard design software.'),
    S('skill_gd_design_principles', 'Apply design principles', 'can apply design principles and culturally relevant visual approaches.'),
    S('skill_gd_poster_design', 'Design effective posters', 'can design visually effective posters using hierarchy and typography.'),
    S('skill_gd_typography', 'Typographic layouts', 'can structure clear and engaging typographic layouts.'),
    S('skill_gd_multi_page_layout', 'Multi-page layouts', 'can design cohesive multi-page layouts.'),
    S('skill_gd_platform_content', 'Platform-specific content', 'can create visual content tailored to different platforms.'),
    S('skill_gd_brand_strategy', 'Brand strategy', 'can translate audience insights into a clear brand strategy.'),
    S('skill_gd_ai_tools', 'AI in the design process', 'can use AI tools responsibly in their design process.'),
    S('skill_gd_portfolio', 'Design portfolio', 'can curate a design portfolio that shows their skills and growth.'),
    S('skill_gd_freelance_ready', 'Ready to freelance', 'feel prepared to start freelancing or take on junior-level design work.'),
  ],
  'Freelancer Academy': [
    S('skill_fla_freelance_positioning', 'Freelance positioning', 'feel confident positioning themselves as a freelancer.'),
    S('skill_fla_brand_identity', 'Brand identity', 'know how their purpose, audience and value shape their personal brand.'),
    S('skill_fla_business_systems', 'Business systems', 'have solid business systems in place.'),
    S('skill_fla_portfolio_profile', 'Portfolio and online profile', 'have an online profile and portfolio ready to attract clients.'),
    S('skill_fla_client_acquisition', 'Client acquisition', 'have a system that turns leads into paying clients.'),
    S('skill_fla_project_process', 'Project process', 'follow a clear process from client onboarding to project wrap-up.'),
  ],
  'Professional Foundations': [
    S('skill_pf_self_awareness', 'Self-awareness', 'can identify their strengths, values and areas for growth.'),
    S('skill_pf_self_discipline', 'Self-discipline', 'can take ownership of their learning and stay disciplined.'),
    S('skill_pf_problem_breakdown', 'Problem breakdown', 'can break problems into clear parts and ask structured questions.'),
    S('skill_pf_data_reasoning', 'Data reasoning', 'can use data or evidence to inform decisions and explain their reasoning.'),
    S('skill_pf_written_communication', 'Written communication', 'can communicate ideas clearly and professionally in writing.'),
    S('skill_pf_presentation', 'Presentation skills', 'can structure and present ideas clearly for different audiences.'),
    S('skill_pf_collaboration', 'Collaboration', 'can collaborate effectively with others to achieve shared goals.'),
    S('skill_pf_accountability', 'Accountability', 'can take accountability for their role and contribute consistently.'),
    S('skill_pf_user_empathy', 'User empathy', 'can define problems based on user needs and perspectives.'),
    S('skill_pf_iterative_thinking', 'Iterative thinking', 'can create simple solutions, seek feedback and improve based on it.'),
    S('skill_pf_value_articulation', 'Value articulation', 'can clearly describe their skills and the value they bring professionally.'),
    S('skill_pf_career_direction', 'Career direction', 'can identify a career direction and define clear next steps.'),
  ],
};

// ── Onboarding ───────────────────────────────────────────────────────────────
const A = (col: string, label: string, statement: string, type: ScaleType = 'agree'): PillarDef => ({ col, label, type, statement });

export const ONBOARDING_CATEGORIES: CategoryDef[] = [
  {
    id: 'overall', label: 'Overall', blurb: 'How learners rate their start in the program.',
    pillars: [
      A('sat_next_steps', 'Onboarding satisfaction', 'are highly satisfied with their onboarding experience and confidently know their next steps.', 'sat'),
    ],
  },
  {
    id: 'clarity', label: 'Program clarity', blurb: 'Do learners understand what is expected of them?',
    pillars: [
      A('clear_expectations', 'Program expectation clarity', "understand the program's expectations and graduation requirements."),
      A('know_pause_withdraw', 'Pause / withdraw clarity', 'know exactly what to do if they need to pause or withdraw from the program.'),
      A('ps_requirement_clear', 'Professional Skills requirement clarity', 'understand what completing the Professional Skills course requires.'),
    ],
  },
  {
    id: 'support', label: 'Support & community', blurb: 'Do learners know where to get help and who to learn with?',
    pillars: [
      A('access_tech_mentors', 'Access to program team', 'know exactly how to access the Program Team for expert guidance when needed.'),
      A('connect_peers', 'Connecting with peers', 'know how to connect with peers and Community Ambassadors for support.'),
      A('help_platform_bugs', 'Platform bug awareness', 'know where to go for help with platform issues and technical bugs.'),
      A('access_support_tools', 'Support tool clarity', 'are clear on how to access key support tools like LEA, Chidi and PeerFinder.'),
    ],
  },
  {
    id: 'comms', label: 'Communication', blurb: 'Were emails, the eHub and Circle clear, relevant and on time?',
    pillars: [
      A('comms_useful', 'Overall comms clarity and usefulness', 'found emails and community communications clear and useful for getting started.', 'help'),
      A('comm_email_start', 'Start-of-program emails were clear', 'found the emails received at the start of the program clear.'),
      A('comm_email_relevant', 'Onboarding emails were relevant', 'found the emails received throughout onboarding relevant.'),
      A('comm_email_timing', 'Email timing and frequency', 'say the timing and frequency of emails worked for them.'),
      A('comm_ehub_clear', 'eHub communications were clear', 'found eHub community communications clear.'),
      A('comm_ehub_timely', 'eHub communications were timely', 'found eHub community communications timely.'),
      A('comm_circle_clear', 'Circle communications were clear', 'found Circle community communications clear.'),
      A('comm_circle_timely', 'Circle communications were timely', 'found Circle community communications timely.'),
    ],
  },
];

// ── End of program ───────────────────────────────────────────────────────────
export const EOP_CATEGORIES: CategoryDef[] = [
  {
    id: 'overall', label: 'Overall', blurb: 'Overall experience and career impact.',
    pillars: [
      A('overall_sat', 'Overall experience', 'are highly satisfied with their overall program experience.', 'sat'),
      A('career_impact', 'Career impact', 'feel the program was highly effective in enhancing their skills and advancing their careers.', 'help'),
    ],
  },
  {
    id: 'support', label: 'Learner support', blurb: 'Mentors, support sessions, AI assistants and guides.',
    pillars: [
      {
        col: 'supp_mentors', label: 'Technical mentor / specialist support', type: 'agree',
        statement: 'felt well supported by technical mentors and specialists.',
        labelByProgram: { 'AiCE': 'Learner support sessions', 'Virtual Assistant': 'Learner support sessions' },
      },
      A('supp_mentors_sessions', 'Learner support sessions', 'found learner support sessions contributed meaningfully to their learning journey.'),
      A('supp_lea', 'LEA (AI assistant)', 'found the LEA AI Assistant accessible and useful when facing challenges.'),
      A('supp_chidi', 'Chidi (AI assistant)', 'relied on Chidi AI to navigate and overcome learning content challenges.'),
      A('supp_hub', 'Resources hub', 'found the Program Guides and Resources Hub essential for their journey.'),
    ],
  },
  {
    id: 'community', label: 'Community & events', blurb: 'Events, ambassadors and peer connection.',
    pillars: [
      A('supp_events', 'Community events', 'say community events kept them motivated, engaged and on track to complete the program.'),
      A('supp_peers', 'Community ambassadors', 'felt well supported by Community Ambassadors throughout their learning journey.'),
      A('supp_peerfinder', 'PeerFinder app', 'used the PeerFinder tool to connect with peers for collaboration.'),
    ],
  },
  {
    id: 'comms', label: 'Communication', blurb: 'Were program emails and Circle updates clear and relevant?',
    pillars: [
      A('supp_prog_team', 'Email communications', 'found email communications clear, timely and helpful for staying on top of their learning.'),
      A('comm_email_clarity', 'Emails were clear', 'found the emails received during the program clear.'),
      A('comm_email_relevant', 'Emails were relevant', 'found the emails received throughout the program relevant.'),
      A('comm_frequency', 'Email timing and frequency', 'say the timing and frequency of program emails worked for them.'),
      A('supp_circle', 'Circle communications', 'say Circle community communications kept them informed and engaged.'),
    ],
  },
  {
    id: 'content', label: 'Content & structure', blurb: 'Course content, the self-paced structure and the learning platform.',
    pillars: [
      A('content_relevant', 'Content was relevant', 'found the course content relevant to their goals.'),
      A('content_accurate', 'Content was accurate and up to date', 'found the course content accurate and up to date.'),
      A('content_engaging', 'Content was engaging', 'found the course content engaging and attention-holding.'),
      A('structure_self_paced', 'Self-paced structure worked', 'say the self-paced learning structure worked for them.'),
      A('platform_easy', 'Platform was easy to navigate', 'found the learning platform easy to navigate.'),
      A('course_transition', 'Smooth transition between courses', 'had a smooth transition between courses.'),
    ],
  },
  {
    id: 'legacy', label: 'Legacy & rewards', blurb: 'Did Legacy points and boosts keep learners motivated?',
    pillars: [
      A('legacy_rewards_motivated', 'Legacy rewards motivated me', 'say Legacy rewards (points and boosts) motivated them.'),
      A('legacy_motivation', 'How much Legacy points helped', 'say Legacy points and boosts motivated them to stay engaged.', 'degree'),
    ],
  },
];

// These two Professional Foundations skill questions are only asked at onboarding,
// so the end-of-program table has no column for them.
const NOT_IN_EOP = new Set(['skill_pf_value_articulation', 'skill_pf_career_direction']);
const skillsFor = (program: string, tab: 'onboarding' | 'eop'): PillarDef[] | undefined =>
  SKILLS_BY_PROGRAM[program]?.filter(p => tab === 'onboarding' || !NOT_IN_EOP.has(p.col));

export const SKILLS_BLURB_ONBOARDING = 'Confidence on day one — the baseline to compare against at the end.';
export const SKILLS_BLURB_EOP = 'Confidence at completion, question by question.';

// ── Maths ────────────────────────────────────────────────────────────────────
export interface PillarStat {
  col: string;
  label: string;
  type: ScaleType;
  statement: string;
  avg: number | null;     // 1–5 average of the people who answered
  n: number;              // how many people answered
  topBox: number | null;  // % who answered 4 or 5
}

const isScore = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function statFromValues(def: Pick<PillarDef, 'col' | 'label' | 'type' | 'statement'>, values: unknown[]): PillarStat {
  const valid = values.filter(isScore);
  const n = valid.length;
  return {
    col: def.col, label: def.label, type: def.type, statement: def.statement,
    n,
    avg: n ? valid.reduce((a, b) => a + b, 0) / n : null,
    topBox: n ? Math.round((valid.filter(v => v >= 4).length / n) * 100) : null,
  };
}

export function pillarStat(rows: any[], def: PillarDef, program?: string): PillarStat {
  const label = (program && def.labelByProgram?.[program]) || def.label;
  return statFromValues({ ...def, label }, rows.map(r => r[def.col]));
}

// Skills for programs whose questions are not (yet) real columns — Data Science,
// Founder Academy and the next programs — live in the `skill_scores` JSON column.
// Keys are a slug of the question's first words, so we turn them back into a label.
export function jsonSkillStats(rows: any[]): PillarStat[] {
  const byKey: Record<string, unknown[]> = {};
  for (const r of rows) {
    const obj = r.skill_scores;
    if (!obj || typeof obj !== 'object') continue;
    for (const [k, v] of Object.entries(obj)) (byKey[k] ||= []).push(v);
  }
  return Object.entries(byKey).map(([k, vals]) => {
    const words = k.replace(/_/g, ' ').trim();
    const label = words.charAt(0).toUpperCase() + words.slice(1) + '…';
    return statFromValues({ col: `skill_scores.${k}`, label, type: 'agree', statement: `say: “${words}…”` }, vals);
  }).sort((a, b) => a.label.localeCompare(b.label));
}

export interface CategoryView {
  id: string;
  label: string;
  blurb: string;
  avg: number | null;   // mean of the pillar averages that have data
  answered: number;     // pillars with data
  total: number;        // pillars in the category
  stats: PillarStat[];  // every pillar, answered or not
}

export function makeCategoryView(def: { id: string; label: string; blurb: string }, stats: PillarStat[]): CategoryView {
  const withData = stats.filter(s => s.avg != null);
  return {
    id: def.id, label: def.label, blurb: def.blurb, stats,
    answered: withData.length, total: stats.length,
    avg: withData.length ? withData.reduce((a, s) => a + (s.avg as number), 0) / withData.length : null,
  };
}

export function buildCategoryViews(
  rows: any[],
  tab: 'onboarding' | 'eop',
  program: string | null, // null = pooled across programs
): CategoryView[] {
  const defs = tab === 'eop' ? EOP_CATEGORIES : ONBOARDING_CATEGORIES;
  const views = defs.map(c => makeCategoryView(c, c.pillars.map(p => pillarStat(rows, p, program ?? undefined))));

  if (program && program !== 'CROSS-PROGRAM') {
    const known = skillsFor(program, tab);
    const stats = known ? known.map(p => pillarStat(rows, p)) : jsonSkillStats(rows);
    views.push(makeCategoryView({
      id: 'skills',
      label: 'Skills',
      blurb: tab === 'eop' ? SKILLS_BLURB_EOP : SKILLS_BLURB_ONBOARDING,
    }, stats));
  }
  return views.filter(v => v.total > 0);
}

// Just the category (non-skill) columns — what the cross-program view pools.
export function categoryColumns(tab: 'onboarding' | 'eop'): string[] {
  const defs = tab === 'eop' ? EOP_CATEGORIES : ONBOARDING_CATEGORIES;
  return [...new Set(defs.flatMap(c => c.pillars.map(p => p.col)))];
}

// Every column a tab needs from the database (keeps the query light).
export function columnsFor(tab: 'onboarding' | 'eop'): string[] {
  const defs = tab === 'eop' ? EOP_CATEGORIES : ONBOARDING_CATEGORIES;
  const cols = new Set<string>(defs.flatMap(c => c.pillars.map(p => p.col)));
  Object.values(SKILLS_BY_PROGRAM).forEach(list => list.forEach(p => {
    if (tab === 'onboarding' || !NOT_IN_EOP.has(p.col)) cols.add(p.col);
  }));
  return [...cols];
}

// Label shown on the scale next to a score ("Agreed", "Very helpful" …).
export function scaleLabel(val: number, type: ScaleType): string {
  const L: Record<ScaleType, [string, string, string, string, string]> = {
    agree:   ['Strongly agreed', 'Agreed', 'Neither', 'Disagreed', 'Strongly disagreed'],
    help:    ['Very helpful', 'Helpful', 'Moderate', 'Unhelpful', 'Very unhelpful'],
    quality: ['Excellent', 'Very good', 'Good', 'Fair', 'Poor'],
    sat:     ['Highly satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very dissatisfied'],
    degree:  ['Extremely', 'Significantly', 'Moderately', 'Slightly', 'Not at all'],
  };
  const i = val >= 4.5 ? 0 : val >= 3.9 ? 1 : val >= 3.3 ? 2 : val >= 2.0 ? 3 : 4;
  return L[type][i];
}
