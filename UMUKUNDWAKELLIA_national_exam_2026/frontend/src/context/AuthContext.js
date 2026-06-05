import React, { createContext, useState, useContext } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token');
    const user_name = localStorage.getItem('user_name');
    return token ? { token, user_name } : null;
  });

  const login = (token, user_name) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user_name', user_name);
    setUser({ token, user_name });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_name');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
