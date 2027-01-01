"use client";

import { create } from "zustand";
import { demoProjects } from "@/src/data/demo-projects";
import { loadProjects, removeProject, saveProject } from "@/src/database/db";
import { migrateProject } from "@/src/migrations/project";
import type { CarbonProject } from "@/src/types/project";

type Screen = "dashboard" | "workspace" | "factors" | "species" | "diagnosis" | "methodology" | "accounting" | "regional" | "forestry-toolkit" | "ccer-flow" | "product-flow";

interface ProjectStore {
  projects: CarbonProject[];
  current: CarbonProject | null;
  screen: Screen;
  step: number;
  initialized: boolean;
  initialize: () => Promise<void>;
  openProject: (project: CarbonProject) => void;
  setCurrent: (project: CarbonProject) => void;
  attachProject: (project: CarbonProject) => Promise<void>;
  closeProject: () => void;
  setStep: (step: number) => void;
  setScreen: (screen: Screen) => void;
  updateCurrent: (update: (project: CarbonProject) => CarbonProject) => void;
  persistCurrent: () => Promise<void>;
  addProject: (project: CarbonProject) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  importProject: (project: CarbonProject) => Promise<void>;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projects: [], current: null, screen: "dashboard", step: 1, initialized: false,
  initialize: async () => {
    const stored = await loadProjects();
    if (!stored.length) {
      await Promise.all(demoProjects.map((project) => saveProject(project)));
    }
    set({ projects: stored.length ? stored : demoProjects, initialized: true });
  },
  openProject: (project) => set({ current: structuredClone(migrateProject(project)), screen: "workspace", step: 1 }),
  setCurrent: (project) => set({ current: structuredClone(migrateProject(project)), step: 1 }),
  attachProject: async (project) => {
    const migrated = migrateProject(project);
    await saveProject(migrated);
    set((state) => ({ projects: [migrated, ...state.projects.filter((item) => item.id !== migrated.id)], current: migrated, step: 1 }));
  },
  closeProject: () => set({ current: null, screen: "dashboard", step: 1 }),
  setStep: (step) => set({ step }),
  setScreen: (screen) => set({ screen }),
  updateCurrent: (update) => set((state) => state.current ? { current: update({ ...state.current, updatedAt: new Date().toISOString() }) } : state),
  persistCurrent: async () => {
    const current = get().current;
    if (!current) return;
    await saveProject(current);
    const projects = await loadProjects();
    set({ projects });
  },
  addProject: async (project) => {
    const migrated = migrateProject(project);
    await saveProject(migrated);
    set((state) => ({ projects: [migrated, ...state.projects], current: migrated, screen: "workspace", step: 1 }));
  },
  deleteProject: async (id) => {
    await removeProject(id);
    set((state) => ({ projects: state.projects.filter((project) => project.id !== id) }));
  },
  importProject: async (project) => {
    const imported = migrateProject({ ...project, id: crypto.randomUUID(), isDemo: false, updatedAt: new Date().toISOString() });
    await saveProject(imported);
    set((state) => ({ projects: [imported, ...state.projects], current: imported, screen: "workspace", step: 1 }));
  },
}));
