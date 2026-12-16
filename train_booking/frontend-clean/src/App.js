// App.js
import React, { useState, useEffect } from 'react';
import Home from './components/Home';
import Login from './components/Login';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Vérifier l'auth au chargement
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        const storedUserRaw = localStorage.getItem('user');

        if (!token || !storedUserRaw) {
          setLoading(false);
          return;
        }

        let storedUser;
        try {
          storedUser = JSON.parse(storedUserRaw);
        } catch {
          localStorage.removeItem('user');
          setLoading(false);
          return;
        }

        try {
          const response = await fetch(`${API_URL}/api/auth/me/`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (response.ok) {
            const userData = await response.json();
            setUser(userData);
            setIsAuthenticated(true);
          } else {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
          }
        } catch {
          // Serveur down : on garde l'utilisateur en cache
          setUser(storedUser);
          setIsAuthenticated(true);
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error('Erreur vérification auth:', err);
        }
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const handleLogin = (userData) => {
    // Les tokens sont déjà stockés par Login.jsx (persistAuth)
    setUser(userData);
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (token) {
        await fetch(`${API_URL}/api/auth/logout/`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Erreur logout:', err);
      }
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  if (loading) {
    return (
      <div className="app-loading">
        <div className="app-spinner" />
        <p>Chargement de VoyageurX...</p>
      </div>
    );
  }

  return (
    <div className="App">
      {isAuthenticated ? (
        <Home user={user} onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </div>
  );
}

export default App;