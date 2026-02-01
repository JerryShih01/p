import { DrugRequest, ShortageItem } from '../types';
import io, { Socket } from 'socket.io-client';

// Determine API URL
// Support Vite environment variables (import.meta.env)
const getApiUrl = () => {
  const meta = import.meta as any;
  if (typeof meta !== 'undefined' && meta.env && meta.env.VITE_API_URL) {
    return meta.env.VITE_API_URL;
  }
  return ''; // Default to relative path
};

const API_URL = getApiUrl();
console.log('Connecting to backend at:', API_URL || 'Current Origin');

// Initialize Socket
let socket: Socket;
try {
  socket = io(API_URL || window.location.origin);
} catch (e) {
  console.error("Socket initialization failed", e);
}

// Listeners for app synchronization
const listeners = new Set<(status: boolean) => void>();
let isConnected = false;

// Subscribe function for React components
export const subscribeToChanges = (callback: (connected: boolean) => void) => {
  listeners.add(callback);
  callback(isConnected); // Immediate status update
  return () => {
    listeners.delete(callback);
  };
};

if (socket) {
  socket.on('connect', () => {
    console.log('Socket connected');
    isConnected = true;
    listeners.forEach(listener => listener(true));
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
    isConnected = false;
    listeners.forEach(listener => listener(false));
  });

  // Listen to server events
  socket.on('data_updated', () => {
    // When data updates, we just notify listeners to re-fetch
    listeners.forEach(listener => listener(isConnected));
  });
}

// --- Helper for fetch with error handling ---
const safeFetch = async (endpoint: string, options?: RequestInit) => {
  try {
    const response = await fetch(`${API_URL}${endpoint}`, options);
    
    // Check if response is valid JSON
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      console.error(`API Error: Expected JSON but got ${contentType}. You might be connected to a static frontend without a backend.`);
      throw new Error("Backend not available");
    }

    if (!response.ok) throw new Error('Network response was not ok');
    return await response.json();
  } catch (error) {
    console.error(`Fetch error for ${endpoint}:`, error);
    throw error;
  }
};

// --- API Calls ---

export const getRequests = async (): Promise<DrugRequest[]> => {
  try {
    return await safeFetch('/api/requests');
  } catch (error) {
    return [];
  }
};

export const saveRequest = async (request: DrugRequest): Promise<void> => {
  try {
    await safeFetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request)
    });
  } catch (error) {
    console.error("Error saving request", error);
    throw error;
  }
};

export const updateRequest = async (updatedRequest: DrugRequest): Promise<void> => {
  try {
    await safeFetch(`/api/requests/${updatedRequest.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedRequest)
    });
  } catch (error) {
    console.error("Error updating request", error);
  }
};

export const getShortages = async (): Promise<ShortageItem[]> => {
  try {
    return await safeFetch('/api/shortages');
  } catch (error) {
    return [];
  }
};

export const addShortage = async (item: ShortageItem): Promise<void> => {
  try {
    await safeFetch('/api/shortages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
  } catch (error) {
    console.error("Error adding shortage", error);
  }
};

export const removeShortage = async (id: string): Promise<void> => {
  try {
    await safeFetch(`/api/shortages/${id}`, {
      method: 'DELETE'
    });
  } catch (error) {
    console.error("Error removing shortage", error);
  }
};

// Check if a drug is in the shortage list
export const checkDrugShortage = async (drugInfo: string): Promise<boolean> => {
  const shortages = await getShortages();
  return shortages.some(s => s.drugInfo.trim() === drugInfo.trim());
};