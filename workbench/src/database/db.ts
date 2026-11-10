"use client";

import Dexie, { type EntityTable } from "dexie";
import { migrateProject } from "@/src/migrations/project";
import type { CarbonProject } from "@/src/types/project";
import type { Diagnosis } from "@/src/diagnosis/model";
import type { MethodologyGuide } from "@/src/methodology/guide";

class CarbonStudioDatabase extends Dexie {
  projects!: EntityTable<CarbonProject, "id">;
  diagnoses!: EntityTable<Diagnosis, "id">;
  methodologyGuides!: EntityTable<MethodologyGuide, "id">;

  constructor() {
    super("carbon-report-studio");
    this.version(1).stores({ projects: "id, kind, updatedAt, isDemo" });
    this.version(2).stores({ projects: "id, kind, updatedAt, isDemo" }).upgrade(async (transaction) => {
      await transaction.table("projects").toCollection().modify((project) => {
        Object.assign(project, migrateProject(project));
      });
    });
    this.version(3).stores({ projects: "id, kind, updatedAt, isDemo", diagnoses: "id, updatedAt" });
    this.version(4).stores({ projects: "id, kind, updatedAt, isDemo", diagnoses: "id, updatedAt", methodologyGuides: "id, updatedAt" });
  }
}

export const db = new CarbonStudioDatabase();

export async function saveProject(project: CarbonProject) {
  await db.projects.put(project);
}

export async function loadProjects() {
  const projects = await db.projects.orderBy("updatedAt").reverse().toArray();
  return projects.map(migrateProject);
}

export async function removeProject(id: string) {
  await db.projects.delete(id);
}

export async function loadDiagnoses() {
  return db.diagnoses.orderBy("updatedAt").reverse().toArray();
}

export async function saveDiagnosis(diagnosis: Diagnosis) {
  await db.diagnoses.put(diagnosis);
}

export async function loadMethodologyGuides() {
  return db.methodologyGuides.orderBy("updatedAt").reverse().toArray();
}

export async function saveMethodologyGuide(guide: MethodologyGuide) {
  await db.methodologyGuides.put(guide);
}
