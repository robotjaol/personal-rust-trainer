import { lazy, Suspense } from 'react';
import { AppProvider, useApp } from './state/AppContext';
import { AppShell } from './components/Layout';
import { WelcomeSplash } from './components/WelcomeSplash';
import { ErrorBoundary } from './components/ui';
import {
  LabSkeleton,
  LessonSkeleton,
  OverviewSkeleton,
  PathsSkeleton,
  TableSkeleton,
} from './components/Skeletons';

const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const PathsPage = lazy(() =>
  import('./pages/PathsPage').then((m) => ({ default: m.PathsPage }))
);
const LessonPage = lazy(() =>
  import('./pages/LessonPage').then((m) => ({ default: m.LessonPage }))
);
const PracticePage = lazy(() =>
  import('./pages/PracticePage').then((m) => ({ default: m.PracticePage }))
);
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const ReviewPage = lazy(() =>
  import('./pages/ReviewPage').then((m) => ({ default: m.ReviewPage }))
);
const CodeLabPage = lazy(() =>
  import('./pages/CodeLabPage').then((m) => ({ default: m.CodeLabPage }))
);
const Ros2LabPage = lazy(() =>
  import('./pages/Ros2LabPage').then((m) => ({ default: m.Ros2LabPage }))
);
const ReferencePage = lazy(() =>
  import('./pages/ReferencePage').then((m) => ({ default: m.ReferencePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteSkeleton() {
  const { route } = useApp();
  switch (route.page) {
    case 'overview':
      return <OverviewSkeleton />;
    case 'paths':
    case 'projects':
      return <PathsSkeleton />;
    case 'lesson':
    case 'practice':
      return <LessonSkeleton />;
    case 'code-lab':
    case 'ros2-lab':
      return <LabSkeleton />;
    case 'reference':
      return <TableSkeleton />;
    default:
      return <OverviewSkeleton />;
  }
}

function ActiveView() {
  const { route, isHydrating } = useApp();
  if (isHydrating) return <RouteSkeleton />;

  switch (route.page) {
    case 'overview':
      return <OverviewPage />;
    case 'paths':
      return <PathsPage key={route.track || 'default'} initialTrack={route.track} />;
    case 'lesson':
      return <LessonPage key={route.lessonId} lessonId={route.lessonId} />;
    case 'practice':
      return <PracticePage key={route.track || 'default'} initialTrack={route.track} />;
    case 'projects':
      return <ProjectsPage key={route.track || 'default'} initialTrack={route.track} />;
    case 'review':
      return <ReviewPage />;
    case 'code-lab':
      return <CodeLabPage key={route.templateId || 'default'} initialTemplateId={route.templateId} />;
    case 'ros2-lab':
      return <Ros2LabPage key={route.tab || 'graph'} initialTab={route.tab} />;
    case 'reference':
      return <ReferencePage key={route.tab || 'glossary'} initialTab={route.tab} />;
    case 'settings':
      return <SettingsPage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <WelcomeSplash />
        <AppShell>
          <Suspense fallback={<RouteSkeleton />}>
            <ActiveView />
          </Suspense>
        </AppShell>
      </AppProvider>
    </ErrorBoundary>
  );
}
