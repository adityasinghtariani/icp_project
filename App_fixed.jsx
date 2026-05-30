import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthClient } from "@dfinity/auth-client";

import Background from "./components/Background";
import Navbar from "./components/Navbar";
import Landing from "./views/Landing";
import PatientDashboard from "./views/PatientDashboard";
import ResearcherDashboard from "./views/ResearcherDashboard";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [principal, setPrincipal] = useState("");
  const [authClient, setAuthClient] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Read role from localStorage so it survives page refresh.
  //    Previously: useState(null) — role was lost on every refresh.
  const [userRole, setUserRole] = useState(
    () => localStorage.getItem("userRole") || null
  );

  //    Moved BOTH useEffects to the TOP — before any conditional return.
  //    Previously the role-reset useEffect was placed after "if (isInitializing) return null"
  //    which causes a React hooks-order warning in strict mode.
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const client = await AuthClient.create();
        setAuthClient(client);
        const _isAuthenticated = await client.isAuthenticated();
        if (_isAuthenticated) {
          setPrincipal(client.getIdentity().getPrincipal().toText());
          setIsLoggedIn(true);
        }
      } catch (error) {
        console.error("Authentication check failed:", error);
      } finally {
        setIsInitializing(false);
      }
    };
    checkAuth();
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      setUserRole(null);
      // (continued): Also clear localStorage on logout.
      localStorage.removeItem("userRole");
    }
  }, [isLoggedIn]);

  //    Removed the duplicate "if (isInitializing) return null".
  //    Previously it appeared twice — once here and once after the useEffect below.
  //    Now it appears exactly once, in the correct position after all hooks.
  if (isInitializing) return null;

  //    Extracted setter so localStorage stays in sync.
  //    Previously onClick called setUserRole("Patient") directly — no persistence.
  const handleRoleSelect = (role) => {
    setUserRole(role);
    localStorage.setItem("userRole", role);
  };

  const renderDashboardContent = () => {
    if (!userRole) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 relative z-10">
          <div className="bg-white/80 dark:bg-zinc-800/80 backdrop-blur-md p-10 rounded-2xl shadow-xl max-w-lg w-full text-center border border-neutral-200 dark:border-zinc-700">
            <h2 className="text-3xl font-extrabold text-neutral-900 dark:text-white mb-2">
              Welcome to the Vault
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 mb-8">
              How would you like to interact with the network today?
            </p>

            <div className="flex flex-col gap-4">
              {/*  onClick now calls handleRoleSelect() */}
              <button
                onClick={() => handleRoleSelect("Patient")}
                className="p-6 border-2 border-teal-500/50 hover:border-teal-500 text-teal-700 dark:text-teal-400 rounded-xl hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-all text-left"
              >
                <h3 className="text-xl font-bold mb-1">I am a Patient</h3>
                <p className="text-sm opacity-80">I want to secure my data and manage permissions.</p>
              </button>

              {/* onClick now calls handleRoleSelect() */}
              <button
                onClick={() => handleRoleSelect("Researcher")}
                className="p-6 border-2 border-blue-500/50 hover:border-blue-500 text-blue-700 dark:text-blue-400 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-left"
              >
                <h3 className="text-xl font-bold mb-1">I am a Researcher</h3>
                <p className="text-sm opacity-80">I want to explore anonymized data and request access.</p>
              </button>
            </div>

            {/* "Switch role" escape hatch added below the cards.
                Previously a user who picked the wrong role had to fully log out
                and back in. Now they can go back with one tap. */}
            {userRole && (
              <button
                onClick={() => handleRoleSelect(null)}
                className="mt-6 text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 underline underline-offset-2 transition-colors"
              >
                ← Switch role
              </button>
            )}
          </div>
        </div>
      );
    }

    if (userRole === "Patient") {
      return (
        <PatientDashboard
          principal={principal}
          authClient={authClient}
          setIsLoggedIn={setIsLoggedIn}
        />
      );
    }

    if (userRole === "Researcher") {
      return (
        <ResearcherDashboard
          principal={principal}
          authClient={authClient}
          setIsLoggedIn={setIsLoggedIn}
        />
      );
    }
  };

  return (
    <Router>
      <div className="min-h-screen flex flex-col relative overflow-hidden">
        <Background />
        <Navbar />

        {/* Removed the duplicate <main> tag.
            Previously two <main> tags were opened but only one closed,
            breaking HTML semantics. Now there is exactly one <main>. */}
        <main className="container mx-auto flex-grow z-10 relative">
          <Routes>
            <Route
              path="/"
              element={
                isLoggedIn ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Landing
                    authClient={authClient}
                    setIsLoggedIn={setIsLoggedIn}
                    setPrincipal={setPrincipal}
                  />
                )
              }
            />
            <Route
              path="/dashboard"
              element={
                isLoggedIn ? (
                  renderDashboardContent()
                ) : (
                  <Navigate to="/" replace />
                )
              }
            />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
