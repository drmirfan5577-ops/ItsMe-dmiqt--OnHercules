import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import ProfileSetupWizard from "@/pages/profile/ProfileSetupWizard.tsx";

interface AuthGateProps {
  children: React.ReactNode;
}

/** Wraps pages that need authentication. Shows wizard for new users. */
function AuthGateInner({ children }: AuthGateProps) {
  const user = useQuery(api.users.getCurrentUser);

  if (user === undefined) {
    return (
      <div className="p-4 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  // New user — show profile setup wizard
  if (user && !user.isProfileComplete) {
    return <ProfileSetupWizard onComplete={() => {}} />;
  }

  return <>{children}</>;
}

export default function AuthGate({ children }: AuthGateProps) {
  return (
    <>
      <AuthLoading>
        <div className="p-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      </AuthLoading>
      <Unauthenticated>
        <div className="flex flex-col items-center justify-center h-[70vh] gap-6 px-6 text-center">
          <img
            src="https://hercules-cdn.com/file_7sRr2jkDRpenYqw4Ct5miDlw"
            alt="It's Me"
            className="w-20 h-20 rounded-3xl shadow-xl"
            style={{ boxShadow: "0 0 32px rgba(13,148,136,0.35)" }}
          />
          <div>
            <h2 className="text-xl font-bold text-foreground mb-1">Welcome to It's Me</h2>
            <p className="text-sm text-muted-foreground">Sign in to connect with your world</p>
          </div>
          <SignInButton />
        </div>
      </Unauthenticated>
      <Authenticated>
        <AuthGateInner>{children}</AuthGateInner>
      </Authenticated>
    </>
  );
}
