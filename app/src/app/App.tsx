import { RouterProvider } from 'react-router';
import { AuthProvider } from './AuthProvider';
import { ContactNamesProvider } from './ContactNamesProvider';
import { router } from './router';

export function App() {
  return (
    <AuthProvider>
      <ContactNamesProvider>
        <RouterProvider router={router} />
      </ContactNamesProvider>
    </AuthProvider>
  );
}
