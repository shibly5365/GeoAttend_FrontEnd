import { createContext, useContext, useEffect, useState } from "react";

import { fetchApiHealth } from "../services/api";
import { DEFAULT_MAX_DISTANCE_METERS, DEFAULT_SHOP_LOCATION } from "../utils/attendance";

const ShopConfigContext = createContext(null);

const defaultShopConfig = {
  latitude: DEFAULT_SHOP_LOCATION.latitude,
  longitude: DEFAULT_SHOP_LOCATION.longitude,
  radiusInMeters: DEFAULT_MAX_DISTANCE_METERS,
  isTestOverrideActive: false,
  defaultLocation: DEFAULT_SHOP_LOCATION,
  testShopOverrideEnabled: false
};

export const ShopConfigProvider = ({ children }) => {
  const [shopConfig, setShopConfig] = useState(defaultShopConfig);

  const refreshShopConfig = async () => {
    try {
      const { data } = await fetchApiHealth();
      const shopLocation = data?.shopLocation;

      if (!shopLocation) {
        return;
      }

      setShopConfig({
        latitude: Number(shopLocation.latitude) || defaultShopConfig.latitude,
        longitude: Number(shopLocation.longitude) || defaultShopConfig.longitude,
        radiusInMeters: Number(shopLocation.radiusInMeters) || defaultShopConfig.radiusInMeters,
        isTestOverrideActive: Boolean(shopLocation.isTestOverrideActive),
        defaultLocation: shopLocation.defaultLocation || defaultShopConfig.defaultLocation,
        testShopOverrideEnabled: Boolean(data?.testShopOverrideEnabled)
      });
    } catch (_error) {
      // Keep frontend defaults if the API config endpoint is unavailable.
    }
  };

  useEffect(() => {
    refreshShopConfig();
  }, []);

  return (
    <ShopConfigContext.Provider
      value={{
        ...shopConfig,
        refreshShopConfig
      }}
    >
      {children}
    </ShopConfigContext.Provider>
  );
};

export const useShopConfig = () => {
  const context = useContext(ShopConfigContext);

  if (!context) {
    throw new Error("useShopConfig must be used inside ShopConfigProvider.");
  }

  return context;
};
