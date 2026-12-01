/**
 * Base of every error a service throws for a broken business expectation.
 * Services stay unaware of HTTP: each feature extends one of the categories
 * below in its `<feature>.errors.ts`, and the problem details filter maps the
 * category to a status. `code` identifies the problem (`/problems/<code>`).
 */
export abstract class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** The resource does not exist, or the caller may not know that it does. */
export abstract class NotFoundError extends DomainError {}

/** The operation collides with the current state (e.g. a unique value taken). */
export abstract class ConflictError extends DomainError {}

/** The caller is known but may not perform the operation. */
export abstract class ForbiddenError extends DomainError {}

/** The request is well formed but breaks a business rule. */
export abstract class BusinessRuleError extends DomainError {}
