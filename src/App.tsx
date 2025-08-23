import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Detect from "./pages/Detect";
import Chat from "./pages/Chat";
import Stories from "./pages/Stories";
import Journal from "./pages/Journal";
import Profile from "./pages/Profile";
import AIVoice from "./pages/AIVoice";
import { VoiceTest } from "./pages/VoiceTest";
import FirebaseTest from "./pages/FirebaseTest";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/detect" element={<Detect />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/ai-voice" element={<AIVoice />} />
          <Route path="/voice-test" element={<VoiceTest />} />
          <Route path="/firebase-test" element={<FirebaseTest />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
