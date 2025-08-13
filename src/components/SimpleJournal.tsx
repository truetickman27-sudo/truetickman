import { useState, useEffect } from 'react';
import { SignedIn, SignedOut } from '@clerk/clerk-react';

interface JournalEntry {
  id: string;
  date: string;
  mood: string;
  title: string;
  content: string;
  emoji: string;
}

const SimpleJournal = () => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [isWriting, setIsWriting] = useState(false);
  const [newEntry, setNewEntry] = useState({
    mood: 'happy',
    title: '',
    content: ''
  });

  // Load entries from localStorage on component mount
  useEffect(() => {
    const savedEntries = localStorage.getItem('moodweave-journal-entries');
    if (savedEntries) {
      setEntries(JSON.parse(savedEntries));
    }
  }, []);

  // Save entries to localStorage whenever entries change
  useEffect(() => {
    localStorage.setItem('moodweave-journal-entries', JSON.stringify(entries));
  }, [entries]);

  const moodOptions = [
    { value: 'happy', label: 'Happy', emoji: '😊', color: 'bg-yellow-50 border-yellow-200 text-yellow-800' },
    { value: 'sad', label: 'Sad', emoji: '😢', color: 'bg-blue-50 border-blue-200 text-blue-800' },
    { value: 'excited', label: 'Excited', emoji: '🎉', color: 'bg-orange-50 border-orange-200 text-orange-800' },
    { value: 'calm', label: 'Calm', emoji: '😌', color: 'bg-green-50 border-green-200 text-green-800' },
    { value: 'anxious', label: 'Anxious', emoji: '😰', color: 'bg-purple-50 border-purple-200 text-purple-800' },
    { value: 'grateful', label: 'Grateful', emoji: '🙏', color: 'bg-pink-50 border-pink-200 text-pink-800' },
  ];

  const handleSaveEntry = () => {
    if (!newEntry.title.trim() || !newEntry.content.trim()) return;

    const selectedMood = moodOptions.find(m => m.value === newEntry.mood);
    const entry: JournalEntry = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString(),
      mood: newEntry.mood,
      title: newEntry.title,
      content: newEntry.content,
      emoji: selectedMood?.emoji || '😊'
    };

    setEntries(prev => [entry, ...prev]);
    setNewEntry({ mood: 'happy', title: '', content: '' });
    setIsWriting(false);
  };

  const handleDeleteEntry = (id: string) => {
    setEntries(prev => prev.filter(entry => entry.id !== id));
  };

  const getMoodStyle = (mood: string) => {
    const moodOption = moodOptions.find(m => m.value === mood);
    return moodOption?.color || 'bg-gray-50 border-gray-200 text-gray-800';
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <SignedIn>
        <div className="space-y-6">
          {/* Header */}
          <div className="text-center">
            <h2 className="text-3xl font-bold mb-2">📝 My Mood Journal</h2>
            <p className="text-gray-600">Track your emotions and thoughts</p>
          </div>

          {/* New Entry Button */}
          {!isWriting && (
            <div className="text-center">
              <button
                onClick={() => setIsWriting(true)}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                ✍️ Write New Entry
              </button>
            </div>
          )}

          {/* New Entry Form */}
          {isWriting && (
            <div className="bg-white/80 backdrop-blur-sm rounded-lg p-6 border shadow-lg">
              <h3 className="text-xl font-semibold mb-4">New Journal Entry</h3>
              
              <div className="space-y-4">
                {/* Mood Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    How are you feeling?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {moodOptions.map((mood) => (
                      <button
                        key={mood.value}
                        onClick={() => setNewEntry(prev => ({ ...prev, mood: mood.value }))}
                        className={`p-3 rounded-lg border text-center transition-colors ${
                          newEntry.mood === mood.value 
                            ? mood.color + ' ring-2 ring-purple-500' 
                            : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        <div className="text-2xl mb-1">{mood.emoji}</div>
                        <div className="text-sm font-medium">{mood.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title
                  </label>
                  <input
                    type="text"
                    value={newEntry.title}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Give your entry a title..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Content */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your thoughts
                  </label>
                  <textarea
                    value={newEntry.content}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Write about your day, feelings, or anything on your mind..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                    rows={6}
                  />
                </div>

                {/* Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={handleSaveEntry}
                    disabled={!newEntry.title.trim() || !newEntry.content.trim()}
                    className="flex-1 py-3 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    Save Entry
                  </button>
                  <button
                    onClick={() => {
                      setIsWriting(false);
                      setNewEntry({ mood: 'happy', title: '', content: '' });
                    }}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Entries List */}
          <div className="space-y-4">
            {entries.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <div className="text-4xl mb-4">📖</div>
                <p>No journal entries yet. Start writing to track your mood journey!</p>
              </div>
            ) : (
              entries.map((entry) => (
                <div key={entry.id} className="bg-white/80 backdrop-blur-sm rounded-lg p-6 border shadow-lg">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{entry.emoji}</span>
                      <div>
                        <h3 className="text-lg font-semibold">{entry.title}</h3>
                        <p className="text-sm text-gray-500">{entry.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getMoodStyle(entry.mood)}`}>
                        {moodOptions.find(m => m.value === entry.mood)?.label}
                      </span>
                      <button
                        onClick={() => handleDeleteEntry(entry.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title="Delete entry"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-700 leading-relaxed">{entry.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </SignedIn>
      
      <SignedOut>
        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-6 border shadow-lg text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold mb-2">Sign In Required</h2>
          <p className="text-gray-600">Please sign in to access your personal journal</p>
        </div>
      </SignedOut>
    </div>
  );
};

export default SimpleJournal;