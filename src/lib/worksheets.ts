export type FieldKind = 'text' | 'textarea' | 'select' | 'checkbox' | 'date';

export interface WorksheetField {
  key: string;
  label: string;
  placeholder: string;
  kind: FieldKind;
  options?: string[];
  rows?: number;
}

export interface TableColumn {
  key: string;
  label: string;
  width?: string;
  kind?: 'text' | 'select' | 'date' | 'textarea';
  options?: string[];
  placeholder?: string;
}

export interface WorksheetSection {
  id: string;
  title: string;
  instruction: string;
  fields?: WorksheetField[];
  table?: {
    key: string;
    label: string;
    columns: TableColumn[];
    initialRows: number;
    allowAddRemove: boolean;
    rowPrefix?: string;
    fixedFirstColValues?: string[];
  };
}

export interface WorksheetDefinition {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  sections: WorksheetSection[];
}

export const WORKSHEET_DEFINITIONS: WorksheetDefinition[] = [
  {
    id: 'ws-1',
    number: 1,
    title: 'Discover the Real World',
    subtitle: 'Understand the job market before choosing what to study.',
    description:
      'Analyze real job postings, spot recurring expectations, reflect honestly on where you currently stand, and capture what you are taking forward into your gap analysis.',
    sections: [
      {
        id: 'ws1-market',
        title: 'Job Market Intelligence',
        instruction:
          'Review real job descriptions for roles that interest you. Record the exact requirements, tools, expectations, and recurring signals without guessing.',
        table: {
          key: 'market_roles',
          label: 'Target Roles Log',
          initialRows: 5,
          allowAddRemove: true,
          columns: [
            { key: 'role', label: 'Role Title', placeholder: 'e.g. Junior Frontend Engineer' },
            { key: 'company', label: 'Company / Sector', placeholder: 'Company or industry' },
            { key: 'skills', label: 'Core Skills Requested', placeholder: 'Exact skills listed' },
            { key: 'tools', label: 'Tools / Stack', placeholder: 'Languages, frameworks, tools' },
            { key: 'evidence', label: 'Proof / Portfolio Signals', placeholder: 'Projects or experience asked for' },
          ],
        },
        fields: [
          {
            key: 'market_sources',
            label: 'Where did you collect these observations?',
            placeholder: 'List job boards, engineering blogs, hiring managers, or conversations...',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws1-patterns',
        title: 'Pattern Spotting',
        instruction:
          'Synthesize what keeps showing up across multiple roles. Separate non-negotiable fundamentals from nice-to-have trends.',
        fields: [
          {
            key: 'recurring_skills',
            label: 'Which skills appeared in most postings?',
            placeholder: 'Record repeated technical and domain skills...',
            kind: 'textarea',
          },
          {
            key: 'non_negotiables',
            label: 'What expectations feel truly non-negotiable?',
            placeholder: 'Fundamentals, communication habits, or shipping proof...',
            kind: 'textarea',
          },
          {
            key: 'surprises',
            label: 'What surprised you about the real market?',
            placeholder: 'Gaps between classroom assumptions and hiring reality...',
            kind: 'textarea',
          },
          {
            key: 'ignoring_noise',
            label: 'What hype or noise can you safely ignore for now?',
            placeholder: 'Topics that rarely appear for your target level...',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws1-mirror',
        title: 'The Honest Mirror',
        instruction:
          'Assess yourself without exaggeration or harshness. Clarity only works when the starting point is honest.',
        fields: [
          {
            key: 'current_strengths',
            label: 'Where are you already genuinely capable?',
            placeholder: 'Skills you can demonstrate independently today...',
            kind: 'textarea',
          },
          {
            key: 'honest_weaknesses',
            label: 'Where do you rely heavily on tutorials, templates, or help?',
            placeholder: 'Be specific about fragile areas...',
            kind: 'textarea',
          },
          {
            key: 'current_evidence',
            label: 'What real proof of work do you have right now?',
            placeholder: 'Shipped projects, contributions, writing, or outcomes...',
            kind: 'textarea',
          },
          {
            key: 'biggest_blinder',
            label: 'What hard truth have you been avoiding?',
            placeholder: 'Habits, distractions, or missing fundamentals...',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws1-forward',
        title: "What You're Taking Forward",
        instruction:
          'Distill the exact focus areas and target role direction that will carry straight into Worksheet 2 — Find Your Gaps.',
        fields: [
          {
            key: 'target_direction',
            label: 'Target Role / Career Direction',
            placeholder: 'One concise statement of the direction you are testing...',
            kind: 'text',
          },
          {
            key: 'top_priorities',
            label: 'Key Skills & Signals to Test in Worksheet 2',
            placeholder: 'List the capabilities you need to evaluate against your current ability...',
            kind: 'textarea',
          },
          {
            key: 'next_commitment',
            label: 'One immediate shift in how you evaluate opportunities',
            placeholder: 'What changes starting this week?',
            kind: 'textarea',
          },
        ],
      },
    ],
  },
  {
    id: 'ws-2',
    number: 2,
    title: 'Find Your Gaps',
    subtitle: 'Separate real capability gaps from surface familiarity.',
    description:
      'Carry forward your findings from Worksheet 1, run each capability through the Gap Test, rank what matters most, and diagnose the true root cause behind every major gap.',
    sections: [
      {
        id: 'ws2-bring-forward',
        title: 'Bring Forward from Worksheet 1',
        instruction:
          'Summarize the target direction and market signals you identified in Worksheet 1 so every gap is grounded in real demand.',
        fields: [
          {
            key: 'w1_direction',
            label: 'Target Direction (from Worksheet 1)',
            placeholder: 'Paste or summarize your target direction...',
            kind: 'text',
          },
          {
            key: 'w1_required_capabilities',
            label: 'Essential Capabilities Required by the Market',
            placeholder: 'List the recurring skills, behaviors, and proof signals...',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws2-gap-test',
        title: 'The Gap Test',
        instruction:
          'Test every capability honestly: can you build or explain it from scratch, without copying a guide, under realistic constraints?',
        table: {
          key: 'gap_test_rows',
          label: 'Capability Gap Test',
          initialRows: 6,
          allowAddRemove: true,
          columns: [
            { key: 'skill', label: 'Skill / Capability', placeholder: 'Capability being tested' },
            {
              key: 'can_build_solo',
              label: 'Can Do Solo?',
              kind: 'select',
              options: ['', 'Yes', 'Partially', 'No'],
            },
            {
              key: 'has_proof',
              label: 'Public Proof?',
              kind: 'select',
              options: ['', 'Yes', 'Draft', 'None'],
            },
            { key: 'gap_note', label: 'Specific Gap Observed', placeholder: 'Where exactly do you get stuck?' },
          ],
        },
      },
      {
        id: 'ws2-rank',
        title: 'Rank Your Gaps',
        instruction:
          'Not every gap deserves attention right now. Rank your gaps by real-world impact, urgency for your target role, and realistic time to build proof.',
        table: {
          key: 'ranked_gaps',
          label: 'Prioritized Gap Ranking',
          initialRows: 5,
          allowAddRemove: true,
          columns: [
            { key: 'rank', label: 'Priority Rank', placeholder: '1, 2, 3...' },
            { key: 'gap', label: 'Gap Name', placeholder: 'Name the gap clearly' },
            {
              key: 'impact',
              label: 'Market Impact',
              kind: 'select',
              options: ['', 'High', 'Medium', 'Low'],
            },
            {
              key: 'urgency',
              label: 'Urgency',
              kind: 'select',
              options: ['', 'Immediate', 'Next 90 Days', 'Later'],
            },
            { key: 'reason', label: 'Why This Rank?', placeholder: 'Evidence behind priority' },
          ],
        },
      },
      {
        id: 'ws2-root-cause',
        title: 'The Root Cause',
        instruction:
          'Identify why each top gap exists — missing knowledge, lack of deliberate practice, avoidance, weak feedback loops, or poor time structure.',
        fields: [
          {
            key: 'root_cause_1',
            label: 'Top Gap #1 — Root Cause & Evidence',
            placeholder: 'What actually prevented mastery so far?',
            kind: 'textarea',
          },
          {
            key: 'root_cause_2',
            label: 'Top Gap #2 — Root Cause & Evidence',
            placeholder: 'What actually prevented mastery so far?',
            kind: 'textarea',
          },
          {
            key: 'root_cause_3',
            label: 'Top Gap #3 — Root Cause & Evidence',
            placeholder: 'What actually prevented mastery so far?',
            kind: 'textarea',
          },
          {
            key: 'pattern_across_causes',
            label: 'Recurring Pattern Across Your Root Causes',
            placeholder: 'What underlying habit or constraint links these gaps?',
            kind: 'textarea',
          },
        ],
      },
    ],
  },
  {
    id: 'ws-3',
    number: 3,
    title: 'The 90-Day Proof Plan',
    subtitle: 'Turn prioritized gaps into observable proof within 90 days.',
    description:
      'Bring forward your ranked gaps, define unmistakable proof for each one, map your 90-day execution calendar, and sign your Anti-Tutorial Commitment.',
    sections: [
      {
        id: 'ws3-bring-forward',
        title: 'Bring Forward from Worksheet 2',
        instruction:
          'Anchor your next 90 days around the highest-leverage gaps identified in Worksheet 2. Add additional gap tracks as needed.',
        table: {
          key: 'selected_gaps',
          label: 'Selected Priority Gaps & Subtopics',
          initialRows: 3,
          allowAddRemove: true,
          columns: [
            { key: 'gap_name', label: 'Gap Track', placeholder: 'Priority gap from Worksheet 2' },
            { key: 'subtopics', label: 'Key Subtopics', placeholder: 'Specific subtopics to master' },
            { key: 'root_cause', label: 'Root Cause to Address', placeholder: 'What must change?' },
          ],
        },
      },
      {
        id: 'ws3-proof',
        title: 'Define the Proof for Each Gap',
        instruction:
          'Define concrete artifacts that prove capability — not hours watched or courses completed. Add extra gap sections whenever needed.',
        table: {
          key: 'gap_proofs',
          label: 'Proof Definitions',
          initialRows: 4,
          allowAddRemove: true,
          columns: [
            { key: 'gap', label: 'Gap / Subtopic', placeholder: 'Which gap this proves' },
            { key: 'artifact', label: 'Proof Artifact', placeholder: 'App, repo, case study, demo, write-up' },
            { key: 'success_criteria', label: 'Done Criteria', placeholder: 'How someone else can verify it' },
            { key: 'feedback_source', label: 'Feedback Source', placeholder: 'User, mentor, reviewer, benchmark' },
          ],
        },
      },
      {
        id: 'ws3-calendar',
        title: 'The 90-Day Calendar',
        instruction:
          'Break the 90 days into focused sprints. Define exact deliverables and milestones for Days 1–30, Days 31–60, and Days 61–90, or add custom sub-phases.',
        table: {
          key: 'ninety_day_calendar',
          label: '90-Day Execution Schedule',
          initialRows: 6,
          allowAddRemove: true,
          fixedFirstColValues: [
            'Days 1–15',
            'Days 16–30',
            'Days 31–45',
            'Days 46–60',
            'Days 61–75',
            'Days 76–90',
          ],
          columns: [
            { key: 'window', label: 'Phase / Window', placeholder: 'e.g. Days 1–15' },
            { key: 'focus_gap', label: 'Primary Gap Focus', placeholder: 'Which gap/subtopic?' },
            { key: 'build_output', label: 'Tangible Build Output', placeholder: 'Exact deliverable shipped' },
            {
              key: 'status',
              label: 'Status',
              kind: 'select',
              options: ['', 'Not Started', 'In Progress', 'Completed'],
            },
          ],
        },
      },
      {
        id: 'ws3-anti-tutorial',
        title: 'The Anti-Tutorial Commitment',
        instruction:
          'Commit to learning only what unlocks your next build step. Set clear boundaries against passive tutorial loops.',
        fields: [
          {
            key: 'build_to_learn_ratio',
            label: 'Target Building-to-Learning Ratio',
            placeholder: 'e.g. 70% building / 30% targeted learning',
            kind: 'text',
          },
          {
            key: 'stop_doing',
            label: 'Passive Habits I Will Stop for the Next 90 Days',
            placeholder: 'Endless playlists, unapplied courses, bookmark hoarding...',
            kind: 'textarea',
          },
          {
            key: 'struggle_rule',
            label: 'My Rule Before Looking Up an Answer',
            placeholder: 'How long will you debug or attempt independently first?',
            kind: 'textarea',
          },
          {
            key: 'commitment_statement',
            label: 'Signed Anti-Tutorial Commitment',
            placeholder: 'Write your personal commitment in plain language...',
            kind: 'textarea',
          },
          {
            key: 'commitment_date',
            label: 'Commitment Start Date',
            placeholder: 'YYYY-MM-DD',
            kind: 'date',
          },
        ],
      },
    ],
  },
  {
    id: 'ws-4',
    number: 4,
    title: 'Your Unfair Combination',
    subtitle: 'Build a distinct intersection of skills that is hard to replicate.',
    description:
      'Inventory what you already have, rate each skill honestly across Beginner, Intermediate, and Advanced levels, discover your unique combination, and plan one 90-day skill add.',
    sections: [
      {
        id: 'ws4-inventory',
        title: 'What You Already Have',
        instruction:
          'List technical abilities, domain knowledge, communication strengths, personal interests, and lived experiences you already possess.',
        fields: [
          {
            key: 'technical_skills',
            label: 'Technical & Craft Skills',
            placeholder: 'Tools, languages, frameworks, methods...',
            kind: 'textarea',
          },
          {
            key: 'domain_experience',
            label: 'Domain Context & Lived Experience',
            placeholder: 'Industries, hobbies, communities, academic background...',
            kind: 'textarea',
          },
          {
            key: 'human_strengths',
            label: 'Communication, Thinking & Collaboration Strengths',
            placeholder: 'Writing, teaching, systems thinking, empathy, research...',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws4-rate',
        title: 'Rate Each Skill',
        instruction:
          'Rate every relevant skill honestly as Beginner, Intermediate, or Advanced, and note whether you hold real proof.',
        table: {
          key: 'skill_ratings',
          label: 'Skill Rating Matrix',
          initialRows: 6,
          allowAddRemove: true,
          columns: [
            { key: 'skill', label: 'Skill', placeholder: 'Skill name' },
            { key: 'category', label: 'Category', placeholder: 'Technical / Domain / Craft / Soft' },
            {
              key: 'rating',
              label: 'Current Level',
              kind: 'select',
              options: ['', 'Beginner', 'Intermediate', 'Advanced'],
            },
            { key: 'proof', label: 'Evidence / Proof', placeholder: 'Project, outcome, or link' },
          ],
        },
      },
      {
        id: 'ws4-combination',
        title: 'Find Your Unique Combination',
        instruction:
          'Combine 2–3 complementary strengths where the overlap creates disproportionate value and clarity.',
        fields: [
          {
            key: 'pillar_1',
            label: 'Pillar 1 (Core Craft)',
            placeholder: 'Your primary execution capability...',
            kind: 'text',
          },
          {
            key: 'pillar_2',
            label: 'Pillar 2 (Domain / Lens)',
            placeholder: 'The field, problem space, or perspective you understand deeply...',
            kind: 'text',
          },
          {
            key: 'pillar_3',
            label: 'Pillar 3 (Multiplier)',
            placeholder: 'Writing, design sense, data fluency, teaching, distribution...',
            kind: 'text',
          },
          {
            key: 'positioning_statement',
            label: 'Your Unique Combination Statement',
            placeholder: 'Explain what this combination lets you build better than most...',
            kind: 'textarea',
          },
          {
            key: 'who_needs_this',
            label: 'Who specifically benefits most from this combination?',
            placeholder: 'Teams, startups, creators, researchers, industries...',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws4-skill-add',
        title: 'The 90-Day Skill Add',
        instruction:
          'Pick one high-leverage skill that strengthens your combination dramatically over the next 90 days.',
        fields: [
          {
            key: 'new_skill',
            label: 'Skill to Add in the Next 90 Days',
            placeholder: 'One focused capability...',
            kind: 'text',
          },
          {
            key: 'why_multiplier',
            label: 'Why does this skill multiply the ones you already have?',
            placeholder: 'Describe the compounding effect...',
            kind: 'textarea',
          },
          {
            key: 'target_level',
            label: 'Target Level After 90 Days',
            placeholder: 'Choose level',
            kind: 'select',
            options: ['', 'Beginner', 'Intermediate', 'Advanced'],
          },
          {
            key: 'validation_project',
            label: 'Concrete Project to Prove This New Skill',
            placeholder: 'How will you demonstrate it publicly?',
            kind: 'textarea',
          },
        ],
      },
    ],
  },
  {
    id: 'ws-5',
    number: 5,
    title: '12 Months of Building',
    subtitle: 'Commit to twelve monthly ships that compound into undeniable proof.',
    description:
      'Consolidate Worksheets 1–4 into a 12-month shipping calendar with editable project rows, define your public sharing commitment, and prepare your year-end review.',
    sections: [
      {
        id: 'ws5-bring-forward',
        title: 'Bring Everything Forward',
        instruction:
          'Connect your market research, priority gaps, 90-day proof plan, and unique combination before mapping the full year.',
        fields: [
          {
            key: 'north_star',
            label: '12-Month Direction & North Star',
            placeholder: 'Where should this body of work point a year from now?',
            kind: 'textarea',
          },
          {
            key: 'core_themes',
            label: 'Recurring Project Themes & Skills to Demonstrate',
            placeholder: 'What capabilities should your portfolio prove unmistakably?',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws5-calendar',
        title: 'The 12-Month Shipping Calendar',
        instruction:
          'Define one shippable project per month. Keep scope realistic so every month ends with a live artifact, repository, or case study.',
        table: {
          key: 'twelve_month_projects',
          label: '12 Monthly Projects',
          initialRows: 12,
          allowAddRemove: true,
          fixedFirstColValues: [
            'Month 1',
            'Month 2',
            'Month 3',
            'Month 4',
            'Month 5',
            'Month 6',
            'Month 7',
            'Month 8',
            'Month 9',
            'Month 10',
            'Month 11',
            'Month 12',
          ],
          columns: [
            { key: 'month', label: 'Month', placeholder: 'Month #' },
            { key: 'project_title', label: 'Project Title', placeholder: 'Name of project' },
            { key: 'problem', label: 'Problem Solved', placeholder: 'Clear user problem' },
            { key: 'skills', label: 'Skills Demonstrated', placeholder: 'Proof goals' },
            {
              key: 'status',
              label: 'Status',
              kind: 'select',
              options: ['', 'Not Started', 'Planning', 'In Progress', 'Testing', 'Shipped', 'Delayed'],
            },
          ],
        },
      },
      {
        id: 'ws5-sharing',
        title: 'Sharing Commitment',
        instruction:
          'Great work compounds when others can discover and evaluate it. Define how and where you will share what you build.',
        fields: [
          {
            key: 'platforms',
            label: 'Primary Sharing Channels',
            placeholder: 'LinkedIn, GitHub, Instagram, Twitter / X, personal site...',
            kind: 'text',
          },
          {
            key: 'cadence',
            label: 'Publishing Cadence',
            placeholder: 'e.g. 1 build log per week, 1 full write-up per shipped project',
            kind: 'text',
          },
          {
            key: 'what_to_share',
            label: 'What Will You Share From Every Project?',
            placeholder: 'Problem framing, key trade-offs, live demo, lessons learned...',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws5-review',
        title: '12-Month Review',
        instruction:
          'Return to this section as the year unfolds and completes to measure actual output against original intent.',
        fields: [
          {
            key: 'projects_shipped_count',
            label: 'Total Projects Shipped',
            placeholder: 'Enter actual count...',
            kind: 'text',
          },
          {
            key: 'biggest_growth',
            label: 'Biggest Capability Shift Over the Year',
            placeholder: 'What can you build now that felt impossible 12 months ago?',
            kind: 'textarea',
          },
          {
            key: 'opportunities_created',
            label: 'Conversations, Interviews, Users, or Opportunities Created',
            placeholder: 'Document tangible outcomes...',
            kind: 'textarea',
          },
          {
            key: 'next_year_direction',
            label: 'What Changes for Year Two?',
            placeholder: 'How do you raise the bar next?',
            kind: 'textarea',
          },
        ],
      },
    ],
  },
  {
    id: 'ws-6',
    number: 6,
    title: 'Design Your Week',
    subtitle: 'Protect deep work and recovery inside a sustainable weekly rhythm.',
    description:
      'Audit your current reality, design an ideal Monday–Sunday schedule, lock three non-negotiables, define your decision filter, and run a 1-week test.',
    sections: [
      {
        id: 'ws6-reality',
        title: 'Your Current Reality',
        instruction:
          'Map existing obligations, energy peaks, and common time leaks before sketching your ideal week.',
        fields: [
          {
            key: 'fixed_commitments',
            label: 'Fixed Weekly Commitments (Work, Classes, Family, Health)',
            placeholder: 'List hours and days that cannot move...',
            kind: 'textarea',
          },
          {
            key: 'peak_energy_windows',
            label: 'Peak Focus & Energy Windows',
            placeholder: 'When do you think sharpest?',
            kind: 'textarea',
          },
          {
            key: 'time_leaks',
            label: 'Biggest Recurring Time Leaks & Distractions',
            placeholder: 'Where do unscheduled hours disappear?',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws6-ideal-week',
        title: 'Design Your Ideal Week',
        instruction:
          'Assign intentional time blocks across Monday to Sunday covering Deep Work, Learning, Sharing, and Recovery.',
        table: {
          key: 'ideal_week_schedule',
          label: 'Monday – Sunday Ideal Schedule',
          initialRows: 7,
          allowAddRemove: false,
          fixedFirstColValues: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ],
          columns: [
            { key: 'day', label: 'Day' },
            { key: 'deep_work', label: 'Deep Work', placeholder: 'Time & focus' },
            { key: 'learning', label: 'Learning', placeholder: 'Time & topic' },
            { key: 'sharing', label: 'Sharing', placeholder: 'Post / log' },
            { key: 'recovery', label: 'Recovery', placeholder: 'Rest / movement' },
          ],
        },
      },
      {
        id: 'ws6-non-negotiables',
        title: 'The 3 Non-Negotiables',
        instruction:
          'Choose the three weekly commitments you will protect even when the week becomes unpredictable.',
        fields: [
          {
            key: 'nn_1',
            label: 'Non-Negotiable #1',
            placeholder: 'Exact action, duration, and frequency...',
            kind: 'text',
          },
          {
            key: 'nn_2',
            label: 'Non-Negotiable #2',
            placeholder: 'Exact action, duration, and frequency...',
            kind: 'text',
          },
          {
            key: 'nn_3',
            label: 'Non-Negotiable #3',
            placeholder: 'Exact action, duration, and frequency...',
            kind: 'text',
          },
        ],
      },
      {
        id: 'ws6-filter',
        title: 'Your Decision Filter',
        instruction:
          'Write clear yes/no rules so new requests, tutorials, and side ideas do not quietly derail your priorities.',
        fields: [
          {
            key: 'say_yes_when',
            label: 'I Say YES When…',
            placeholder: 'Criteria an opportunity or task must meet...',
            kind: 'textarea',
          },
          {
            key: 'say_no_when',
            label: 'I Say NO (or Not Now) When…',
            placeholder: 'Signals that protect your focus...',
            kind: 'textarea',
          },
          {
            key: 'default_response',
            label: 'My Default Pause / Polite Decline Rule',
            placeholder: 'How will you respond without guilt?',
            kind: 'textarea',
          },
        ],
      },
      {
        id: 'ws6-test',
        title: 'The 1-Week Test',
        instruction:
          'Treat your designed week as a real experiment. Record what actually held up, what broke, and what you will adjust.',
        fields: [
          {
            key: 'test_week_dates',
            label: 'Test Week Dates',
            placeholder: 'e.g. Week starting YYYY-MM-DD',
            kind: 'text',
          },
          {
            key: 'what_held_up',
            label: 'What Held Up Well?',
            placeholder: 'Blocks that worked smoothly...',
            kind: 'textarea',
          },
          {
            key: 'what_broke',
            label: 'What Broke or Felt Unrealistic?',
            placeholder: 'Friction points or over-ambitious estimates...',
            kind: 'textarea',
          },
          {
            key: 'adjustments',
            label: 'Concrete Adjustments for Next Week',
            placeholder: 'How will you tighten the schedule?',
            kind: 'textarea',
          },
        ],
      },
    ],
  },
];

export function createEmptyWorksheetData(def: WorksheetDefinition): Record<string, any> {
  const data: Record<string, any> = {};
  for (const section of def.sections) {
    if (section.fields) {
      for (const field of section.fields) {
        data[field.key] = field.kind === 'checkbox' ? false : '';
      }
    }
    if (section.table) {
      const rows: Record<string, string>[] = [];
      for (let i = 0; i < section.table.initialRows; i++) {
        const row: Record<string, string> = {};
        section.table.columns.forEach((col, cIdx) => {
          if (cIdx === 0 && section.table?.fixedFirstColValues?.[i] !== undefined) {
            row[col.key] = section.table.fixedFirstColValues[i];
          } else {
            row[col.key] = '';
          }
        });
        rows.push(row);
      }
      data[section.table.key] = rows;
    }
  }
  return data;
}

export function calculateSectionProgress(section: WorksheetSection, data: Record<string, any>): number {
  let total = 0;
  let filled = 0;

  if (section.fields) {
    for (const field of section.fields) {
      total += 1;
      const val = data[field.key];
      if (typeof val === 'string' && val.trim().length > 0) filled += 1;
      else if (val === true) filled += 1;
    }
  }

  if (section.table) {
    const rows: Record<string, string>[] = Array.isArray(data[section.table.key])
      ? data[section.table.key]
      : [];
    const fixedFirst = Boolean(section.table.fixedFirstColValues?.length);
    const editableCols = section.table.columns.slice(fixedFirst ? 1 : 0);

    // Count progress across rows with content in editable columns
    const targetRows = Math.max(rows.length, section.table.initialRows > 0 ? 1 : 0);
    if (fixedFirst && section.table.initialRows === 7) {
      // Weekly grid: check each day has at least one filled block
      total += targetRows;
      rows.forEach((r) => {
        if (editableCols.some((c) => (r[c.key] || '').trim().length > 0)) filled += 1;
      });
    } else if (section.table.key === 'twelve_month_projects') {
      // 12 months: each month counts when project_title is entered
      total += Math.max(rows.length, 12);
      rows.forEach((r) => {
        if ((r.project_title || '').trim().length > 0) filled += 1;
      });
    } else {
      const requiredRows = Math.min(3, Math.max(1, rows.length));
      total += requiredRows;
      let filledRows = 0;
      rows.forEach((r) => {
        if (editableCols.some((c) => (r[c.key] || '').trim().length > 0)) {
          filledRows += 1;
        }
      });
      filled += Math.min(requiredRows, filledRows);
    }
  }

  if (total === 0) return 0;
  return Math.min(100, Math.round((filled / total) * 100));
}

export function calculateWorksheetProgress(def: WorksheetDefinition, data: Record<string, any>): number {
  if (!def.sections.length) return 0;
  const sum = def.sections.reduce((acc, s) => acc + calculateSectionProgress(s, data), 0);
  return Math.round(sum / def.sections.length);
}

export function getFirstIncompleteSectionId(def: WorksheetDefinition, data: Record<string, any>): string {
  const incomplete = def.sections.find((s) => calculateSectionProgress(s, data) < 100);
  return incomplete?.id || def.sections[0]?.id || '';
}

export function getWorksheetById(id: string): WorksheetDefinition | undefined {
  return WORKSHEET_DEFINITIONS.find((w) => w.id === id);
}
