import React, { useState, useEffect } from 'react';
import RegisterModal from './RegisterModal';
import '../styles/Login.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const getCSRFToken = () => {
  if (typeof document === 'undefined' || !document.cookie) return null;
  for (const cookie of document.cookie.split(';')) {
    const trimmed = cookie.trim();
    if (trimmed.startsWith('csrftoken=')) {
      return decodeURIComponent(trimmed.substring('csrftoken='.length));
    }
  }
  return null;
};

const extractUserData = (data, fallbackUsername) => {
  const u = data.user || {};
  const username = u.username || fallbackUsername;
  return {
    id: u.id || 1,
    name: u.name || username,
    username,
    email: u.email || `${username}@example.com`,
    first_name: u.first_name || '',
    last_name: u.last_name || '',
  };
};

const persistAuth = (data, userData) => {
  if (data.access) localStorage.setItem('accessToken', data.access);
  if (data.refresh) localStorage.setItem('refreshToken', data.refresh);
  localStorage.setItem('user', JSON.stringify(userData));
};

export default function Login({ onLogin }) {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  useEffect(() => {
    if (!getCSRFToken()) {
      fetch(`${API_URL}/api/gares/`, { method: 'GET', credentials: 'include' }).catch(() => {});
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = getCSRFToken();

      const response = await fetch(`${API_URL}/api/auth/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': token || '',
        },
        credentials: 'include',
        body: JSON.stringify({
          username: formData.username,
          password: formData.password,
        }),
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        setError('Format de réponse invalide du serveur.');
        return;
      }

      if (!response.ok) {
        const errorMessage =
          data.message ||
          data.detail ||
          data.error ||
          (Array.isArray(data.non_field_errors) && data.non_field_errors.join(', ')) ||
          "Nom d'utilisateur ou mot de passe incorrect.";
        setError(errorMessage);
        return;
      }

      const userData = extractUserData(data, formData.username);
      persistAuth(data, userData);
      onLogin(userData);
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Login error:', err);
      }
      setError('Erreur de connexion au serveur. Réessayez.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="login-page">
        <div className="login-container">
          <div className="login-header">
            <div className="login-logo">
              <div>
                <div className="login-logo-text">
                  Voyageur<span className="login-logo-x">X</span>
                </div>
                <div className="login-logo-subtext">Voyagez avec confiance</div>
              </div>
            </div>
          </div>

          <div className="login-card">
            <h2 className="login-title">Connexion</h2>
            <p className="login-subtitle">Accédez à vos réservations</p>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="login-form" noValidate>
              <div className="form-group">
                <label htmlFor="username" className="form-label">
                  Nom d'utilisateur
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Votre nom d'utilisateur"
                  required
                  autoComplete="username"
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  Mot de passe
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  disabled={loading}
                />
              </div>

              <button type="submit" className="login-btn" disabled={loading}>
                {loading ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>

            <div className="register-section">
              <button
                type="button"
                className="register-btn"
                onClick={() => setShowRegisterModal(true)}
                disabled={loading}
              >
                Créer un nouveau compte
              </button>
            </div>
          </div>
        </div>
      </div>

      {showRegisterModal && (
        <RegisterModal
          onClose={() => setShowRegisterModal(false)}
          onLoginSwitch={() => setShowRegisterModal(false)}
        />
      )}
    </>
  );
}