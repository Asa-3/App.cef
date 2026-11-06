import { createBrowserRouter } from 'react-router';
import { MainLayout } from '@/layouts/MainLayout/MainLayout';
import { HomePage } from '@/pages/Home/HomePage';
import { MessagesPage } from '@/pages/Messages/MessagesPage';
import { ProfilePage } from '@/pages/Profile/ProfilePage';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import { ROUTES } from './routes';

export const router = createBrowserRouter([
  {
    path: ROUTES.home,
    element: <MainLayout />,
    errorElement: <NotFoundPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ROUTES.messages, element: <MessagesPage /> },
      { path: ROUTES.profile, element: <ProfilePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
