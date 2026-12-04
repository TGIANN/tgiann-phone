import type { PayloadAction } from "@reduxjs/toolkit";
import { FOLDER_NAME_MAX, findFreeCell, newFolderId, type HomeFolderItem, type HomeItem } from "@/lib/homeLayout";
import { normalizeFolders } from "@/lib/homeResolve";
import type { SettingsState } from "@/store/settingsTypes";

function findFolder(s: SettingsState, id: string): HomeFolderItem | undefined {
  const folder = s.homeLayout.find((i) => i.type === "folder" && i.id === id);
  return folder?.type === "folder" ? folder : undefined;
}

/** Home screen folder reducers, spread into the settings slice. */
export const folderReducers = {
  /** Target app turns into a folder holding the target and the dragged app. */
  createFolderWith: (
    s: SettingsState,
    a: PayloadAction<{ targetAppId: string; draggedAppId: string; name: string; folderId?: string }>
  ) => {
    const { targetAppId, draggedAppId, name, folderId } = a.payload;
    const target = s.homeLayout.find((i) => i.type === "app" && i.id === targetAppId);
    if (!target) return;
    s.homeLayout = s.homeLayout.filter((i) => !(i.type === "app" && i.id === draggedAppId));
    const index = s.homeLayout.findIndex((i) => i.type === "app" && i.id === targetAppId);
    s.homeLayout[index] = {
      type: "folder",
      id: folderId ?? newFolderId(),
      name: name.slice(0, FOLDER_NAME_MAX),
      apps: [targetAppId, draggedAppId],
      cell: target.cell,
    };
  },
  addAppToFolder: (s: SettingsState, a: PayloadAction<{ folderId: string; appId: string }>) => {
    const folder = findFolder(s, a.payload.folderId);
    if (!folder) return;
    s.homeLayout = s.homeLayout.filter((i) => !(i.type === "app" && i.id === a.payload.appId));
    if (!folder.apps.includes(a.payload.appId)) folder.apps.push(a.payload.appId);
  },
  /** The app returns to the first free cell. */
  removeAppFromFolder: (s: SettingsState, a: PayloadAction<{ folderId: string; appId: string }>) => {
    const folder = findFolder(s, a.payload.folderId);
    if (!folder) return;
    const cell = findFreeCell(s.homeLayout);
    if (cell === null) return;
    folder.apps = folder.apps.filter((id) => id !== a.payload.appId);
    s.homeLayout.push({ type: "app", id: a.payload.appId, cell });
  },
  /** Folder dissolves, apps spill into free cells (the first keeps the folder's cell). */
  disbandFolder: (s: SettingsState, a: PayloadAction<string>) => {
    const index = s.homeLayout.findIndex((i) => i.type === "folder" && i.id === a.payload);
    if (index === -1) return;
    const folder = s.homeLayout[index] as HomeFolderItem;
    s.homeLayout.splice(index, 1);
    const spilled: HomeItem[] = [];
    folder.apps.forEach((id, i) => {
      const cell = i === 0 ? folder.cell : findFreeCell([...s.homeLayout, ...spilled]);
      if (cell !== null) spilled.push({ type: "app", id, cell });
    });
    s.homeLayout.push(...spilled);
  },
  renameFolder: (s: SettingsState, a: PayloadAction<{ folderId: string; name: string }>) => {
    const folder = findFolder(s, a.payload.folderId);
    if (folder) folder.name = a.payload.name.slice(0, FOLDER_NAME_MAX);
  },
  moveInFolder: (s: SettingsState, a: PayloadAction<{ folderId: string; appId: string; index: number }>) => {
    const folder = findFolder(s, a.payload.folderId);
    if (!folder) return;
    const from = folder.apps.indexOf(a.payload.appId);
    if (from === -1) return;
    folder.apps.splice(from, 1);
    folder.apps.splice(Math.min(a.payload.index, folder.apps.length), 0, a.payload.appId);
  },
  /** Closed folders: one app left unwraps to that app, an empty folder is removed. */
  cleanupFolders: (s: SettingsState) => {
    const next = normalizeFolders(s.homeLayout);
    if (next !== s.homeLayout) s.homeLayout = next;
  },
};
