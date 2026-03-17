import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { ShopConfigProvider } from "./context/ShopConfigContext";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ShopConfigProvider>
      <AuthProvider>
        <BrowserRouter>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                borderRadius: "18px",
                background: "#09121f",
                color: "#ffffff"
              }
            }}
          />
        </BrowserRouter>
      </AuthProvider>
    </ShopConfigProvider>
  </StrictMode>
);
