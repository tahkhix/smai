/**
 * Cloudinary unsigned upload helper.
 *
 * The cloud name is stored in Firestore at settings/cloudinary by an admin,
 * so we read it lazily. The unsigned upload preset is hardcoded as
 * `privacy_unsigned` per the project requirements.
 */
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const UPLOAD_PRESET = "privacy_unsigned";

let cachedCloudName: string | null = null;

export async function getCloudinaryCloudName(): Promise<string> {
  if (cachedCloudName) return cachedCloudName;
  const snap = await getDoc(doc(db, "settings", "cloudinary"));
  const name = (snap.exists() ? (snap.data() as { cloudName?: string }).cloudName : "") || "";
  if (!name) {
    throw new Error("Cloudinary cloud name is not configured. Please contact support.");
  }
  cachedCloudName = name;
  return name;
}

export function clearCloudinaryCache() {
  cachedCloudName = null;
}

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  format: string;
  bytes: number;
}

export async function uploadToCloudinary(file: File): Promise<CloudinaryUploadResult> {
  const cloudName = await getCloudinaryCloudName();
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(url, { method: "POST", body: formData });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Cloudinary upload failed: ${res.status} ${text}`);
  }
  return (await res.json()) as CloudinaryUploadResult;
}
