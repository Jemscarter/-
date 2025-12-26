import { initializeApp, FirebaseApp } from "firebase/app";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";
import { CloudConfig } from "../types";

const CLOUD_CONFIG_KEY = 'quicklearn_cloud_config';

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

export const FirebaseService = {
  initialize: () => {
    try {
      const configStr = localStorage.getItem(CLOUD_CONFIG_KEY);
      if (configStr) {
        const config: CloudConfig = JSON.parse(configStr);
        // Simple validation
        if (config.apiKey && config.projectId) {
            app = initializeApp(config);
            db = getFirestore(app);
            storage = getStorage(app);
            console.log("Firebase initialized successfully");
        }
      }
    } catch (e) {
      console.error("Failed to initialize Firebase from config", e);
    }
  },

  getDb: () => db,
  getStorage: () => storage,
  
  isConfigured: () => !!db,

  saveConfig: (config: CloudConfig) => {
    localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(config));
    // Reload to apply
    window.location.reload();
  },

  clearConfig: () => {
    localStorage.removeItem(CLOUD_CONFIG_KEY);
    window.location.reload();
  },
  
  getConfig: (): CloudConfig | null => {
      const s = localStorage.getItem(CLOUD_CONFIG_KEY);
      return s ? JSON.parse(s) : null;
  }
};

// Auto init on load
FirebaseService.initialize();