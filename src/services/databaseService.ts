import { adminDb } from "@/lib/firebase/admin";
import { Company, DailyInsight } from "@/types";
import type { QueryDocumentSnapshot } from "firebase-admin/firestore";

/**
 * Service Layer para operações de banco de dados.
 * ISOLA as chamadas do Firestore para permitir migração para PostgreSQL/VPS
 * sem tocar no código das páginas e componentes.
 */

export async function getCompanyById(companyId: string): Promise<Company | null> {
  const doc = await adminDb.collection("companies").doc(companyId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() } as Company;
}

export async function getAllCompanies(): Promise<Company[]> {
  const snap = await adminDb.collection("companies").where("active", "==", true).get();
  return snap.docs.map((doc: QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() } as Company));
}

export async function saveCompany(company: Omit<Company, "id" | "createdAt">): Promise<string> {
  const ref = await adminDb.collection("companies").add({
    ...company,
    createdAt: new Date().toISOString(),
  });
  return ref.id;
}

/**
 * Cache de métricas no banco para não sobrecarregar os limites de taxa da Meta
 */
export async function getCachedDailyMetrics(
  companyId: string,
  startDate: string,
  endDate: string
): Promise<DailyInsight[] | null> {
  const snap = await adminDb
    .collection("companies")
    .doc(companyId)
    .collection("daily_metrics")
    .where("date", ">=", startDate)
    .where("date", "<=", endDate)
    .orderBy("date", "asc")
    .get();

  if (snap.empty) return null;
  return snap.docs.map((doc: QueryDocumentSnapshot) => doc.data() as DailyInsight);
}

export async function saveDailyMetrics(companyId: string, metrics: DailyInsight[]): Promise<void> {
  const batch = adminDb.batch();
  const col = adminDb.collection("companies").doc(companyId).collection("daily_metrics");

  for (const item of metrics) {
    const docRef = col.doc(item.date);
    batch.set(docRef, item, { merge: true });
  }

  await batch.commit();
}
