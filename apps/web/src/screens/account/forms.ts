import { z } from 'zod';

/** Form schemas of the adult screens; their messages are keys of `account:errors.*` (formBindings translates them). */
export const emailField = z.string().trim().min(1, 'errors.required').max(254, 'errors.email').pipe(z.email('errors.email'));
export const passwordField = z.string().min(1, 'errors.required').min(10, 'errors.passwordShort').max(128, 'errors.passwordLong');
export const nameField = z.string().trim().min(1, 'errors.required').max(60, 'errors.nameLong');

export const signInForm = z.object({ email: emailField, password: z.string().min(1, 'errors.required') });
export const createForm = z.object({
  name: nameField, email: emailField, password: passwordField,
  terms: z.literal(true, 'errors.accept'), privacy: z.literal(true, 'errors.accept'),
});
export const emailForm = z.object({ email: emailField });
export const newPasswordForm = z.object({ password: passwordField });
export const codeForm = z.object({ code: z.string().trim().regex(/^\d{6}$/, 'errors.code') });
export const nameForm = z.object({ name: nameField });
export const passwordConfirmForm = z.object({ password: z.string().min(1, 'errors.required') });
