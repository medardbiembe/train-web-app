import React from 'react';
import { useThemeLanguage } from './ThemeLanguageProvider';
import '../styles/LegalPage.css';

export default function LegalPage({ type, onBack }) {
  const { t } = useThemeLanguage();
  const content = t(`legal.${type}`);

  if (!content) return null;

  return (
    <div className="legal-page">
      <div className="legal-container">
        <button className="legal-back" onClick={onBack}>
          <i className="fas fa-arrow-left" aria-hidden="true"></i>
          Retour
        </button>

        <h1 className="legal-title">{content.title}</h1>
        <p className="legal-updated">Dernière mise à jour : {content.updatedAt}</p>

        <div className="legal-body">
          {content.sections.map((section, i) => (
            <section key={i} className="legal-section">
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}