import { createBrowserRouter } from 'react-router';
import { AppLayout } from '../layouts/AppLayout';
import { PlatformLayout } from '../layouts/PlatformLayout';
import { PortalLayout } from '../layouts/PortalLayout';
import { FoundationStatusPage } from './FoundationStatusPage';
import {
  CustomerPortalFoundationPage,
  NotFoundPage,
  PlatformFoundationPage,
} from './PortalAndFallbackPages';

export const appRoutes = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <FoundationStatusPage /> },
      { path: '*', element: <NotFoundPage returnTo="/" returnLabel="Return to Platform Status" /> },
    ],
  },
  {
    path: '/platform',
    element: <PlatformLayout />,
    children: [
      { index: true, element: <PlatformFoundationPage /> },
      { path: '*', element: <NotFoundPage returnTo="/platform" returnLabel="Return to Platform Overview" /> },
    ],
  },
  {
    path: '/portal',
    element: <PortalLayout />,
    children: [
      { index: true, element: <CustomerPortalFoundationPage /> },
      { path: '*', element: <NotFoundPage returnTo="/portal" returnLabel="Return to Portal Home" /> },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
