import { Routes, Route, Navigate } from "react-router";
import { AppLayout } from "@/components/layout/app-layout";
import MappingsPage from "@/pages/mappings-page";
import RequestsPage from "@/pages/requests-page";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/mappings" replace />} />
        <Route path="mappings" element={<MappingsPage />} />
        <Route path="requests" element={<RequestsPage />} />
      </Route>
    </Routes>
  );
}
