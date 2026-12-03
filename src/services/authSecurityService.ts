import { adminDb, getAdminAuth } from "@/lib/firebase/admin";
import { UserRole } from "@/types";

/**
 * Define as Custom Claims no token JWT do Firebase Auth.
 * Isso garante que as regras do Firestore (`request.auth.token.role` e `request.auth.token.companyId`)
 * sejam validadas diretamente na infraestrutura do Firebase com máxima velocidade e sem custo de leitura.
 */
export async function setUserRoleAndCompany(
  uid: string,
  role: UserRole,
  companyId?: string
) {
  const claims = {
    role,
    ...(companyId ? { companyId } : {}),
  };

  const adminAuth = await getAdminAuth();
  // Define as claims no Firebase Auth
  await adminAuth.setCustomUserClaims(uid, claims);

  // Mantém sincronizado no documento do usuário no Firestore
  await adminDb.collection("users").doc(uid).set(
    {
      role,
      companyId: companyId || null,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return { success: true, uid, claims };
}

/**
 * Cria um novo usuário cliente vinculado à empresa dele
 */
export async function createClientUser(params: {
  email: string;
  password?: string;
  displayName: string;
  companyId: string;
}) {
  const adminAuth = await getAdminAuth();
  const userRecord = await adminAuth.createUser({
    email: params.email,
    password: params.password || "Mudar@123",
    displayName: params.displayName,
  });

  await setUserRoleAndCompany(userRecord.uid, "CLIENT", params.companyId);

  return userRecord;
}
