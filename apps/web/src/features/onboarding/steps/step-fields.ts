import type { FieldMessages, FormState } from '@/lib/form/form-state';
import type { GettingStartedStep } from '@/lib/navigation';

// The fields, limits and messages of the three steps. Renaming, inviting
// and creating a task have the rules and the texts of the forms of
// `organizations` and `tasks`, which this feature may not import: they are
// copied here, and `step-fields.spec.ts` checks the copies stay the same.
// The browser imports this file: no Zod, and nothing of the server.

/** The title of each step, in the trail and over its form. */
export const STEP_TITLES = {
  organization: 'Organização',
  invitations: 'Convites',
  task: 'Primeira tarefa',
} satisfies Record<GettingStartedStep, string>;

/** What the action of a step gives back to its form: only a refusal. */
export type StepState<Field extends string, Values> = FormState<
  Field,
  Values
> & {
  /** The email of the account is not verified: the alert links to it. */
  unverified?: boolean;
};

// ── Organização ────────────────────────────────────────────────────────────

export const ORGANIZATION_STEP_FIELDS = ['name'] as const;
export type OrganizationStepField = (typeof ORGANIZATION_STEP_FIELDS)[number];

export const ORGANIZATION_STEP_LABELS = {
  name: 'Nome da organização',
} satisfies Record<OrganizationStepField, string>;

/** The limit of the API, as `organizations/organization-name.ts`. */
export const ORGANIZATION_STEP_LIMITS = {
  name: { maxLength: 100 },
} satisfies Record<OrganizationStepField, { maxLength: number }>;

/** The ones of `NAME_MESSAGES`, of `organizations/organization-name.ts`. */
export const ORGANIZATION_STEP_MESSAGES = {
  name: {
    missing: 'Informe o nome da organização',
    invalid: 'Use um nome de 1 a 100 caracteres',
  },
} satisfies Record<OrganizationStepField, FieldMessages>;

export type OrganizationStepState = StepState<
  OrganizationStepField,
  { name: string }
>;

// ── Convites ───────────────────────────────────────────────────────────────

export const INVITATIONS_STEP_FIELDS = ['emails'] as const;
export type InvitationsStepField = (typeof INVITATIONS_STEP_FIELDS)[number];

export const INVITATIONS_STEP_LABELS = {
  emails: 'Emails',
} satisfies Record<InvitationsStepField, string>;

/** How many emails one sending invites, at most. */
export const MAX_INVITATIONS = 10;

/**
 * The limit of the API for each email, as
 * `organizations/invite/invite-form-state.ts`.
 */
export const EMAIL_MAX_LENGTH = 254;

export const INVITATIONS_STEP_MESSAGES = {
  emails: { missing: 'Informe ao menos um email' },
} satisfies Record<InvitationsStepField, FieldMessages>;

export const TOO_MANY_EMAILS = `Convide até ${MAX_INVITATIONS} pessoas de cada vez`;

/** What the field tells of the emails that are not emails. */
export const invalidEmailsMessage = (emails: readonly string[]) =>
  `Confira os emails: ${emails.join(', ')}`;

/** What the field tells of the emails the API refused to invite. */
export const notInvitedMessage = (emails: readonly string[]) =>
  `Não foi possível convidar: ${emails.join(', ')}`;

/** The roles the owner invites as, in the order of the list. */
export const INVITATION_ROLES = ['admin', 'member'] as const;
export type InvitationRole = (typeof INVITATION_ROLES)[number];

/** The labels of the roles, as the dialog Convidar shows them. */
export const INVITATION_ROLE_LABELS = {
  admin: 'Administrador',
  member: 'Membro',
} satisfies Record<InvitationRole, string>;

export type InvitationsStepState = StepState<
  InvitationsStepField,
  { emails: string; role: InvitationRole }
> & {
  /**
   * The emails the API refused to invite, under the field, with why in the
   * alert: in `formError`, not as an error of the field the browser checks.
   */
  notInvited?: string;
};

// ── Primeira tarefa ────────────────────────────────────────────────────────

export const TASK_STEP_FIELDS = ['title'] as const;
export type TaskStepField = (typeof TASK_STEP_FIELDS)[number];

export const TASK_STEP_LABELS = {
  title: 'Título',
} satisfies Record<TaskStepField, string>;

/** The limit of the API, as `tasks/task-fields.ts`. */
export const TASK_STEP_LIMITS = {
  title: { maxLength: 200 },
} satisfies Record<TaskStepField, { maxLength: number }>;

/** The ones of the title in `TASK_MESSAGES`, of `tasks/task-fields.ts`. */
export const TASK_STEP_MESSAGES = {
  title: {
    missing: 'Informe o título da tarefa',
    invalid: 'Use um título de 1 a 200 caracteres',
  },
} satisfies Record<TaskStepField, FieldMessages>;

export type TaskStepState = StepState<TaskStepField, { title: string }>;

// ── The refusals of the API ────────────────────────────────────────────────

/** The ones of `ORGANIZATION_PROBLEMS` the rename and the invitations meet. */
export const ORGANIZATION_STEP_PROBLEMS = {
  email_unverified: 'Confirme seu email para mudar a organização.',
  forbidden: 'Você não tem mais permissão para isso.',
  organization_not_found: 'Organização não encontrada',
  already_member: 'Este email já é de um membro da organização',
  email_delivery_failed: 'Não foi possível enviar o convite. Tente de novo.',
};

/** The ones of `TASK_PROBLEMS` the creation of a task with a title meets. */
export const TASK_STEP_PROBLEMS = {
  task_title_taken: 'Já existe uma tarefa com este título na organização',
  email_unverified: 'Confirme seu email para mudar as tarefas.',
};
