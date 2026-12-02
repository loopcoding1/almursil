import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomeLetters } from './pages/HomeLetters';
import { TemplatesGalleryPage } from './pages/TemplatesGalleryPage';
import { MyLettersPage } from './pages/MyLettersPage';
import { InsightsPage } from './pages/InsightsPage';
import { LetterStudio } from './pages/LetterStudio';
import { PublicLetterView } from './pages/PublicLetterView';
import { CatharsisRoom } from './pages/CatharsisRoom';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
};

export default App;
