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
/** A class name (doc 10 §7.1): the server's rule (`className` in @poiana/shared), with this screen's messages. */
export const classNameField = z.string().trim().min(1, 'errors.required').max(30, 'errors.classNameLong')
  // eslint-disable-next-line no-control-regex -- control characters are exactly what the rule refuses
  .regex(/^[^<>{}\u0000-\u001f]*$/u, 'errors.classNameChars');
export const classForm = z.object({ name: classNameField });

/** A board's code (doc 13 Phase 16): read off a board, so spaces and lower case are forgiven. */
export const pairForm = z.object({
  code: z.string().transform((s) => s.replace(/[\s-]/g, '').toUpperCase()).pipe(z.string().regex(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/, 'errors.pairCode')),
  name: z.string().trim().min(1, 'errors.required').max(40, 'errors.deviceNameLong')
    // eslint-disable-next-line no-control-regex -- control characters are exactly what the rule refuses
    .regex(/^[^<>{}\u0000-\u001f]*$/u, 'errors.classNameChars'),
});

/** A school's name (`orgName` in @poiana/shared). */
export const schoolForm = z.object({
  name: z.string().trim().min(2, 'errors.schoolNameShort').max(80, 'errors.schoolNameLong')
    // eslint-disable-next-line no-control-regex -- control characters are exactly what the rule refuses
    .regex(/^[^<>{}\u0000-\u001f]*$/u, 'errors.classNameChars'),
});
