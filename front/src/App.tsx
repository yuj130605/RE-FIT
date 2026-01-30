import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router';
import { store } from '@/store';
import { router } from '@/routes.tsx';

export default function App() {
  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
}

