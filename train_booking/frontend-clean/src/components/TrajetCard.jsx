// TrajetCard.jsx
import React from 'react';

const formatHeure = (dateString) => {
  if (!dateString) return '--:--';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '--:--';
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
};

const calculerDuree = (depart, arrivee) => {
  if (!depart || !arrivee) return '--h --min';
  const d1 = new Date(depart);
  const d2 = new Date(arrivee);
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return '--h --min';
  const diff = d2 - d1;
  if (diff < 0) return '--h --min';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${h}h ${m.toString().padStart(2, '0')}min`;
};

const getPlacesDisponibles = (trajet) =>
  trajet.places_restantes !== undefined
    ? trajet.places_restantes
    : trajet.train?.capacite || 0;

export default function TrajetCard({ trajet, passagers = 1, user, onReserver }) {
  if (!trajet) return null;

  const places = getPlacesDisponibles(trajet);
  const peutReserver = places >= passagers;
  const escalesCount = trajet.escales?.length || trajet.escales_count || 0;
  const prixTotal = (trajet.prix * passagers).toFixed(2);

  const handleReserver = () => {
    if (!peutReserver || !user) return;
    if (typeof onReserver === 'function') onReserver(trajet);
  };

  return (
    <div className="trajet-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#1a237e' }}>
            {trajet.gare_depart?.nom || 'Départ'} → {trajet.gare_arrivee?.nom || 'Arrivée'}
          </h3>
          <p style={{ margin: '6px 0 0', color: '#666', fontSize: '14px' }}>
            {trajet.train?.numero || 'Train'} • {trajet.train?.type || 'TER'} •{' '}
            {formatHeure(trajet.heure_depart)} → {formatHeure(trajet.heure_arrivee)} •{' '}
            {calculerDuree(trajet.heure_depart, trajet.heure_arrivee)}
          </p>
          <p style={{ margin: '4px 0 0', color: '#888', fontSize: '13px' }}>
            {escalesCount === 0 ? 'Direct' : `${escalesCount} escale(s)`} • {places} places
          </p>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div className="prix">{prixTotal}€</div>
          {passagers > 1 && (
            <div style={{ fontSize: '12px', color: '#999' }}>
              ({trajet.prix}€ × {passagers})
            </div>
          )}
          <button
            className="export-button"
            onClick={handleReserver}
            disabled={!peutReserver || !user}
            title={
              !user
                ? 'Connectez-vous pour réserver'
                : !peutReserver
                ? 'Places insuffisantes'
                : 'Réserver'
            }
          >
            {!user ? 'Connexion requise' : peutReserver ? 'Réserver' : 'Places insuffisantes'}
          </button>
        </div>
      </div>
    </div>
  );
}