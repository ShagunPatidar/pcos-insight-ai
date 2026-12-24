import { BrowserRouter, Routes, Route, Link } from 'react-router'
import Home from './Home.jsx'
import About from './About.jsx'
import Account from './Account.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-violet-50 text-violet-950">
        <nav className="mx-auto flex max-w-4xl gap-6 px-6 pt-6 font-semibold">
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
          <Link to="/account">Account</Link>
        </nav>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/account" element={<Account />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}