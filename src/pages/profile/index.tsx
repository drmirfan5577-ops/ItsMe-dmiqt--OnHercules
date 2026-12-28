import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Authenticated, Unauthenticated } from "convex/react";
import { SignInButton } from "@/components/ui/signin.tsx";
import ProfileEditPage from "./page.tsx";

export default function ProfileRoute() {
  const navigate = useNavigate();

  return (
    <div>
      <div
        className="text-white px-4 pt-10 pb-4 flex items-center gap-3"
        style={{ background: "linear-gradient(135deg, #0d9488, #059669)" }}
      >
        <button
          onClick={() => navigate(-1)}
          className="cursor-pointer hover:opacity-80 transition-opacity"
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1 className="text-xl font-bold">Edit Profile</h1>
          <p className="text-sm text-teal-200">Update your personal info</p>
        </div>
      </div>
      <Unauthenticated>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4 px-6 text-center">
          <p className="text-muted-foreground">Sign in to edit profile</p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <Authenticated>
        <ProfileEditPage />
      </Authenticated>
    </div>
  );
}
