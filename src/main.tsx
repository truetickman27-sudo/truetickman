import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/clerk-react'
import App from './App.tsx'
import './index.css'
import './theme/utilities.css'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

// Don't throw error if Clerk key is missing - just log warning
if (!PUBLISHABLE_KEY) {
    console.warn("Missing Clerk Publishable Key - some features may be limited")
}

createRoot(document.getElementById("root")!).render(
    PUBLISHABLE_KEY ? (
        <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
            <App />
        </ClerkProvider>
    ) : (
        <App />
    )
);
