import React, { useState, useEffect, useCallback } from 'react';
import '../styles/Modals.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const formatDate = (dateString) => {
  if (!dateString) return 'Date inconnue';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Date inconnue';
    return date.toLocaleDateString('fr-FR');
  } catch {
    return 'Date inconnue';
  }
};

const HistoriqueModal = ({ user, onClose, downloadBillet }) => {
  const [historique, setHistorique] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchHistorique = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/billets/`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setHistorique(data);
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Erreur chargement historique:', err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistorique();
  }, [fetchHistorique]);

  const filteredHistorique = historique.filter((billet) => {
    if (filter === 'all') return true;
    return billet.statut === filter;
  });

  const getStatusClass = (statut) => {
    switch (statut) {
      case 'réservé': return 'voyageurx-status-reserved';
      case 'confirmé': return 'voyageurx-status-confirmed';
      case 'annulé': return 'voyageurx-status-cancelled';
      default: return 'voyageurx-status-reserved';
    }
  };

  const getStatusText = (statut) => {
    switch (statut) {
      case 'réservé': return 'Réservé';
      case 'confirmé': return 'Confirmé';
      case 'annulé': return 'Annulé';
      default: return statut || 'Inconnu';
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal historique-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Historique des réservations</h2>
          <button onClick={onClose} className="close-button" aria-label="Fermer">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="modal-content">
          <div className="voyageurx-filters">
            <button
              className={`voyageurx-filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Tous
            </button>
            <button
              className={`voyageurx-filter-btn ${filter === 'réservé' ? 'active' : ''}`}
              onClick={() => setFilter('réservé')}
            >
              Réservés
            </button>
            <button
              className={`voyageurx-filter-btn ${filter === 'annulé' ? 'active' : ''}`}
              onClick={() => setFilter('annulé')}
            >
              Annulés
            </button>
          </div>

          <div className="voyageurx-historique-list">
            {loading ? (
              <div className="voyageurx-loading">Chargement de l'historique...</div>
            ) : filteredHistorique.length === 0 ? (
              <div className="voyageurx-empty-state">
                <i className="fas fa-ticket-alt"></i>
                <h3>Aucune réservation trouvée</h3>
                <p>Votre historique de réservations apparaîtra ici.</p>
              </div>
            ) : (
              filteredHistorique.map((billet) => {
                const trajet = billet.trajet_details || billet.trajet || {};
                const depart = trajet.gare_depart?.nom || 'Départ';
                const arrivee = trajet.gare_arrivee?.nom || 'Arrivée';
                const trainNumero = trajet.train?.numero || 'Train';
                const trainType = trajet.train?.type || 'TER';

                return (
                  <div key={billet.id} className="voyageurx-historique-item">
                    <div className="voyageurx-item-header">
                      <div className="voyageurx-item-info">
                        <h4>{depart} → {arrivee}</h4>
                        <p className="voyageurx-item-details">
                          {trainNumero} • {formatDate(trajet.heure_depart)} • {trainType}
                        </p>
                      </div>
                      <div className="voyageurx-item-actions">
                        <span className={`voyageurx-status-badge ${getStatusClass(billet.statut)}`}>
                          {getStatusText(billet.statut)}
                        </span>
                        <span className="voyageurx-item-price">
                          {Number(billet.prix_total || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="voyageurx-item-footer">
                      <div className="voyageurx-item-date">
                        <i className="fas fa-calendar"></i>
                        Réservé le {formatDate(billet.date_reservation)}
                      </div>
                      <div className="voyageurx-action-buttons">
                        {(billet.statut === 'réservé' || billet.statut === 'confirmé') && (
                          <>
                            <button
                              onClick={() => downloadBillet(billet.id)}
                              className="voyageurx-btn-download"
                            >
                              <i className="fas fa-download"></i>
                              Télécharger
                            </button>
                            {billet.statut === 'réservé' && (
                              <button className="voyageurx-btn-cancel">
                                <i className="fas fa-times"></i>
                                Annuler
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="modal-actions">
          <button onClick={onClose} className="voyageurx-btn">
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default HistoriqueModal;