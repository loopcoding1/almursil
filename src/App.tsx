import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomeLetters } from './pages/HomeLetters';

// Route-level code splitting so initial page opens in < 300ms!
const TemplatesGalleryPage = lazy(() =>
  import('./pages/TemplatesGalleryPage').then((m) => ({ default: m.TemplatesGalleryPage }))
);
const MyLettersPage = lazy(() =>
  import('./pages/MyLettersPage').then((m) => ({ default: m.MyLettersPage }))
);
const InsightsPage = lazy(() =>
  import('./pages/InsightsPage').then((m) => ({ default: m.InsightsPage }))
);
const LetterStudio = lazy(() =>
  import('./pages/LetterStudio').then((m) => ({ default: m.LetterStudio }))
);
const PublicLetterView = lazy(() =>
  import('./pages/PublicLetterView').then((m) => ({ default: m.PublicLetterView }))
);
const CatharsisRoom = lazy(() =>
  import('./pages/CatharsisRoom').then((m) => ({ default: m.CatharsisRoom }))
);

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-dvh bg-[#F6F5F2]" />}>
        <Routes>
          <Route path="/" element={<HomeLetters />} />
          <Route path="/templates" element={<TemplatesGalleryPage />} />
          <Route path="/letters" element={<MyLettersPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/studio" element={<LetterStudio />} />
          <Route path="/studio/:id" element={<LetterStudio />} />
          <Route path="/m/:slug" element={<PublicLetterView />} />
          <Route path="/catharsis" element={<CatharsisRoom />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
