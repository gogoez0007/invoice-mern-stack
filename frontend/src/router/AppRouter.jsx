import { useEffect, useLayoutEffect, useMemo } from 'react';
import { Navigate, useLocation, useRoutes } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { useAppContext } from '@/context/appContext';
import useRoleAccess from '@/hooks/useRoleAccess';
import NoRoleAccess from '@/components/AccessDenied/NoRoleAccess';
import ForbiddenAccess from '@/components/AccessDenied/ForbiddenAccess';
import PageLoader from '@/components/PageLoader';

import routes from './routes';

export default function AppRouter() {
  const location = useLocation();
  const { state: stateApp, appContextAction } = useAppContext();
  const { app } = appContextAction;

  const {
    currentAdmin,
    roleGroup,
    isSuperAdmin,
    hasNoRole,
    isLoading,
    isVerifying,
    firstAllowedPath,
    isRouteAllowed,
  } = useRoleAccess();

  const routesList = useMemo(() => {
    const list = [];
    Object.entries(routes).forEach(([, value]) => {
      list.push(...value);
    });
    return list;
  }, []);

  function getAppNameByPath(path) {
    for (let key in routes) {
      for (let i = 0; i < routes[key].length; i++) {
        if (routes[key][i].path === path) {
          return key;
        }
      }
    }
    return 'default';
  }

  useEffect(() => {
    if (location.pathname === '/') {
      app.default();
    } else {
      const path = getAppNameByPath(location.pathname);
      app.open(path);
    }
  }, [location]);

  const element = useRoutes(routesList);

  const isRecruitmentRoute =
    location.pathname === '/recruitment' || location.pathname.startsWith('/recruitment/');

  useLayoutEffect(() => {
    document.body.classList.toggle('dm-ui-clean-body', !isRecruitmentRoute);
    return () => {
      document.body.classList.remove('dm-ui-clean-body');
    };
  }, [isRecruitmentRoute]);

  const wrapCleanTheme = (node) => {
    if (isRecruitmentRoute) return node;
    return (
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#339393',
            colorPrimaryHover: '#287878',
            colorPrimaryActive: '#1f5f5f',
            colorLink: '#287878',
            colorLinkHover: '#339393',
            borderRadius: 6,
            borderRadiusLG: 10,
            borderRadiusSM: 4,
            colorBorder: '#e2e8f0',
            colorText: '#1e293b',
            colorTextSecondary: '#64748b',
            colorBgLayout: '#f8fafc',
            fontSize: 13.5,
          },
          components: {
            Card: { borderRadiusLG: 10, headerFontSize: 15 },
            Button: { borderRadius: 6, fontWeight: 500 },
            Input: { borderRadius: 6 },
            Select: { borderRadius: 6 },
            Table: { headerBg: '#f8fafc', headerColor: '#334155' },
            Modal: { borderRadiusLG: 10 },
          },
        }}
      >
        <div className="dm-ui-clean">{node}</div>
      </ConfigProvider>
    );
  };

  // 1. Public authenticated routes (e.g. /logout, /profile, /about, /login)
  if (['/logout', '/profile', '/about', '/login'].includes(location.pathname)) {
    return wrapCleanTheme(element);
  }

  // 2. Super Admin bypass (unrestricted access)
  if (isSuperAdmin) {
    return wrapCleanTheme(element);
  }

  // If loading permissions for authenticated user or waiting for fresh verification on unverified route
  if ((isLoading || (isVerifying && !isRouteAllowed(location.pathname))) && currentAdmin?.username) {
    return <PageLoader />;
  }

  // 3. User with NO assigned role group:
  // Strictly block all operational and configuration modules
  if (hasNoRole) {
    return wrapCleanTheme(<NoRoleAccess username={currentAdmin?.username} />);
  }

  // 4. Root path handling:
  // If user has a valid role but no permission for 'dashboard_absen' ('/'),
  // redirect them to their primary accessible module instead of showing 403
  if (location.pathname === '/' && !isRouteAllowed('/')) {
    if (firstAllowedPath && firstAllowedPath !== '/') {
      return <Navigate to={firstAllowedPath} replace />;
    }
  }

  // 5. Check if user's role has permission for this specific path
  const isAllowed = isRouteAllowed(location.pathname);
  if (!isAllowed) {
    return wrapCleanTheme(
      <ForbiddenAccess
        roleName={roleGroup?.name || 'User'}
        path={location.pathname}
        homePath={firstAllowedPath}
      />
    );
  }

  return wrapCleanTheme(element);
}
