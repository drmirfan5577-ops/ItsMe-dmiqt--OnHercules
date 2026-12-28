export type LegalKey = "terms" | "privacy" | "content" | "about";

export const LEGAL_CONTENT: Record<LegalKey, { title: string; sections: { heading: string; body: string }[] }> = {
  terms: {
    title: "Terms of Service",
    sections: [
      { heading: "Acceptance", body: "By using ES World you agree to these terms. If you do not agree, please do not use the app." },
      { heading: "Your account", body: "You are responsible for your account and all activity on it. Keep your sign-in details secure." },
      { heading: "Acceptable use", body: "Do not use ES World for illegal activity, harassment, spam, impersonation, or to share harmful content." },
      { heading: "Termination", body: "We may suspend or remove accounts that violate these terms or the Content Policy." },
      { heading: "Changes", body: "These terms may be updated from time to time. Continued use means you accept the updated terms." },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      { heading: "What we collect", body: "Your name, email, profile details, and the messages and updates you share in the app." },
      { heading: "How we use it", body: "Only to operate ES World: delivering messages, showing your profile, and keeping the community safe." },
      { heading: "Your controls", body: "You can choose who sees your last seen, profile photo, and read receipts in Privacy settings." },
      { heading: "Sharing", body: "We do not sell your personal data. Data is shared only when required by law." },
    ],
  },
  content: {
    title: "Content Policy",
    sections: [
      { heading: "Respect", body: "Treat all members with respect. Hate speech, threats, and bullying are not allowed." },
      { heading: "Prohibited content", body: "No explicit, violent, extremist, misleading, or illegal content. No sharing of others' private information." },
      { heading: "Moderation & censorship", body: "Administrators may remove content or restrict accounts that break these guidelines to protect the community." },
      { heading: "Reporting", body: "If you see content that breaks these rules, contact a community admin or the app administrator." },
    ],
  },
  about: {
    title: "About ES World",
    sections: [
      { heading: "ES World", body: "Ever Smart World Order — a social platform for chatting, communities, and knowledge sharing." },
      { heading: "Founder", body: "Dr. M Irfan Qadir Thaheem · Cell: 0300-4737757" },
      { heading: "Version", body: "1.0.0" },
    ],
  },
};
