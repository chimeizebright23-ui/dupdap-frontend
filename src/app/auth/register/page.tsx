'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from '@/lib/toast';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { COUNTRIES } from '@/lib/countries';
import { getErrorMessage } from '@/lib/errors';
import { isAuthResponse } from '@/lib/types';

const PASSWORD_REQUIREMENTS = [
  {
    key: 'length',
    label: 'At least 8 characters',
    test: (v: string) => v.length >= 8,
  },
  {
    key: 'uppercase',
    label: 'One uppercase letter',
    test: (v: string) => /[A-Z]/.test(v),
  },
  {
    key: 'lowercase',
    label: 'One lowercase letter',
    test: (v: string) => /[a-z]/.test(v),
  },
  { key: 'number', label: 'One number', test: (v: string) => /[0-9]/.test(v) },
  {
    key: 'special',
    label: 'One special character',
    test: (v: string) => /[^A-Za-z0-9]/.test(v),
  },
];

const registerSchema = z
  .object({
    businessName: z.string().min(1, 'Business name is required'),
    email: z
      .string()
      .min(1, 'Email is required')
      .email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'One uppercase letter')
      .regex(/[a-z]/, 'One lowercase letter')
      .regex(/[0-9]/, 'One number')
      .regex(/[^A-Za-z0-9]/, 'One special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    country: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

const FIELD_ORDER: (keyof RegisterFormValues)[] = [
  'businessName',
  'email',
  'password',
  'confirmPassword',
];

export default function RegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const formRef = useRef<HTMLFormElement>(null);
  const [oauthLoading, setOauthLoading] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      businessName: '',
      email: '',
      password: '',
      confirmPassword: '',
      country: '',
    },
  });

  const password = watch('password') ?? '';
  const confirmPassword = watch('confirmPassword') ?? '';

  const checks = PASSWORD_REQUIREMENTS.reduce<Record<string, boolean>>(
    (acc, req) => {
      acc[req.key] = req.test(password);
      return acc;
    },
    {}
  );
  const metCount = PASSWORD_REQUIREMENTS.filter(
    (req) => checks[req.key]
  ).length;
  const passwordValid =
    checks['length'] &&
    checks.uppercase &&
    checks.lowercase &&
    checks.number &&
    checks.special;

  const passwordsMatch = password === confirmPassword;

  const focusFirstError = () => {
    const form = formRef.current;
    if (!form) return;
    const firstInvalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstInvalid.focus();
    }
  };

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const response = await authApi.register({
        email: values.email,
        password: values.password,
        businessName: values.businessName,
        country: values.country ?? '',
      });
      if (!isAuthResponse(response.data)) {
        throw new Error('Unexpected response from server');
      }
      setAuth(response.data.merchant);
      router.push('/dashboard');
    } catch (err) {
      // Surface the failure both inline (persistent banner) and as a toast so
      // it is announced immediately without losing context on scroll (#408).
      const message = getErrorMessage(err) ?? 'Registration failed';
      setFieldError('root', { type: 'server', message });
      toast.error(message);
    }
  };

  const onGoogleSignIn = async () => {
    setOauthLoading(true);
    try {
      const response = await authApi.oauthGoogle();
      if (!isAuthResponse(response.data)) {
        throw new Error('Unexpected response from server');
      }
      setAuth(response.data.merchant);
      router.push('/dashboard');
    } catch (err) {
      const message = getErrorMessage(err) ?? 'Google sign-in failed';
      setFieldError('root', { type: 'server', message });
      toast.error(message);
    } finally {
      setOauthLoading(false);
    }
  };

  const onInvalid = () => {
    focusFirstError();
  };

  const loading = isSubmitting || oauthLoading;

  const errorMessages = FIELD_ORDER.map((field) => errors[field]?.message).filter(
    (message): message is string => typeof message === 'string' && message.length > 0
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Start accepting Stellar payments in minutes
          </p>
        </div>

        <button
          type="button"
          onClick={onGoogleSignIn}
          disabled={loading}
          data-testid="google-oauth-button"
          className="w-full flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
        >
          Continue with Google
        </button>

        <div className="my-6 flex items-center">
          <div className="flex-1 border-t border-gray-200" />
          <span className="px-3 text-xs uppercase text-gray-400">or</span>
          <div className="flex-1 border-t border-gray-200" />
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          className="space-y-4"
          aria-busy={loading}
          noValidate
        >
          {/* Visually-hidden live region announces submit outcomes to screen readers (#158) */}
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {loading ? 'Creating account, please wait…' : ''}
          </p>

          {/* Error summary announced to screen readers on failed submission (#821) */}
          <div
            data-testid="register-form-error-summary"
            aria-live="polite"
            aria-atomic="true"
            className={errorMessages.length > 0 ? 'bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700' : 'sr-only'}
          >
            {errorMessages.length > 0 && (
              <>
                <p className="font-medium">
                  Please fix the following {errorMessages.length === 1 ? 'error' : 'errors'}:
                </p>
                <ul className="mt-1 list-disc list-inside">
                  {errorMessages.map((message, index) => (
                    <li key={index}>{message}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {errors.root?.message && (
            <div
              data-testid="register-form-error"
              role="alert"
              className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700"
            >
              {errors.root.message}
            </div>
          )}

          <fieldset disabled={loading} className="space-y-4">
            <div>
              <label
                htmlFor="businessName"
                className="block text-sm font-medium text-gray-700"
              >
                Business name
              </label>
              <input
                id="businessName"
                type="text"
                {...register('businessName')}
                aria-invalid={!!errors.businessName}
                aria-describedby={
                  errors.businessName ? 'businessName-error' : undefined
                }
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
              {errors.businessName && (
                <p
                  id="businessName-error"
                  role="alert"
                  className="text-xs text-red-500 mt-1"
                >
                  {errors.businessName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className="mt-1 block w-full rounded-

/* … truncated 4724 chars — edit only what you need near the top … */
