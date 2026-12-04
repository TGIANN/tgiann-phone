import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface GalleryItem {
  id: number;
  url: string;
  type: "image" | "video";
  /** Epoch ms. */
  createdAt: number;
  /** Album (folder) the media lives in; null/undefined = unfiled. */
  albumId?: number | null;
  /** Capture framing — portrait/square previews reproduce the phone-screen crop. */
  orientation?: "portrait" | "landscape" | "square";
}

export interface GalleryAlbum {
  id: number;
  name: string;
  createdAt: number;
}

export interface GalleryPayload {
  items: GalleryItem[];
  albums: GalleryAlbum[];
}

interface GalleryState {
  items: GalleryItem[];
  albums: GalleryAlbum[];
  loaded: boolean;
  /** Media shown in the game-wide fullscreen overlay (outside the phone frame). */
  fullscreenItem: GalleryItem | null;
  /** Set the viewer browses through (chat photo bundle); the current one is fullscreenItem. */
  fullscreenItems: GalleryItem[];
  fullscreenIndex: number;
}

const initialState: GalleryState = {
  items: [],
  albums: [],
  loaded: false,
  fullscreenItem: null,
  fullscreenItems: [],
  fullscreenIndex: 0,
};

const slice = createSlice({
  name: "gallery",
  initialState,
  reducers: {
    setGalleryData: (s, a: PayloadAction<GalleryPayload | null | undefined>) => {
      s.items = Array.isArray(a.payload?.items) ? a.payload.items : [];
      s.albums = Array.isArray(a.payload?.albums) ? a.payload.albums : [];
      s.loaded = true;
    },
    addGalleryItem: (s, a: PayloadAction<GalleryItem>) => {
      s.items.unshift(a.payload);
    },
    removeGalleryItems: (s, a: PayloadAction<number[]>) => {
      s.items = s.items.filter((item) => !a.payload.includes(item.id));
    },
    addAlbum: (s, a: PayloadAction<GalleryAlbum>) => {
      s.albums.unshift(a.payload);
    },
    removeAlbum: (s, a: PayloadAction<number>) => {
      s.albums = s.albums.filter((album) => album.id !== a.payload);
      for (const item of s.items) {
        if (item.albumId === a.payload) item.albumId = null;
      }
    },
    assignToAlbum: (s, a: PayloadAction<{ ids: number[]; albumId: number | null }>) => {
      for (const item of s.items) {
        if (a.payload.ids.includes(item.id)) item.albumId = a.payload.albumId;
      }
    },
    setFullscreenItem: (s, a: PayloadAction<GalleryItem | null>) => {
      s.fullscreenItem = a.payload;
      s.fullscreenItems = a.payload ? [a.payload] : [];
      s.fullscreenIndex = 0;
    },
    /** Open the viewer on a set of media, starting at index. */
    setFullscreenItems: (s, a: PayloadAction<{ items: GalleryItem[]; index: number }>) => {
      const index = Math.min(Math.max(0, a.payload.index), a.payload.items.length - 1);
      s.fullscreenItems = a.payload.items;
      s.fullscreenIndex = index;
      s.fullscreenItem = a.payload.items[index] ?? null;
    },
    /** Step through the open set (wraps around). */
    stepFullscreen: (s, a: PayloadAction<number>) => {
      const count = s.fullscreenItems.length;
      if (count < 2) return;
      s.fullscreenIndex = (s.fullscreenIndex + a.payload + count) % count;
      s.fullscreenItem = s.fullscreenItems[s.fullscreenIndex];
    },
  },
});

export const {
  setGalleryData,
  addGalleryItem,
  removeGalleryItems,
  addAlbum,
  removeAlbum,
  assignToAlbum,
  setFullscreenItem,
  setFullscreenItems,
  stepFullscreen,
} = slice.actions;
export default slice.reducer;
