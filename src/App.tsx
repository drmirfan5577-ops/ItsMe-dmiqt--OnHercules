import { BrowserRouter, Route, Routes } from "react-router-dom";
import { DefaultProviders } from "./components/providers/default.tsx";
import AuthCallback from "./pages/auth/Callback.tsx";
import AppLayout from "./pages/layout/AppLayout.tsx";
import ChatsPage from "./pages/chats/page.tsx";
import UpdatesPage from "./pages/updates/page.tsx";
import CommunitiesPage from "./pages/communities/page.tsx";
import CommunityDetailPage from "./pages/communities/CommunityDetail.tsx";
import GroupChatPage from "./pages/communities/GroupChat.tsx";
import IHubPage from "./pages/ihub/page.tsx";
import EsHubPage from "./pages/eshub/page.tsx";
import SettingsPage from "./pages/settings/page.tsx";
import NotFound from "./pages/NotFound.tsx";

import ProfileRoute from "./pages/profile/index.tsx";
import ChatThreadPage from "./pages/chats/ChatThread.tsx";
import AdminPage from "./pages/admin/page.tsx";
import { useServiceWorker } from "@/hooks/use-service-worker.ts";

export default function App() {
  useServiceWorker();
  return (
    <DefaultProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<ChatsPage />} />
            <Route path="/updates" element={<UpdatesPage />} />
            <Route path="/communities" element={<CommunitiesPage />} />
            <Route path="/communities/:communityId" element={<CommunityDetailPage />} />
            <Route path="/communities/:communityId/group/:groupId" element={<GroupChatPage />} />
            <Route path="/ihub" element={<IHubPage />} />
            <Route path="/eshub" element={<EsHubPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfileRoute />} />
            <Route path="/chat/:conversationId" element={<ChatThreadPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </DefaultProviders>
  );
}
