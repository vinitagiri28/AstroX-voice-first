
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import ExploreSpace from "./pages/ExploreSpace";
import Earth from "./pages/Earth";
import AstroXAssistant from "./components/AstroXAssistant";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore-space" element={<ExploreSpace />} />
          <Route path="/earth" element={<Earth />} />
        </Routes>
      </main>

      <Footer />

      {/* One global assistant for all pages */}
      <AstroXAssistant />
    </BrowserRouter>
  );
}

export default App;
