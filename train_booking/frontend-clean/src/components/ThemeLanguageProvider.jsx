// ThemeLanguageProvider.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { legalContent } from '../data/legalContent';

const ThemeLanguageContext = createContext();

export const useThemeLanguage = () => {
  const context = useContext(ThemeLanguageContext);
  if (!context) {
    throw new Error('useThemeLanguage must be used within ThemeLanguageProvider');
  }
  return context;
};

export const ThemeLanguageProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('language') || 'fr';
  });

  const translations = {
    fr: {
      // Header
      myTickets: 'Mes billets',
      reservationHistory: 'Historique des réservations',
      settings: 'Paramètres',
      logout: 'Déconnexion',

      // Recherche
      departureStation: 'Gare de départ',
      arrivalStation: "Gare d'arrivée",
      travelDate: 'Date de voyage',
      passengers: 'Passagers',
      selectStation: 'Sélectionnez une gare',
      search: 'Rechercher',
      clear: 'Effacer',
      searching: 'Recherche en cours...',

      // Résultats
      availableTrips: 'trajet(s) disponible(s) chaque jour',
      passenger: 'passager',
      backToTop: 'Haut de page',
      noResults: 'Aucun trajet trouvé',
      searchTrip: 'Recherchez votre trajet',
      selectStations: "Sélectionnez les gares de départ et d'arrivée pour trouver des trajets",

      // Cartes trajet
      book: 'Réserver',
      loginRequired: 'Connectez-vous',
      insufficientSeats: 'Places insuffisantes',
      freeCancellation: 'Annulation gratuite',
      loginRequiredShort: 'Connexion requise',
      directTrip: 'Trajet direct',
      availableEveryDay: 'Disponible tous les jours',

      // Billets
      download: 'Télécharger',
      cancel: 'Annuler',
      viewAllHistory: "Voir tout l'historique",

      // Légal
      legal: legalContent,
      legalLinks: {
        cgu: 'Conditions Générales',
        confidentialite: 'Confidentialité',
        mentions: 'Mentions Légales',
        contact: 'Contact',
      },
    },

    en: {
      // Header
      myTickets: 'My tickets',
      reservationHistory: 'Reservation history',
      settings: 'Settings',
      logout: 'Logout',

      // Recherche
      departureStation: 'Departure station',
      arrivalStation: 'Arrival station',
      travelDate: 'Travel date',
      passengers: 'Passengers',
      selectStation: 'Select a station',
      search: 'Search',
      clear: 'Clear',
      searching: 'Searching...',

      // Résultats
      availableTrips: 'trip(s) available every day',
      passenger: 'passenger',
      backToTop: 'Back to top',
      noResults: 'No trips found',
      searchTrip: 'Search for your trip',
      selectStations: 'Select departure and arrival stations to find trips',

      // Cartes trajet
      book: 'Book',
      loginRequired: 'Login required',
      insufficientSeats: 'Insufficient seats',
      freeCancellation: 'Free cancellation',
      loginRequiredShort: 'Login required',
      directTrip: 'Direct trip',
      availableEveryDay: 'Available every day',

      // Billets
      download: 'Download',
      cancel: 'Cancel',
      viewAllHistory: 'View all history',

      // Légal
      legal: legalContent,
      legalLinks: {
        cgu: 'Terms of Service',
        confidentialite: 'Privacy Policy',
        mentions: 'Legal Notice',
        contact: 'Contact',
      },
    },
  };

  // Appliquer le thème au document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.add('theme-transition');
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Sauvegarder la langue
  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const changeTheme = (newTheme) => {
    if (newTheme === 'light' || newTheme === 'dark') {
      setTheme(newTheme);
    }
  };

  const changeLanguage = (lang) => {
    if (lang === 'fr' || lang === 'en') {
      setLanguage(lang);
    }
  };

  // t() gère les clés imbriquées (ex: 'legal.cgu.sections')
  const t = (key) => {
    const keys = key.split('.');
    let value = translations[language];
    for (const k of keys) {
      value = value?.[k];
      if (value === undefined) return key;
    }
    return value;
  };

  const value = {
    theme,
    language,
    toggleTheme,
    changeTheme,
    changeLanguage,
    t,
  };

  return (
    <ThemeLanguageContext.Provider value={value}>
      {children}
    </ThemeLanguageContext.Provider>
  );
};