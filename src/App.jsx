import { useState, useEffect } from 'react';
import Header from './components/Header';
import Home from './components/Home';
import Auth from './components/Auth';
import { auth } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

function App() {
  const [studyMode, setStudyMode] = useState(false);
  const [subjects, setSubjects] = useState([]); // Array of { id, name, notes, syllabus }
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (studyMode) {
      document.documentElement.classList.add('study-mode');
    } else {
      document.documentElement.classList.remove('study-mode');
    }
  }, [studyMode]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f1c]">
        <div className="w-16 h-16 border-4 border-t-[var(--theme-light)] border-[var(--theme-dark)] rounded-full animate-spin shadow-[0_0_20px_var(--theme-glow)]"></div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen text-white font-sans selection:bg-[var(--theme-glow)] selection:text-white pb-10">
      <Header studyMode={studyMode} setStudyMode={setStudyMode} user={user} />
      <main className="container mx-auto px-4 mt-8">
        <Home subjects={subjects} setSubjects={setSubjects} user={user} />
      </main>
    </div>
  );
}

export default App;
