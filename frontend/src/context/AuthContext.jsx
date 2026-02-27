import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState("viewer");
  const [userName, setUserName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        try {
          const userRef = doc(db, "users", user.uid);
          const snapshot = await getDoc(userRef);
          if (snapshot.exists()) {
            const data = snapshot.data();
            setUserRole(data.role || "viewer");
            setUserName(data.name || user.email?.split("@")[0] || "User");
          } else {
            setUserRole("viewer");
            setUserName(user.email?.split("@")[0] || "User");
          }
        } catch (error) {
          console.warn("Failed to load user profile from Firestore, defaulting to viewer.", error);
          setUserRole("viewer");
          setUserName(user.email?.split("@")[0] || "User");
        }
        localStorage.removeItem("mockUser");
      } else {
        const mockStored = localStorage.getItem("mockUser");
        if (mockStored) {
          try {
            const mock = JSON.parse(mockStored);
            setCurrentUser(mock);
            setUserRole(mock.role || "viewer");
            setUserName(mock.name || mock.email?.split("@")[0] || "User");
          } catch (e) {
            console.warn("Failed to parse mock user from storage.", e);
            setCurrentUser(null);
            setUserRole("viewer");
            setUserName("");
          }
        } else {
          setCurrentUser(null);
          setUserRole("viewer");
          setUserName("");
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginAsMock = ({ email, role, name }) => {
    const mockUser = {
      uid: `mock-${role}-${email}`,
      email,
      role,
      name: name || email?.split("@")[0] || "User",
      mock: true
    };
    localStorage.setItem("mockUser", JSON.stringify(mockUser));
    setCurrentUser(mockUser);
    setUserRole(mockUser.role || "viewer");
    setUserName(mockUser.name);
    setLoading(false);
  };

  const clearMock = () => {
    localStorage.removeItem("mockUser");
    setCurrentUser(null);
    setUserRole("viewer");
    setUserName("");
  };

  const value = {
    currentUser,
    userRole,
    userName,
    loading,
    loginAsMock,
    clearMock
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
