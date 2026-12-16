import { z } from 'zod';
import type {
  AccountDeletionPreview,
  NamedOrganization,
} from '../organizations/organizations.service.js';

const namedOrganizationSchema = z.object({ id: z.uuid(), name: z.string() });

// The body of `GET /users/me/deletion`, and the OpenAPI component
// `AccountDeletionPreviewResponse`; the type the mapper returns comes from it.
export const accountDeletionPreviewResponseSchema = z
  .object({
    blockingOrganizations: z
      .array(namedOrganizationSchema)
      .describe(
        'The organizations the account is the only owner of, with other members: while there is one, the account cannot be deleted.',
      ),
    organizationsToDelete: z
      .array(namedOrganizationSchema)
      .describe(
        'The organizations the account is the only member of: they are deleted with it, with their tasks.',
      ),
  })
  .meta({
    id: 'AccountDeletionPreviewResponse',
    example: {
      blockingOrganizations: [
        { id: '0198c0de-0000-7000-8000-000000000010', name: 'Acme' },
      ],
      organizationsToDelete: [
        { id: '0198c0de-0000-7000-8000-000000000020', name: 'Solo' },
      ],
    },
  });
export type AccountDeletionPreviewResponse = z.infer<
  typeof accountDeletionPreviewResponseSchema
>;

const toNamedOrganization = ({ id, name }: NamedOrganization) => ({
  id,
  name,
});

// Named fields, so a field added to the preview stays out of the response
// until it is listed here.
export function toAccountDeletionPreviewResponse(
  preview: AccountDeletionPreview,
): AccountDeletionPreviewResponse {
  return {
    blockingOrganizations: preview.blocking.map(toNamedOrganization),
    organizationsToDelete: preview.toDelete.map(toNamedOrganization),
  };
}
