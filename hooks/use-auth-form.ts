import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { authClient, prepareAuthRedirect } from "@/lib/auth-client";

const signInSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Enter your password."),
});

const signUpSchema = signInSchema.extend({
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(128, "Use at most 128 characters."),
});

export function useAuthForm(googleEnabled: boolean) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isGooglePending, startGoogle] = useTransition();
  const form = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(isSignUp ? signUpSchema : signInSchema),
    defaultValues: { email: "", password: "" },
  });

  function switchMode() {
    form.reset({ email: form.getValues("email"), password: "" });
    setIsSignUp(!isSignUp);
  }

  function showError(message: string) {
    form.setError("root", { type: "server", message });
  }

  const submit = form.handleSubmit(async (credentials) => {
    try {
      const callbackURL = prepareAuthRedirect();
      const { error } = isSignUp
        ? await authClient.signUp.email({
            ...credentials,
            name: credentials.email.split("@")[0],
            callbackURL,
          })
        : await authClient.signIn.email({ ...credentials, callbackURL });

      if (!error) {
        window.location.assign(callbackURL);
        return;
      }
      if (error.status === 429) {
        showError("Too many attempts. Try again in a minute.");
        return;
      }
      showError(
        isSignUp
          ? "Could not create this account. Try signing in instead."
          : "Could not sign in. Check your email and password.",
      );
    } catch {
      showError("Could not reach Vegmo. Check your connection and try again.");
    }
  });

  function signInWithGoogle() {
    form.clearErrors();
    if (!googleEnabled) {
      showError(
        "Google sign-in hasn’t been configured yet. Continue with email.",
      );
      return;
    }
    startGoogle(async () => {
      try {
        const { error } = await authClient.signIn.social({
          provider: "google",
          callbackURL: prepareAuthRedirect(),
        });
        if (error)
          showError("Could not start Google sign-in. Please try again.");
      } catch {
        showError(
          "Could not reach Vegmo. Check your connection and try again.",
        );
      }
    });
  }

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    isGooglePending,
    isSignUp,
    switchMode,
    signInWithGoogle,
    submit,
  };
}
