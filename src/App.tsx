import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import { ToastProvider } from "./lib/toast";
import { IssuesProvider } from "./store";
import Layout from "./components/Layout";
import Report from "./pages/Report";
import Explore from "./pages/Explore";
import Track from "./pages/Track";
import Dashboard from "./pages/Dashboard";
import Impact from "./pages/Impact";

export default function App() {
  return (
    <AuthProvider>
    <ToastProvider>
    <IssuesProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Report />} />
            <Route path="explore" element={<Explore />} />
            <Route path="track" element={<Track />} />
            <Route path="track/:id" element={<Track />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="impact" element={<Impact />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </IssuesProvider>
    </ToastProvider>
    </AuthProvider>
  );
}
