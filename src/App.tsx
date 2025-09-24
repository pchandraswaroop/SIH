import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { Leaf, LogOut, Settings, Globe } from 'lucide-react';
import LoginPage from './components/LoginPage';
import SignupPage from './components/SignupPage';
import HomePage from './components/HomePage';
import SettingsPage from './components/SettingsPage';
import Dashboard from './components/Dashboard';
import GlobalTransactions from './components/GlobalTransactions';
import api from './api';

function App() {
  return (
    <Router>
      <MainApp />
    </Router>
  );
}

function MainApp() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await api.get('/data/profile');
          setUser(res.data);
        } catch (err) {
          console.error("Failed to fetch profile", err);
          localStorage.removeItem('token');
          setUser(null);
        }
      }
      setLoading(false);
    };
    checkUser();
  }, []);

  const handleLogin = async (loginData: { email: string, password: string }) => {
    try {
      const res = await api.post('/auth/login', loginData);
      localStorage.setItem('token', res.data.token);
      const profileRes = await api.get('/data/profile');
      setUser(profileRes.data);
    } catch (err) {
      console.error("Login failed", err);
      throw err; // Re-throw to be caught by the calling component
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  if (loading) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center">Loading...</div>;
  }

  return (
    <Routes>
      <Route
        path="/*"
        element={
          user ? (
            <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
              <header className="bg-white shadow-lg border-b border-green-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex justify-between items-center h-16">
                    <div className="flex items-center space-x-3">
                      <Link to="/dashboard" className="flex items-center space-x-3">
                        <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-2 rounded-lg">
                          <Leaf className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h1 className="text-xl font-bold text-gray-900">AyuTrace</h1>
                          <p className="text-xs text-gray-500">Herb Tracking Platform</p>
                        </div>
                      </Link>
                    </div>
                    <div className="flex items-center space-x-4">
                      <Link to="/global-transactions" className="text-gray-500 hover:text-gray-700 transition-colors" title="Global Transactions">
                        <Globe className="h-5 w-5" />
                      </Link>
                      <Link to="/settings" className="text-gray-500 hover:text-gray-700 transition-colors">
                        <Settings className="h-5 w-5" />
                      </Link>
                      <button onClick={handleLogout} className="text-gray-500 hover:text-gray-700 transition-colors">
                        <LogOut className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </header>

              <main className="py-8">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                  <Routes>
                    <Route path="/dashboard/*" element={<Dashboard />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/global-transactions" element={<GlobalTransactions />} />
                    <Route path="*" element={<Navigate to="/dashboard" />} />
                  </Routes>
                </div>
              </main>
            </div>
          ) : (
            <Routes>
              <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/" element={<HomePage />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          )
        }
      />
    </Routes>
  );
}

export default App;