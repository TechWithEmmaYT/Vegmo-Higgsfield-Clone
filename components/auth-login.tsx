"use client";

import Image from "next/image";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { GoogleIcon } from "@/components/ui/twe-ui/brand-icons";
import { useAuthForm } from "@/hooks/use-auth-form";
import { useSession } from "./app-shell";

export default function Login() {
  const { googleEnabled } = useSession();
  const {
    register,
    errors,
    isSubmitting,
    isGooglePending,
    isSignUp,
    submit,
    switchMode,
    signInWithGoogle,
  } = useAuthForm(googleEnabled);
  const disabled = isSubmitting || isGooglePending;
  const submitLabel = isSignUp ? "Create account" : "Sign in";

  return (
    <DialogContent className="max-h-[92dvh] gap-5 overflow-y-auto bg-card sm:max-w-[400px] sm:p-8">
      <div className="text-center">
        <Image
          src="/vegmo.svg"
          width={42}
          height={42}
          alt="Vegmo"
          className="mx-auto mb-4"
        />
        <DialogTitle className="text-2xl font-semibold tracking-tight">
          {isSignUp ? "Create your account" : "Welcome to Vegmo"}
        </DialogTitle>
        <DialogDescription className="mt-2">
          {isSignUp
            ? "Save your work in a private account."
            : "Sign in to continue."}
        </DialogDescription>
      </div>
      <Button
        disabled={disabled}
        aria-busy={isGooglePending}
        onClick={signInWithGoogle}
        variant="outline"
        className="h-11"
      >
        {isGooglePending ? (
          <Spinner aria-hidden />
        ) : (
          <GoogleIcon className="size-4" />
        )}
        Continue with Google
      </Button>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or continue with email
        <span className="h-px flex-1 bg-border" />
      </div>
      <form className="grid gap-4" noValidate onSubmit={submit}>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="login-email">Email</FieldLabel>
          <Input
            {...register("email")}
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email && "email-error"}
          />
          <FieldError id="email-error" errors={[errors.email]} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="login-password">Password</FieldLabel>
          <Input
            {...register("password")}
            id="login-password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            placeholder={isSignUp ? "At least 8 characters" : "••••••••"}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password && "password-error"}
          />
          <FieldError id="password-error" errors={[errors.password]} />
        </Field>
        <FieldError>{errors.root?.message}</FieldError>
        <Button
          type="submit"
          disabled={disabled}
          aria-busy={isSubmitting}
          aria-label={submitLabel}
          className="h-11 font-semibold"
        >
          {isSubmitting ? (
            <Spinner aria-hidden className="size-5" />
          ) : (
            submitLabel
          )}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {isSignUp ? "Already have an account? " : "New to Vegmo? "}
        <button
          type="button"
          disabled={disabled}
          className="font-semibold text-foreground hover:underline"
          onClick={switchMode}
        >
          {isSignUp ? "Sign in" : "Sign up"}
        </button>
      </p>
    </DialogContent>
  );
}
