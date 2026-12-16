import React, { useState } from 'react';
import '../styles/BookingModal.css';

const BookingModal = ({
  trajet,
  filters,
  user,
  onClose,
  onConfirm,
}) => {
  const [reservationData, setReservationData] = useState({
    nom: user?.name?.split(' ')[1] || '',
    prenom: user?.name?.split(' ')[0] || user?.username || '',
    email: user?.email || '',
    telephone: '',
    classe: 'standard',
    prixTotal: trajet ? trajet.prix * filters.passagers : 0,
  });

  const [paymentData, setPaymentData] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
  });

  const [currentStep, setCurrentStep] = useState('details');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!trajet) return null;

  const prixBase = trajet.prix * filters.passagers;

  const handleReservationChange = (e) => {
    const { name, value } = e.target;
    setReservationData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'classe') {
        next.prixTotal = value === 'premium' ? prixBase * 1.5 : prixBase;
      }
      return next;
    });
  };

  const handlePaymentChange = (e) => {
    const { name, value } = e.target;

    if (name === 'cardNumber') {
      const formatted = value.replace(/\s/g, '').replace(/(\d{4})/g, '$1 ').trim();
      setPaymentData((prev) => ({ ...prev, [name]: formatted }));
    } else if (name === 'expiryDate') {
      const formatted = value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '$1/$2');
      setPaymentData((prev) => ({ ...prev, [name]: formatted }));
    } else if (name === 'cvv') {
      setPaymentData((prev) => ({ ...prev, [name]: value.replace(/\D/g, '') }));
    } else {
      setPaymentData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const validatePayment = () => {
    const errors = [];
    if (!paymentData.cardNumber || paymentData.cardNumber.replace(/\s/g, '').length !== 16) {
      errors.push('Numéro de carte invalide (16 chiffres attendus).');
    }
    if (!paymentData.expiryDate || !/^\d{2}\/\d{2}$/.test(paymentData.expiryDate)) {
      errors.push("Date d'expiration invalide (format MM/AA).");
    }
    if (!paymentData.cvv || paymentData.cvv.length !== 3) {
      errors.push('CVV invalide (3 chiffres).');
    }
    if (!paymentData.cardholderName.trim()) {
      errors.push('Nom du titulaire requis.');
    }
    return errors;
  };

  const handleSubmitDetails = (e) => {
    e.preventDefault();
    setError('');
    setCurrentStep('payment');
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    setError('');

    const errors = validatePayment();
    if (errors.length > 0) {
      setError(errors.join(' '));
      return;
    }

    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await onConfirm(reservationData);
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Erreur confirmation réservation:', err);
      }
      setError(err?.message || 'Erreur lors de la confirmation. Réessayez.');
      setLoading(false);
    }
  };

  return (
    <div className="booking-modal-overlay" onClick={onClose}>
      <div className="booking-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="booking-modal-header">
          <div>
            <h2>
              {currentStep === 'details' ? 'Confirmer la réservation' : 'Paiement sécurisé'}
            </h2>
            <p>
              {trajet.gare_depart?.ville} → {trajet.gare_arrivee?.ville}
            </p>
          </div>
          <button onClick={onClose} className="close-button" aria-label="Fermer">
            <i className="fas fa-times" aria-hidden="true"></i>
          </button>
        </div>

        {/* Indicateur d'étapes */}
        <div className="steps-indicator">
          <div className={`step ${currentStep === 'details' ? 'active' : 'completed'}`}>
            <div className="step-number">1</div>
            <span>Détails</span>
          </div>
          <div className="step-line"></div>
          <div className={`step ${currentStep === 'payment' ? 'active' : ''}`}>
            <div className="step-number">2</div>
            <span>Paiement</span>
          </div>
        </div>

        {error && (
          <div className="booking-error" role="alert">
            <i className="fas fa-exclamation-circle" aria-hidden="true"></i>
            {error}
          </div>
        )}

        {/* Étape 1 */}
        {currentStep === 'details' && (
          <form onSubmit={handleSubmitDetails} className="reservation-form" noValidate>
            <div className="form-section">
              <h3>Informations personnelles</h3>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="prenom">Prénom *</label>
                  <input
                    id="prenom"
                    type="text"
                    name="prenom"
                    value={reservationData.prenom}
                    onChange={handleReservationChange}
                    required
                    placeholder="Votre prénom"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="nom">Nom *</label>
                  <input
                    id="nom"
                    type="text"
                    name="nom"
                    value={reservationData.nom}
                    onChange={handleReservationChange}
                    required
                    placeholder="Votre nom"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="email">Email *</label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={reservationData.email}
                  onChange={handleReservationChange}
                  required
                  placeholder="votre@email.com"
                />
              </div>

              <div className="form-group">
                <label htmlFor="telephone">Téléphone</label>
                <input
                  id="telephone"
                  type="tel"
                  name="telephone"
                  value={reservationData.telephone}
                  onChange={handleReservationChange}
                  placeholder="+243 81 23 45 67"
                />
              </div>
            </div>

            <div className="form-section">
              <h3>Options de voyage</h3>
              <div className="form-group">
                <label htmlFor="classe">Classe</label>
                <select
                  id="classe"
                  name="classe"
                  value={reservationData.classe}
                  onChange={handleReservationChange}
                >
                  <option value="standard">Standard</option>
                  <option value="premium">Premium (+50%)</option>
                </select>
              </div>
            </div>

            <div className="price-summary">
              <h4>Récapitulatif</h4>
              <div className="price-line">
                <span>Prix base ({filters.passagers} passager(s)) :</span>
                <span>{prixBase.toFixed(2)}€</span>
              </div>
              {reservationData.classe === 'premium' && (
                <div className="price-line premium">
                  <span>Supplément premium :</span>
                  <span>+{(prixBase * 0.5).toFixed(2)}€</span>
                </div>
              )}
              <div className="price-total">
                <span>Total à payer :</span>
                <span>{reservationData.prixTotal.toFixed(2)}€</span>
              </div>
            </div>

            <div className="form-actions">
              <button type="button" onClick={onClose}>
                Annuler
              </button>
              <button type="submit" className="primary">
                Continuer vers le paiement
              </button>
            </div>
          </form>
        )}

        {/* Étape 2 */}
        {currentStep === 'payment' && (
          <form onSubmit={handleSubmitPayment} className="payment-form" noValidate>
            <div className="payment-security">
              <div className="secure-badge">
                <i className="fas fa-lock" aria-hidden="true"></i>
                Paiement sécurisé SSL
              </div>
            </div>

            <div className="form-section">
              <h3>Informations de paiement</h3>

              <div className="form-group">
                <label htmlFor="cardNumber">Numéro de carte *</label>
                <input
                  id="cardNumber"
                  type="text"
                  name="cardNumber"
                  value={paymentData.cardNumber}
                  onChange={handlePaymentChange}
                  required
                  placeholder="1234 5678 9012 3456"
                  maxLength="19"
                  inputMode="numeric"
                />
                <div className="card-icons">
                  <i className="fas fa-credit-card" aria-hidden="true"></i>
                  <i className="fas fa-lock" aria-hidden="true"></i>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="expiryDate">Date d'expiration *</label>
                  <input
                    id="expiryDate"
                    type="text"
                    name="expiryDate"
                    value={paymentData.expiryDate}
                    onChange={handlePaymentChange}
                    required
                    placeholder="MM/AA"
                    maxLength="5"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="cvv">CVV *</label>
                  <input
                    id="cvv"
                    type="text"
                    name="cvv"
                    value={paymentData.cvv}
                    onChange={handlePaymentChange}
                    required
                    placeholder="123"
                    maxLength="3"
                    inputMode="numeric"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="cardholderName">Nom du titulaire *</label>
                <input
                  id="cardholderName"
                  type="text"
                  name="cardholderName"
                  value={paymentData.cardholderName}
                  onChange={handlePaymentChange}
                  required
                  placeholder="M. DUPONT Jean"
                />
              </div>
            </div>

            <div className="final-summary">
              <h4>Récapitulatif de commande</h4>
              <div className="summary-item">
                <span>Trajet :</span>
                <span>
                  {trajet.gare_depart?.ville} → {trajet.gare_arrivee?.ville}
                </span>
              </div>
              <div className="summary-item">
                <span>Train :</span>
                <span>
                  {trajet.train?.numero} - {trajet.train?.type}
                </span>
              </div>
              <div className="summary-item">
                <span>Passagers :</span>
                <span>
                  {filters.passagers} {filters.passagers === 1 ? 'personne' : 'personnes'}
                </span>
              </div>
              <div className="summary-item">
                <span>Classe :</span>
                <span>{reservationData.classe === 'premium' ? 'Premium' : 'Standard'}</span>
              </div>
              <div className="summary-total">
                <span>Total :</span>
                <span>{reservationData.prixTotal.toFixed(2)}€</span>
              </div>
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={() => setCurrentStep('details')}
                disabled={loading}
              >
                <i className="fas fa-arrow-left" aria-hidden="true"></i> Retour
              </button>
              <button type="submit" className="primary" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner" aria-hidden="true"></span>
                    Traitement...
                  </>
                ) : (
                  `Payer ${reservationData.prixTotal.toFixed(2)}€`
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default BookingModal;