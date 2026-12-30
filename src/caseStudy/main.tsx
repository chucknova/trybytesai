import '@fontsource-variable/host-grotesk/wght.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/outfit/latin-400.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/outfit/latin-600.css';
import '../styles/tokens.css';
import '../styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CaseStudy } from './CaseStudy';
import '../styles/compact.css'; // after the components, whose sizes it changes
import './caseStudy.css';
import './panels.css';
import './story.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CaseStudy />
  </StrictMode>,
);
