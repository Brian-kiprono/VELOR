import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from './app/providers';
import { AppRouter } from './app/router';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { ToastContainer } from './components/ui/ToastContainer';

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <AppRouter />
          <ToastContainer />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
