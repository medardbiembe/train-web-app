import React, { useState, useEffect, useCallback } from 'react';
import BookingModal from './BookingModal';
import ParametresModal from './ParametresModal';
import HistoriqueModal from './HistoriqueModal';
import AlgoSelectionAuto from './AlgoSelectionAuto';
import ChatBot from './ChatBot';
import LegalPage from './LegalPage';
import '../styles/Home.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export default function Home({ user, onLogout }) {
  const [filters, setFilters] = useState({
    gareDepart: '',
    gareArrivee: '',
    date: '',
    passagers: 1,
  });

  const [trajets, setTrajets] = useState([]);
  const [gares, setGares] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingGares, setLoadingGares] = useState(true);
  const [apiError, setApiError] = useState('');
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [activeTab, setActiveTab] = useState('train');

  // Modals
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [showParametresModal, setShowParametresModal] = useState(false);
  const [showHistoriqueModal, setShowHistoriqueModal] = useState(false);
  const [selectedTrajet, setSelectedTrajet] = useState(null);

  // Billets
  const [billetsEnCours, setBilletsEnCours] = useState([]);
  const [showBilletsSection, setShowBilletsSection] = useState(false);

  // Algo
  const [showAlgoSelection, setShowAlgoSelection] = useState(false);
  const [algoTrajetSelectionne, setAlgoTrajetSelectionne] = useState(null);

  // Pages légales
  const [legalType, setLegalType] = useState(null);

  // CSRF
  const getCSRFToken = () => {
    const name = 'csrftoken';
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
      for (const c of document.cookie.split(';')) {
        const cookie = c.trim();
        if (cookie.startsWith(`${name}=`)) {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue;
  };

  // ========== UTILITAIRES ==========
  const formatHeure = (dateString) => {
    if (!dateString) return '--:--';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '--:--';
      const h = date.getHours().toString().padStart(2, '0');
      const m = date.getMinutes().toString().padStart(2, '0');
      return `${h}:${m}`;
    } catch {
      return '--:--';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1)
        .toString()
        .padStart(2, '0')}/${date.getFullYear()}`;
    } catch {
      return '';
    }
  };

  const calculerDuree = (depart, arrivee) => {
    if (!depart || !arrivee) return '--h --min';
    try {
      const d1 = new Date(depart);
      const d2 = new Date(arrivee);
      if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return '--h --min';
      const diff = d2 - d1;
      if (diff < 0) return '--h --min';
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      return `${h}h ${m.toString().padStart(2, '0')}min`;
    } catch {
      return '--h --min';
    }
  };

  const getPlacesDisponibles = (trajet) =>
    trajet.places_restantes !== undefined
      ? trajet.places_restantes
      : trajet.train?.capacite || 0;

  const getPrixTotal = (trajet) => (trajet.prix * filters.passagers).toFixed(2);

  // ========== CHARGEMENT GARES ==========
  useEffect(() => {
    const fetchGares = async () => {
      try {
        const res = await fetch(`${API_URL}/api/gares/`, { credentials: 'include' });
        if (res.ok) {
          setGares(await res.json());
        } else {
          throw new Error('Erreur API gares');
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') console.error('Erreur gares:', err);
        setApiError('Erreur de connexion au serveur');
      } finally {
        setLoadingGares(false);
      }
    };
    fetchGares();
  }, []);

  // ========== CHARGEMENT TRAJETS ==========
  const fetchTrajets = async () => {
    const { gareDepart, gareArrivee } = filters;
    if (!gareDepart?.trim() || !gareArrivee?.trim()) {
      setApiError('Veuillez sélectionner les gares de départ et d’arrivée.');
      return;
    }

    setLoading(true);
    setApiError('');
    setSearchPerformed(true);
    setShowAlgoSelection(false);

    try {
      const queryParams = new URLSearchParams();
      queryParams.append('gare_depart', gareDepart.trim());
      queryParams.append('gare_arrivee', gareArrivee.trim());

      const res = await fetch(`${API_URL}/api/trajets/?${queryParams}`, {
        credentials: 'include',
      });

      if (!res.ok) throw new Error(`Erreur ${res.status}`);

      const data = await res.json();
      let trajetsData = Array.isArray(data) ? data : data.results || [];

      trajetsData = trajetsData.map((t) => ({
        ...t,
        escales_count: t.escales?.length || 0,
      }));

      trajetsData.sort(
        (a, b) => new Date(a.heure_depart) - new Date(b.heure_depart)
      );

      setTrajets(trajetsData);

      if (trajetsData.length === 0) {
        setApiError(`Aucun trajet trouvé de "${gareDepart}" à "${gareArrivee}"`);
      } else {
        setShowAlgoSelection(true);
        setTimeout(() => {
          document.querySelector('.algo-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 300);
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'development') console.error('Erreur trajets:', err);
      setApiError(`Erreur de connexion : ${err.message}`);
      setTrajets([]);
    } finally {
      setLoading(false);
    }
  };

  // ========== CHARGEMENT BILLETS ==========
  const fetchBilletsEnCours = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`${API_URL}/api/billets/`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        const billetsAdaptes = data.map((b) => ({
          ...b,
          trajetInfo: b.trajet_details || b.trajet || {},
        }));
        setBilletsEnCours(
          billetsAdaptes.filter((b) => b.statut === 'réservé' || b.statut === 'confirmé')
        );
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'development') console.error('Erreur billets:', err);
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchBilletsEnCours();
  }, [user, fetchBilletsEnCours]);

  const handleFilter = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  // ========== MODALS ==========
  const openParametresModal = () => setShowParametresModal(true);
  const closeParametresModal = () => setShowParametresModal(false);

  const openHistoriqueModal = () => setShowHistoriqueModal(true);
  const closeHistoriqueModal = () => setShowHistoriqueModal(false);

  const openReservationModal = (trajet) => {
    if (!user) {
      alert('Veuillez vous connecter pour réserver.');
      return;
    }
    setSelectedTrajet(trajet);
    setShowReservationModal(true);
  };

  const closeReservationModal = () => {
    setShowReservationModal(false);
    setSelectedTrajet(null);
  };

  // ========== RÉSERVATION ==========
  const handleReservationConfirm = async (reservationData) => {
    if (!user) return alert('Veuillez vous connecter pour réserver.');
    if (!selectedTrajet || !selectedTrajet.id) return alert('Erreur : aucun trajet sélectionné.');

    try {
      const csrfToken = getCSRFToken();
      const payload = {
        trajet: selectedTrajet.id,
        nombre_passagers: filters.passagers,
        statut: 'réservé',
        date_voyage: filters.date,
      };

      const res = await fetch(`${API_URL}/api/billets/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrfToken || '',
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const responseText = await res.text();
      if (!res.ok) throw new Error(`Erreur ${res.status}: ${responseText}`);

      const billetData = JSON.parse(responseText);
      alert(
        `Réservation confirmée.\n\n` +
          `Billet #${billetData.id}\n` +
          `${selectedTrajet.gare_depart?.nom} → ${selectedTrajet.gare_arrivee?.nom}\n` +
          `Passagers : ${filters.passagers}\n` +
          `Prix : ${billetData.prix_total}€`
      );

      closeReservationModal();
      fetchTrajets();
      fetchBilletsEnCours();
    } catch (err) {
      if (process.env.NODE_ENV === 'development') console.error('Erreur réservation:', err);
      alert(err.message);
    }
  };

  // ========== TÉLÉCHARGEMENT BILLET ==========
  const downloadBillet = async (billetId) => {
    try {
      const res = await fetch(`${API_URL}/api/billets/${billetId}/pdf/`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Erreur téléchargement');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `billet-${billetId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      alert('Billet téléchargé.');
    } catch (err) {
      if (process.env.NODE_ENV === 'development') console.error('Erreur PDF:', err);
      alert('Erreur lors du téléchargement du billet.');
    }
  };

  // ========== ANNULATION BILLET ==========
  const annulerBillet = async (billetId) => {
    if (!window.confirm('Annuler ce billet ?')) return;
    try {
      const res = await fetch(`${API_URL}/api/billets/${billetId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCSRFToken(),
        },
        credentials: 'include',
        body: JSON.stringify({ statut: 'annulé' }),
      });
      if (!res.ok) throw new Error('Erreur annulation');
      alert('Billet annulé.');
      fetchBilletsEnCours();
    } catch (err) {
      if (process.env.NODE_ENV === 'development') console.error('Erreur annulation:', err);
      alert("Erreur lors de l'annulation.");
    }
  };

  // ========== RESET ==========
  const handleResetSearch = () => {
    setFilters({ gareDepart: '', gareArrivee: '', date: '', passagers: 1 });
    setTrajets([]);
    setApiError('');
    setSearchPerformed(false);
    setShowBilletsSection(false);
    setShowAlgoSelection(false);
    setAlgoTrajetSelectionne(null);
  };

  // ========== BADGES TYPE ==========
  const getTypeTrajetBadge = (trajet) => {
    const n = trajet.escales?.length || trajet.escales_count || 0;
    if (n === 0) return { text: 'Direct', icon: 'fa-bolt', color: 'voyageurx-badge-green' };
    if (n === 1) return { text: '1 escale', icon: 'fa-exchange-alt', color: 'voyageurx-badge-blue' };
    return { text: `${n} escales`, icon: 'fa-exchange-alt', color: 'voyageurx-badge-orange' };
  };

  // ========== TIMELINE ESCALES ==========
  const renderEscalesTimeline = (escales) => {
    if (!escales || escales.length === 0) return null;
    return escales.map((escale, i) => {
      const pos = ((i + 1) * 100) / (escales.length + 1);
      return (
        <div key={escale.id} className="voyageurx-escale-point" style={{ left: `${pos}%` }}>
          <div className="voyageurx-escale-dot" />
          <div className="voyageurx-escale-info">
            <div className="voyageurx-escale-time">{formatHeure(escale.heure_arrivee)}</div>
            <div className="voyageurx-escale-ville">{escale.gare?.ville}</div>
          </div>
        </div>
      );
    });
  };

  // ========== ALGO ==========
  const handleAlgoBilletSelect = (trajet) => {
    setAlgoTrajetSelectionne(trajet);
    alert(`Trajet ${trajet.train?.numero} sélectionné par l'algorithme.\nPrix : ${trajet.prix}€ • Escales : ${trajet.escales_count || 0}`);
    openReservationModal(trajet);
  };

  // ========== SECTION BILLETS ==========
  const renderBilletsSection = () => {
    if (billetsEnCours.length === 0) return null;
    return (
      <div className="voyageurx-billets-section">
        <div className="voyageurx-billets-header">
          <h3 className="voyageurx-billets-title">
            <i className="fas fa-ticket-alt"></i> Mes billets en cours ({billetsEnCours.length})
          </h3>
          <button onClick={() => setShowBilletsSection(false)} className="voyageurx-billets-close">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="voyageurx-billets-grid">
          {billetsEnCours.map((billet) => {
            const t = billet.trajetInfo || {};
            const train = t.train || {};
            const dep = t.gare_depart || {};
            const arr = t.gare_arrivee || {};
            const prix = billet.prix_total ? parseFloat(billet.prix_total) : 0;

            return (
              <div key={billet.id} className="voyageurx-billet-card">
                <div className="voyageurx-billet-header">
                  <div className="voyageurx-billet-train">
                    <i className="fas fa-train"></i>
                    <span>
                      {train.numero || 'Train'} • {train.type || 'TER'}
                    </span>
                  </div>
                  <div className={`voyageurx-billet-statut ${billet.statut?.toLowerCase() || 'réservé'}`}>
                    {billet.statut || 'RÉSERVÉ'}
                  </div>
                </div>

                <div className="voyageurx-billet-route">
                  <div className="voyageurx-billet-depart">
                    <div className="voyageurx-billet-time">{formatHeure(t.heure_depart)}</div>
                    <div className="voyageurx-billet-gare">{dep.nom || 'Gare de départ'}</div>
                    <div className="voyageurx-billet-ville">{dep.ville || ''}</div>
                  </div>

                  <div className="voyageurx-billet-arrow">
                    <i className="fas fa-arrow-right"></i>
                    <div className="voyageurx-billet-duree">
                      {calculerDuree(t.heure_depart, t.heure_arrivee)}
                    </div>
                  </div>

                  <div className="voyageurx-billet-arrivee">
                    <div className="voyageurx-billet-time">{formatHeure(t.heure_arrivee)}</div>
                    <div className="voyageurx-billet-gare">{arr.nom || "Gare d'arrivée"}</div>
                    <div className="voyageurx-billet-ville">{arr.ville || ''}</div>
                  </div>
                </div>

                <div className="voyageurx-billet-footer">
                  <div className="voyageurx-billet-info">
                    <div className="voyageurx-billet-date">
                      <i className="fas fa-calendar"></i>
                      {formatDate(billet.date_reservation)}
                    </div>
                    <div className="voyageurx-billet-prix">
                      <i className="fas fa-euro-sign"></i>
                      {prix.toFixed(2)}€
                    </div>
                  </div>
                  <div className="voyageurx-billet-actions">
                    <button
                      onClick={() => downloadBillet(billet.id)}
                      className="voyageurx-billet-btn download"
                    >
                      <i className="fas fa-download"></i> Télécharger
                    </button>
                    <button
                      onClick={() => annulerBillet(billet.id)}
                      className="voyageurx-billet-btn cancel"
                    >
                      <i className="fas fa-times"></i> Annuler
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="voyageurx-billets-footer">
          <button onClick={openHistoriqueModal} className="voyageurx-billets-history-btn">
            <i className="fas fa-history"></i> Voir tout l'historique
          </button>
        </div>
      </div>
    );
  };

  // ========== RENDU PAGE LÉGALE ==========
  if (legalType) {
    return <LegalPage type={legalType} onBack={() => setLegalType(null)} />;
  }

  return (
    <div className="voyageurx-home">
      <header className="voyageurx-header">
        <div className="voyageurx-container">
          <div className="voyageurx-top-bar">
            <div className="voyageurx-logo">
              <div className="voyageurx-logo-icon">
                <i className="fas fa-train"></i>
              </div>
              <div>
                <div className="voyageurx-logo-text">
                  Voyageur<span className="voyageurx-logo-x">X</span>
                </div>
                <div className="voyageurx-logo-subtext">Voyagez avec confiance</div>
              </div>
            </div>

            <div className="voyageurx-badge">
              <i className="fas fa-star"></i> PREMIUM
            </div>

            <nav className="voyageurx-nav-links">
              <button
                className={`voyageurx-nav-item ${!showBilletsSection ? 'active' : ''}`}
                onClick={() => setShowBilletsSection(false)}
              >
                <i className="fas fa-home"></i> Accueil
              </button>

              {user && billetsEnCours.length > 0 && (
                <button
                  className={`voyageurx-nav-item ${showBilletsSection ? 'active' : ''}`}
                  onClick={() => setShowBilletsSection(true)}
                >
                  <i className="fas fa-ticket-alt"></i> Mes billets ({billetsEnCours.length})
                </button>
              )}

              <button className="voyageurx-nav-item">
                <i className="fas fa-map-marked-alt"></i> Cartes
              </button>

              {user ? (
                <div className="voyageurx-dropdown">
                  <button className="voyageurx-nav-item passager" data-fullname={user.name}>
                    <i className="fas fa-user"></i>
                    <span className="voyageurx-passager-name">
                      {user.name || user.email || 'Utilisateur'}
                    </span>
                  </button>

                  <div className="voyageurx-dropdown-content">
                    <button onClick={openHistoriqueModal} className="voyageurx-dropdown-item">
                      <i className="fas fa-history"></i> Historique des réservations
                    </button>

                    <button
                      onClick={() => setShowBilletsSection(true)}
                      className="voyageurx-dropdown-item"
                    >
                      <i className="fas fa-ticket-alt"></i> Mes billets ({billetsEnCours.length})
                    </button>

                    <button
                      onClick={openParametresModal}
                      className="voyageurx-dropdown-item parametres"
                    >
                      <i className="fas fa-cog"></i> Paramètres
                    </button>

                    <div className="voyageurx-dropdown-divider"></div>

                    <button onClick={onLogout} className="voyageurx-dropdown-item logout">
                      <i className="fas fa-sign-out-alt"></i> Déconnexion
                    </button>
                  </div>
                </div>
              ) : (
                <button className="voyageurx-nav-item">
                  <i className="fas fa-user"></i> Connexion
                </button>
              )}
            </nav>
          </div>

          {!showBilletsSection && (
            <div className="voyageurx-search-section">
              <h2 className="voyageurx-search-title">
                <i className="fas fa-search"></i> Trouvez votre prochain voyage
              </h2>

              <div className="voyageurx-search-tabs">
                <button
                  className={`voyageurx-tab ${activeTab === 'train' ? 'active' : ''}`}
                  onClick={() => setActiveTab('train')}
                >
                  Train
                </button>
              </div>

              <form
                className="voyageurx-search-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchTrajets();
                }}
              >
                <div className="voyageurx-form-group">
                  <label className="voyageurx-form-label">
                    <i className="fas fa-map-marker-alt"></i> Départ
                  </label>
                  {loadingGares ? (
                    <div className="voyageurx-form-loading">Chargement des gares...</div>
                  ) : (
                    <select
                      name="gareDepart"
                      value={filters.gareDepart}
                      onChange={handleFilter}
                      className="voyageurx-form-input"
                      required
                    >
                      <option value="">Sélectionnez une gare</option>
                      {gares.map((g) => (
                        <option key={g.id} value={g.nom}>
                          {g.nom} - {g.ville}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="voyageurx-form-group">
                  <label className="voyageurx-form-label">
                    <i className="fas fa-flag-checkered"></i> Arrivée
                  </label>
                  {loadingGares ? (
                    <div className="voyageurx-form-loading">Chargement des gares...</div>
                  ) : (
                    <select
                      name="gareArrivee"
                      value={filters.gareArrivee}
                      onChange={handleFilter}
                      className="voyageurx-form-input"
                      required
                    >
                      <option value="">Sélectionnez une gare</option>
                      {gares.map((g) => (
                        <option key={g.id} value={g.nom}>
                          {g.nom} - {g.ville}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="voyageurx-form-group">
                  <label className="voyageurx-form-label">
                    <i className="fas fa-calendar-alt"></i> Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={filters.date}
                    onChange={handleFilter}
                    className="voyageurx-form-input"
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div className="voyageurx-form-group">
                  <label className="voyageurx-form-label">
                    <i className="fas fa-users"></i> Voyageurs
                  </label>
                  <select
                    name="passagers"
                    value={filters.passagers}
                    onChange={handleFilter}
                    className="voyageurx-form-input"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'passager' : 'passagers'}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={!filters.gareDepart || !filters.gareArrivee || loading}
                  className="voyageurx-search-btn"
                >
                  <i className={`fas ${loading ? 'fa-spinner fa-spin' : 'fa-search'}`}></i>
                  {loading ? 'Recherche...' : 'Rechercher'}
                </button>
              </form>

              {filters.gareDepart && filters.gareArrivee && (
                <div className="voyageurx-search-status">
                  <p>
                    {loading ? (
                      <>
                        <i className="fas fa-spinner fa-spin"></i> Recherche en cours...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-search"></i> Prêt à rechercher : {filters.gareDepart} → {filters.gareArrivee}
                      </>
                    )}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="voyageurx-main-content">
        {apiError && (
          <div className="voyageurx-error-message">
            <div className="voyageurx-error-content">
              <div className="voyageurx-error-icon">
                <i className="fas fa-exclamation-circle"></i>
              </div>
              <p>{apiError}</p>
              <button onClick={handleResetSearch} className="voyageurx-error-btn">
                Réinitialiser
              </button>
            </div>
          </div>
        )}

        {showBilletsSection && renderBilletsSection()}

        {showAlgoSelection && trajets.length > 0 && !showBilletsSection && (
          <section className="algo-section">
            <div className="voyageurx-container">
              <div className="algo-intro">
                <h2 className="section-title">
                  <i className="fas fa-robot"></i> Sélection Intelligente Automatique
                </h2>
                <p className="section-subtitle">
                  Notre algorithme analyse les {trajets.length} trajets trouvés et sélectionne le meilleur.
                </p>
              </div>

              <AlgoSelectionAuto trajets={trajets} onBilletSelect={handleAlgoBilletSelect} />

              {algoTrajetSelectionne && (
                <div className="selection-confirmation">
                  <h3>
                    <i className="fas fa-check-circle"></i> Trajet sélectionné avec succès
                  </h3>
                  <div className="selected-trajet-card">
                    <div className="selected-info">
                      <h4>
                        {algoTrajetSelectionne.train?.numero} - {algoTrajetSelectionne.train?.type}
                      </h4>
                      <div className="selected-details">
                        <div className="detail">
                          <i className="fas fa-euro-sign"></i>
                          <span>{algoTrajetSelectionne.prix}€</span>
                        </div>
                        <div className="detail">
                          <i className="fas fa-clock"></i>
                          <span>
                            {algoTrajetSelectionne.duree ||
                              calculerDuree(
                                algoTrajetSelectionne.heure_depart,
                                algoTrajetSelectionne.heure_arrivee
                              )}
                          </span>
                        </div>
                        <div className="detail">
                          <i className="fas fa-map-marker-alt"></i>
                          <span>{algoTrajetSelectionne.escales_count || 0} escale(s)</span>
                        </div>
                      </div>
                      <button
                        className="btn-reserver"
                        onClick={() => openReservationModal(algoTrajetSelectionne)}
                      >
                        <i className="fas fa-ticket-alt"></i> Réserver maintenant
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {!showBilletsSection && !showAlgoSelection && (
          <section className="voyageurx-results-section">
            {loading ? (
              <div className="voyageurx-loading">
                <div className="voyageurx-spinner"></div>
                <p>Recherche des trajets en cours...</p>
              </div>
            ) : searchPerformed && trajets.length > 0 ? (
              <div>
                <div className="voyageurx-results-header">
                  <div>
                    <h3 className="voyageurx-results-title">
                      <span className="voyageurx-results-count">{trajets.length}</span> trajet(s) disponible(s)
                    </h3>
                    <p className="voyageurx-results-subtitle">
                      Chaque jour • {filters.passagers}{' '}
                      {filters.passagers === 1 ? 'passager' : 'passagers'}
                    </p>
                  </div>
                  <button
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="voyageurx-scroll-top"
                  >
                    <i className="fas fa-arrow-up"></i> Haut de page
                  </button>
                </div>

                <div className="voyageurx-trajets-grid">
                  {trajets.map((trajet) => {
                    const places = getPlacesDisponibles(trajet);
                    const peutReserver = places >= filters.passagers;
                    const prixTotal = getPrixTotal(trajet);
                    const escalesCount = trajet.escales?.length || trajet.escales_count || 0;
                    const badge = getTypeTrajetBadge(trajet);

                    return (
                      <div key={trajet.id} className="voyageurx-trajet-card">
                        <div className="voyageurx-trajet-badges">
                          <span className={`voyageurx-badge-type ${badge.color}`}>
                            <i className={`fas ${badge.icon}`}></i> {badge.text}
                          </span>
                          {escalesCount === 0 && (
                            <span className="voyageurx-badge-type voyageurx-badge-green">
                              <i className="fas fa-bolt"></i> Direct
                            </span>
                          )}
                        </div>

                        <div className="voyageurx-trajet-content">
                          <div className="voyageurx-trajet-header">
                            <div>
                              <h4 className="voyageurx-trajet-train">
                                {trajet.train?.numero} • {trajet.train?.type}
                              </h4>
                              <p className="voyageurx-trajet-route">
                                {trajet.gare_depart?.ville} → {trajet.gare_arrivee?.ville}
                              </p>
                            </div>
                            <div className="voyageurx-trajet-prix">
                              <div className="voyageurx-prix-total">{prixTotal}€</div>
                              {filters.passagers > 1 && (
                                <div className="voyageurx-prix-detail">
                                  ({trajet.prix}€ × {filters.passagers})
                                </div>
                              )}
                              <div
                                className={`voyageurx-places ${
                                  peutReserver ? 'voyageurx-places-ok' : 'voyageurx-places-warning'
                                }`}
                              >
                                <i className="fas fa-chair"></i> {places} places
                              </div>
                            </div>
                          </div>

                          <div className="voyageurx-trajet-timeline">
                            <div className="voyageurx-time-point">
                              <div className="voyageurx-time">{formatHeure(trajet.heure_depart)}</div>
                              <div className="voyageurx-gare">
                                <div className="voyageurx-gare-nom">{trajet.gare_depart?.nom}</div>
                                <div className="voyageurx-gare-ville">{trajet.gare_depart?.ville}</div>
                              </div>
                            </div>

                            <div className="voyageurx-timeline-wrapper">
                              <div className="voyageurx-timeline-duration">
                                {calculerDuree(trajet.heure_depart, trajet.heure_arrivee)}
                              </div>
                              <div className="voyageurx-timeline">
                                <div className="voyageurx-timeline-line">
                                  <div className="voyageurx-timeline-progress"></div>
                                  {renderEscalesTimeline(trajet.escales)}
                                </div>
                              </div>
                              <div className="voyageurx-escales-info">
                                {escalesCount === 0 ? 'Trajet direct' : `${escalesCount} escale(s)`}
                              </div>
                            </div>

                            <div className="voyageurx-time-point">
                              <div className="voyageurx-time">{formatHeure(trajet.heure_arrivee)}</div>
                              <div className="voyageurx-gare">
                                <div className="voyageurx-gare-nom">{trajet.gare_arrivee?.nom}</div>
                                <div className="voyageurx-gare-ville">{trajet.gare_arrivee?.ville}</div>
                              </div>
                            </div>
                          </div>

                          <div className="voyageurx-trajet-info">
                            <div className="voyageurx-info-item">
                              <i className="fas fa-train"></i>
                              <span>{trajet.train?.type}</span>
                            </div>
                            <div className="voyageurx-info-item">
                              <i className="fas fa-clock"></i>
                              <span>{calculerDuree(trajet.heure_depart, trajet.heure_arrivee)}</span>
                            </div>
                            <div className="voyageurx-info-item">
                              <i className="fas fa-calendar"></i>
                              <span>Disponible tous les jours</span>
                            </div>
                            {escalesCount > 0 && (
                              <div className="voyageurx-info-item">
                                <i className="fas fa-exchange-alt"></i>
                                <span>{escalesCount} escale(s)</span>
                              </div>
                            )}
                          </div>

                          <div className="voyageurx-trajet-actions">
                            <button
                              onClick={() => openReservationModal(trajet)}
                              disabled={!peutReserver || !user}
                              className={`voyageurx-reserve-btn ${
                                !peutReserver
                                  ? 'voyageurx-btn-disabled'
                                  : !user
                                  ? 'voyageurx-btn-login'
                                  : 'voyageurx-btn-available'
                              }`}
                            >
                              {!user
                                ? 'Connectez-vous pour réserver'
                                : peutReserver
                                ? 'Réserver maintenant'
                                : 'Places insuffisantes'}
                            </button>
                            <div className="voyageurx-reserve-info">
                              {user ? 'Annulation gratuite' : 'Connexion requise'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : searchPerformed ? (
              <div className="voyageurx-no-results">
                <div className="voyageurx-no-results-icon">
                  <i className="fas fa-search"></i>
                </div>
                <h3 className="voyageurx-no-results-title">Aucun trajet trouvé</h3>
                <p className="voyageurx-no-results-text">
                  Aucun trajet ne circule entre ces gares. Essayez avec d'autres gares.
                </p>
                <button onClick={handleResetSearch} className="voyageurx-no-results-btn">
                  <i className="fas fa-redo"></i> Nouvelle recherche
                </button>
              </div>
            ) : (
              <div className="voyageurx-welcome">
                <div className="voyageurx-welcome-icon">
                  <i className="fas fa-train"></i>
                </div>
                <h3 className="voyageurx-welcome-title">Bienvenue sur VoyageurX</h3>
                <p className="voyageurx-welcome-text">
                  Sélectionnez les gares de départ et d'arrivée, puis cliquez sur "Rechercher" pour trouver des trajets.
                </p>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Footer légal */}
      <footer className="voyageurx-footer">
        <div className="voyageurx-footer-links">
          <button
            type="button"
            className="legal-link"
            onClick={() => setLegalType('cgu')}
          >
            Conditions Générales
          </button>
          <button
            type="button"
            className="legal-link"
            onClick={() => setLegalType('confidentialite')}
          >
            Confidentialité
          </button>
          <button
            type="button"
            className="legal-link"
            onClick={() => setLegalType('mentions')}
          >
            Mentions Légales
          </button>
          <button
            type="button"
            className="legal-link"
            onClick={() => setLegalType('contact')}
          >
            Contact
          </button>
        </div>
        <p className="voyageurx-footer-copy">
          © {new Date().getFullYear()} VoyageurX. Tous droits réservés.
        </p>
      </footer>

      {showReservationModal && (
        <BookingModal
          trajet={selectedTrajet}
          filters={filters}
          user={user}
          onClose={closeReservationModal}
          onConfirm={handleReservationConfirm}
          formatHeure={formatHeure}
          calculerDuree={calculerDuree}
          getPlacesDisponibles={getPlacesDisponibles}
        />
      )}

      {showParametresModal && (
        <ParametresModal user={user} onClose={closeParametresModal} />
      )}

      {showHistoriqueModal && (
        <HistoriqueModal
          user={user}
          onClose={closeHistoriqueModal}
          downloadBillet={downloadBillet}
        />
      )}

      <ChatBot user={user} />
    </div>
  );
}