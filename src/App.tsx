import { Switch, Route, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { NavBar } from './components/NavBar';
import NotFound from '@/pages/not-found';
import Home from './pages/Home';
import Announcements from './pages/Announcements';
import Laws from './pages/Laws';
import RankStructure from './pages/RankStructure';
import Hub from './pages/Hub';
import Groups from './pages/Groups';
import GroupDetail from './pages/GroupDetail';
import Chat from './pages/Chat';
import { SignInPage } from './pages/SignIn';
import { SignUpPage } from './pages/SignUp';
import Profile from './pages/Profile';
import ProfileEdit from './pages/ProfileEdit';
import { AuthProvider } from './hooks/use-auth';
import { VeteranAwardPopup } from '@/components/VeteranAwardPopup';

const queryClient = new QueryClient();

function Router() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <NavBar />
      <main className="flex-grow">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/groups" component={Groups} />
          <Route path="/groups/:id" component={GroupDetail} />
          <Route path="/announcements" component={Announcements} />
          <Route path="/laws" component={Laws} />
          <Route path="/rank-structure" component={RankStructure} />
          <Route path="/hub" component={Hub} />
          <Route path="/chat" component={Chat} />
          <Route path="/sign-in" component={SignInPage} />
          <Route path="/sign-up" component={SignUpPage} />
          <Route path="/profile/edit" component={ProfileEdit} />
          <Route path="/u/:username" component={Profile} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <WouterRouter>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Router />
            <Toaster />
            <VeteranAwardPopup />
          </TooltipProvider>
        </QueryClientProvider>
      </AuthProvider>
    </WouterRouter>
  );
}

export default App;
