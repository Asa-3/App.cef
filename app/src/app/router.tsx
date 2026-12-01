import { createBrowserRouter } from 'react-router';
import { AuthLayout } from '@/layouts/AuthLayout/AuthLayout';
import { MainLayout } from '@/layouts/MainLayout/MainLayout';
import { LoginPage } from '@/pages/Login/LoginPage';
import { ForgotPasswordPage } from '@/pages/ForgotPassword/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPassword/ResetPasswordPage';
import { HomePage } from '@/pages/Home/HomePage';
import { MessagesPage } from '@/pages/Messages/MessagesPage';
import { ProfilePage } from '@/pages/Profile/ProfilePage';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import { SearchPage } from '@/pages/Search/SearchPage';
import { ConversationPage } from '@/pages/Conversation/ConversationPage';
import { WelcomePage } from '@/pages/Welcome/WelcomePage';
import { PeoplePage } from '@/pages/People/PeoplePage';
import { ColleaguePage } from '@/pages/Colleague/ColleaguePage';
import { NewGroupPage } from '@/pages/Group/NewGroupPage';
import { NewChatPage } from '@/pages/NewChat/NewChatPage';
import { NotificationsLayout } from '@/components/notifications/NotificationsLayout';
import { GroupInfoPage } from '@/pages/Group/GroupInfoPage';
import { AddGroupMembersPage } from '@/pages/Group/AddGroupMembersPage';
import { RedirectIfAuthenticated, RequireAuth, RequireOnboarding, RootRoute } from './guards/AuthGuards';
import { ROUTES } from './routes';

export const router = createBrowserRouter([
  {
    element: <RootRoute />,
    errorElement: <NotFoundPage />,
    children: [
      // Telas de acesso: só para quem NÃO está logado
      {
        element: <RedirectIfAuthenticated />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: ROUTES.login, element: <LoginPage /> },
              { path: ROUTES.forgotPassword, element: <ForgotPasswordPage /> },
            ],
          },
        ],
      },
      // Criar nova senha: aberta pelo link do e-mail (o link já cria uma sessão temporária)
      {
        element: <AuthLayout />,
        children: [{ path: ROUTES.resetPassword, element: <ResetPasswordPage /> }],
      },
      // App: só para quem está logado
      {
        element: <RequireAuth />,
        children: [
          // Boas-vindas: perguntas do perfil no primeiro acesso (uma única vez)
          { path: ROUTES.welcome, element: <WelcomePage /> },
          {
            element: <RequireOnboarding />,
            children: [
              {
                // Avisos de mensagem nova em todas as telas do app
                element: <NotificationsLayout />,
                children: [
                  {
                    element: <MainLayout />,
                    children: [
                      { path: ROUTES.home, element: <HomePage /> },
                      { path: ROUTES.messages, element: <MessagesPage /> },
                      { path: ROUTES.profile, element: <ProfilePage /> },
                      { path: ROUTES.people, element: <PeoplePage /> },
                      { path: '*', element: <NotFoundPage /> },
                    ],
                  },
                  // Telas cheias (cabeçalho próprio, sem barra inferior)
                  { path: ROUTES.search, element: <SearchPage /> },
                  { path: ROUTES.conversation, element: <ConversationPage /> },
                  { path: ROUTES.colleague, element: <ColleaguePage /> },
                  { path: ROUTES.newChat, element: <NewChatPage /> },
                  { path: ROUTES.newGroup, element: <NewGroupPage /> },
                  { path: ROUTES.groupInfo, element: <GroupInfoPage /> },
                  { path: ROUTES.groupAddMembers, element: <AddGroupMembersPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]);
