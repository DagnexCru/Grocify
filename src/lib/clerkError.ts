/** Extracts a readable error message from Clerk SDK error objects. */
export function getClerkErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    if ('errors' in err && Array.isArray(err.errors) && err.errors.length > 0) {
      const first = err.errors[0] as { longMessage?: string; message?: string };
      return first.longMessage || first.message || 'Something went wrong.';
    }
    if ('longMessage' in err && typeof err.longMessage === 'string') {
      return err.longMessage;
    }
    if ('message' in err && typeof err.message === 'string') {
      return err.message;
    }
  }
  return 'Something went wrong. Please try again.';
}
