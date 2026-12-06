import { createBrowserRouter } from 'react-router';
import { AppLayout } from '../layouts/AppLayout';
import { PortalLayout } from '../layouts/PortalLayout';
import { FoundationStatusPage } from './FoundationStatusPage';
import { CustomerPortalFoundationPage, NotFoundPage } from './PortalAndFallbackPages';

export const appRoutes = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <FoundationStatusPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/portal',
    element: <PortalLayout />,
    children: [{ index: true, element: <CustomerPortalFoundationPage /> }],
  },
];

export const router = createBrowserRouter(appRoutes);
