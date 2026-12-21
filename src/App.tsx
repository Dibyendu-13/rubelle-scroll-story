import { BrowserRouter, Route, Routes } from "react-router";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import NotFound from "./pages/NotFound";
import Shop from "./pages/Shop";
import Story from "./pages/Story";
import Subscribe from "./pages/Subscribe";
import { BagProvider } from "./ui/bag";
import { ScrollManager } from "./ui/ScrollManager";

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <BagProvider>
        <ScrollManager />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/story" element={<Story />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/subscribe" element={<Subscribe />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BagProvider>
    </BrowserRouter>
  );
}
