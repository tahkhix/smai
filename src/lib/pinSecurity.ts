import bcrypt from "bcryptjs";
import { doc, getDoc, setDoc, updateDoc, deleteField, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import jsPDF from "jspdf";

export interface PinSecurityDoc {
  pinHash?: string;
  recoveryId?: string;
  recoveryDownloaded?: boolean;
  downloadAllowed?: boolean;
  updatedAt?: any;
  createdAt?: any;
}

const ref = (uid: string) => doc(db, "user_security", uid);

export async function getSecurity(uid: string): Promise<PinSecurityDoc | null> {
  const snap = await getDoc(ref(uid));
  return snap.exists() ? (snap.data() as PinSecurityDoc) : null;
}

export function generateRecoveryId(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function hashPin(pin: string) {
  return bcrypt.hash(pin, 10);
}

export async function verifyPin(uid: string, pin: string): Promise<boolean> {
  const sec = await getSecurity(uid);
  if (!sec?.pinHash) return false;
  return bcrypt.compare(pin, sec.pinHash);
}

export async function setupPin(uid: string, pin: string): Promise<{ recoveryId: string }> {
  const recoveryId = generateRecoveryId();
  const pinHash = await hashPin(pin);
  await setDoc(ref(uid), {
    pinHash,
    recoveryId,
    recoveryDownloaded: false,
    downloadAllowed: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  return { recoveryId };
}

export async function changePin(uid: string, oldPin: string, newPin: string): Promise<boolean> {
  const ok = await verifyPin(uid, oldPin);
  if (!ok) return false;
  const pinHash = await hashPin(newPin);
  await updateDoc(ref(uid), { pinHash, updatedAt: serverTimestamp() });
  return true;
}

export async function resetPinWithRecovery(uid: string, recoveryId: string, newPin: string): Promise<boolean> {
  const sec = await getSecurity(uid);
  if (!sec?.recoveryId || sec.recoveryId !== recoveryId) return false;
  const pinHash = await hashPin(newPin);
  // Rotate recovery ID after reset for safety
  const newRecovery = generateRecoveryId();
  await updateDoc(ref(uid), {
    pinHash,
    recoveryId: newRecovery,
    recoveryDownloaded: false,
    updatedAt: serverTimestamp(),
  });
  return true;
}

export async function removePin(uid: string, currentPin: string): Promise<boolean> {
  const ok = await verifyPin(uid, currentPin);
  if (!ok) return false;
  await updateDoc(ref(uid), {
    pinHash: deleteField(),
    recoveryId: deleteField(),
    recoveryDownloaded: false,
    updatedAt: serverTimestamp(),
  });
  return true;
}

export async function setDownloadAllowed(uid: string, allowed: boolean) {
  await setDoc(ref(uid), { downloadAllowed: allowed, updatedAt: serverTimestamp() }, { merge: true });
}

export async function markRecoveryDownloaded(uid: string) {
  await updateDoc(ref(uid), { recoveryDownloaded: true });
}

export function downloadRecoveryPdf(opts: { recoveryId: string; userEmail?: string; displayName?: string }) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const w = pdf.internal.pageSize.getWidth();

  // Header band
  pdf.setFillColor(15, 23, 42);
  pdf.rect(0, 0, w, 110, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(22);
  pdf.text("SecretGPV — Vault Recovery", 40, 55);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.text("Confidential — keep this document safe", 40, 80);

  // Body
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(13);
  pdf.text("Account", 40, 160);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text(opts.displayName || "—", 140, 160);
  pdf.setFont("helvetica", "normal");
  pdf.text("Email", 40, 185);
  pdf.setFont("helvetica", "bold");
  pdf.text(opts.userEmail || "—", 140, 185);

  // Recovery ID box
  pdf.setDrawColor(34, 197, 94);
  pdf.setLineWidth(2);
  pdf.roundedRect(40, 230, w - 80, 110, 12, 12);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(100, 116, 139);
  pdf.text("YOUR 6-DIGIT RECOVERY ID", 60, 260);
  pdf.setTextColor(15, 23, 42);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(48);
  pdf.text(opts.recoveryId, w / 2, 320, { align: "center" });

  // Warning
  pdf.setFillColor(254, 242, 242);
  pdf.roundedRect(40, 380, w - 80, 130, 10, 10, "F");
  pdf.setTextColor(153, 27, 27);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text("⚠ Important Warning", 60, 410);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(127, 29, 29);
  const warning = "The PIN cannot be recovered without this ID. Do NOT share this Recovery ID with anyone. If you lose both your PIN and this Recovery ID, your vault access cannot be restored. This document can only be downloaded ONE time.";
  const lines = pdf.splitTextToSize(warning, w - 120);
  pdf.text(lines, 60, 432);

  // Footer
  pdf.setTextColor(148, 163, 184);
  pdf.setFontSize(9);
  pdf.text(`Generated: ${new Date().toLocaleString()}`, 40, 800);
  pdf.text("SecretGPV © All rights reserved", w - 40, 800, { align: "right" });

  pdf.save(`SecretGPV-Recovery-${opts.recoveryId}.pdf`);
}
